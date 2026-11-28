import {
  Body,
  Controller,
  Delete,
  Get,
  Logger,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  SetMetadata,
  UnauthorizedException,
  UseGuards
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { User } from "../entities/user.entity";
import { BodyAnalysis } from "../entities/body-analysis.entity";
import { Language } from "../entities/language.entity";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RequestWithUser } from "../auth/interfaces/request-with-user.interface";
import { SubscriptionGuard } from "../auth/subscription.guard";
import { RequiredSubscriptionLevel } from "../auth/subscription-level.decorator";
import { UserService } from "../services/user.service";
import { RolesGuard } from "../auth/roles.guard";
import { MealPlan } from "../entities/meal-plan.entity";
import { WorkoutPlan } from "../entities/workout-plan.entity";
import { RecipeService } from "../services/recipe.service";
import * as fs from "fs";
import { join } from "path";
import { AiService } from "../services/ai.service";
import { Measurement } from "../entities/measurement.entity";
import { FeedbackDto, UpdateProfileDto } from "../dtos/user-settings.dto";
import { Throttle } from "@nestjs/throttler";
import { StorageService } from "../services/storage.service";
import axios from "axios";

@Controller("users")
@UseGuards(JwtAuthGuard)
export class UserController {
  private readonly logger = new Logger(UserController.name);

  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(BodyAnalysis) private bodyRepo: Repository<BodyAnalysis>,
    @InjectRepository(Measurement) private measurementRepo: Repository<Measurement>,
    @InjectRepository(Language) private langRepo: Repository<Language>,
    @InjectRepository(MealPlan) private mealPlanRepo: Repository<MealPlan>,
    @InjectRepository(WorkoutPlan) private workoutRepo: Repository<WorkoutPlan>,
    private userService: UserService,
    private aiService: AiService,
    private recipeService: RecipeService,
    private storageService: StorageService,
  ) {
  }

  @Post("generate-meal-plan")
  @RequiredSubscriptionLevel(1)
  @UseGuards(JwtAuthGuard, SubscriptionGuard)
  @Throttle({ default: { limit: 10, ttl: 60 * 1000, blockDuration: 60 * 1000 } })
  async generateMealPlan(@Req() req: RequestWithUser) {
    const user = await this.userRepo.findOne({ where: { id: req.user.userId } });
    if (!user) throw new UnauthorizedException();
    await this.mealPlanRepo.delete({ user: { id: user.id } });
    const plan = await this.recipeService.generateWeeklyPlan(user);
    console.log({plan});
    user.onboardingStep = "workout";
    await this.userRepo.save(user);
    return plan;
  }

  @Post("generate-workout-plan")
  @RequiredSubscriptionLevel(2)
  @UseGuards(JwtAuthGuard, SubscriptionGuard)
  @Throttle({ default: { limit: 10, ttl: 60 * 1000, blockDuration: 60 * 1000 } })
  async generateWorkoutPlan(@Req() req: RequestWithUser) {
    return this.userService.generateAndSaveWorkoutPlan(req.user.userId);
  }

  @Post("device")
  async registerDevice(@Req() req: RequestWithUser, @Body() body: { deviceId: string, brand: string, model: string, os: string, osVersion?: string, fcmToken?: string }) {
    return this.userService.registerDevice(req.user.userId, body);
  }

  @Get("me")
  async getMe(@Req() req: RequestWithUser) {
    const userResp = await this.userRepo.findOne({
      where: { id: req.user.userId },
      relations: ["measurements"]
    });

    if (!userResp) throw new UnauthorizedException();
    const measurementResp = userResp.measurements?.sort((a, b) => b.id - a.id)[0];
    const { password, measurements, ...user } = userResp;
    const { id: measurementId, user: _mUser, ...measureData } = measurementResp || {};
    return { ...measureData, ...user, id: userResp.id, measurementId };
  }

  @Patch("profile")
  async updateProfile(@Req() req: RequestWithUser, @Body() dto: UpdateProfileDto) {
    return this.userService.updateProfile(req.user.userId, dto);
  }

  @Post("feedback")
  @Throttle({ default: { limit: 5, ttl: 60 * 60 * 1000, blockDuration: 60 * 60 * 1000 } })
  async sendFeedback(@Req() req: RequestWithUser, @Body() dto: FeedbackDto) {
    return this.userService.saveFeedback(req.user.userId, dto);
  }

  @Get("meal-plan")
  @RequiredSubscriptionLevel(1)
  @UseGuards(JwtAuthGuard, SubscriptionGuard)
  async getMealPlan(@Req() req: RequestWithUser) {
    return this.userService.getLatestMealPlan(req.user.userId);
  }

  @Get("workout-plan")
  @RequiredSubscriptionLevel(2)
  @UseGuards(JwtAuthGuard, SubscriptionGuard)
  async getWorkoutPlan(@Req() req: RequestWithUser) {
    return this.userService.getLatestWorkoutPlan(req.user.userId);
  }

  @Patch("goal")
  @Throttle({ default: { limit: 3, ttl: 60 * 60 * 1000, blockDuration: 60 * 60 * 1000 } })
  async updateGoal(@Req() req: RequestWithUser, @Body() body: any) {
    return this.userService.updateGoalAndRecalculate(req.user.userId, body);
  }

  @Patch("language")
  async updateLanguage(@Req() req: RequestWithUser, @Body("language") language: string) {
    return this.userService.updateLanguage(req.user.userId, language);
  }


  @Post("body-analysis")
  @RequiredSubscriptionLevel(3)
  @UseGuards(JwtAuthGuard, SubscriptionGuard)
  @Throttle({ default: { limit: 10, ttl: 60 * 1000, blockDuration: 60 * 1000 } })
  async createBodyAnalysis(@Req() req: RequestWithUser, @Body() body: { images: string[] }) {
    this.logger.log(`Starting createBodyAnalysis for user ${req.user.userId} with ${body?.images?.length || 0} images`);

    const user = await this.userRepo.findOne({
      where: { id: req.user.userId },
      relations: ["bodyAnalyses", "measurements"]
    });
    if (!user) {
      this.logger.error(`User ${req.user.userId} not found in createBodyAnalysis`);
      throw new UnauthorizedException();
    }

    if (!body?.images || body.images.length === 0) {
      throw new UnauthorizedException("At least 1 image is required");
    }

    if (body.images.length > 4) {
      throw new UnauthorizedException("Maximum 4 images allowed");
    }

    const sortedAnalyses = user.bodyAnalyses?.sort((a, b) => b.id - a.id) || [];
    const lastAnalysis = sortedAnalyses[0];
    let previousImagesBase64: string[] = [];

    if (lastAnalysis && lastAnalysis.images) {
      this.logger.log(`Loading previous ${lastAnalysis.images.length} images for comparison...`);
      const results = await Promise.all(
        lastAnalysis.images.map(async (path) => {
          try {
            if (path.startsWith("http://") || path.startsWith("https://")) {
              const res = await axios.get(path, { responseType: "arraybuffer" });
              return Buffer.from(res.data).toString("base64");
            } else {
              const fullPath = join(__dirname, "..", "..", "public", path);
              return fs.readFileSync(fullPath, { encoding: "base64" });
            }
          } catch (e) {
            this.logger.warn(`Failed to read previous image path ${path}: ${e.message}`);
            return null;
          }
        })
      );
      previousImagesBase64 = results.filter((img): img is string => Boolean(img));
    }

    const latestMeasure = user.measurements?.sort((a, b) => b.id - a.id)[0];
    const userContext = {
      goal: user.goal,
      currentWeight: latestMeasure?.weight || "N/A",
      targetWeight: user.targetWeight,
      height: user.height,
      dailyCalories: user.dailyCalorieTarget,
      dailyProtein: user.dailyProteinTarget,
      dailyCarbs: user.dailyCarbsTarget,
      dailyFat: user.dailyFatTarget,
    };

    const languages = await this.langRepo.find();
    const cleanCurrentImages = body.images.map(img => img ? img.replace(/^data:image\/\w+;base64,/, '') : '');

    this.logger.log(`Calling aiService.analyzeBodyMultiLang and uploading images to Cloudflare R2 concurrently...`);

    const uploadImagesPromise = Promise.all(
      body.images.map(async (base64, index) => {
        const key = `body/${req.user.userId}/${Date.now()}-${index}.jpg`;
        try {
          const publicUrl = await this.storageService.uploadBase64(key, base64, "image/jpeg");
          this.logger.log(`Cloudflare upload success: ${publicUrl}`);
          return publicUrl;
        } catch (err) {
          this.logger.error(`Cloudflare upload error for key ${key}: ${err.message}. Falling back to local storage.`, err.stack);
          const uploadDir = join(__dirname, "..", "..", "public", "uploads");
          if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
          const fileName = `body-${req.user.userId}-${Date.now()}-${index}.jpg`;
          fs.writeFileSync(join(uploadDir, fileName), base64, "base64");
          return `/uploads/${fileName}`;
        }
      })
    );

    const aiAnalysisPromise = this.aiService.analyzeBodyMultiLang(
      cleanCurrentImages,
      previousImagesBase64,
      languages.map(l => l.code),
      userContext
    );

    const [savedImagePaths, analysis] = await Promise.all([
      uploadImagesPromise,
      aiAnalysisPromise
    ]);
    this.logger.log(`Body analysis and image uploads completed successfully for user ${req.user.userId}`);

    return this.bodyRepo.save(this.bodyRepo.create({
      images: savedImagePaths,
      analysisResult: analysis,
      user: { id: req.user.userId }
    }));
  }

  @Get("body-analysis/mine")
  @RequiredSubscriptionLevel(3)
  @UseGuards(JwtAuthGuard, SubscriptionGuard)
  async getMyBodyAnalyses(@Req() req: RequestWithUser) {
    return this.bodyRepo.find({ where: { user: { id: req.user.userId } }, order: { createdAt: "DESC" } });
  }

  @Delete("body-analysis/:id")
  @RequiredSubscriptionLevel(3)
  @UseGuards(JwtAuthGuard, SubscriptionGuard)
  async deleteBodyAnalysis(@Req() req: RequestWithUser, @Param("id", ParseIntPipe) id: number) {
    const analysis = await this.bodyRepo.findOne({
      where: { id, user: { id: req.user.userId } }
    });

    if (!analysis) throw new UnauthorizedException("Analysis not found");

    if (analysis.images && analysis.images.length > 0) {
      const uploadDir = join(__dirname, "..", "..", "public");
      for (const imagePath of analysis.images) {
        try {
          if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) {
            const key = this.storageService.extractKeyFromUrl(imagePath);
            if (key) {
              await this.storageService.deleteObject(key);
            }
          } else {
            const fullPath = join(uploadDir, imagePath);
            if (fs.existsSync(fullPath)) {
              fs.unlinkSync(fullPath);
            }
          }
        } catch (e) {
          console.error(`File delete error: ${imagePath}`, e);
        }
      }
    }

    await this.bodyRepo.remove(analysis);
    return { success: true };
  }

  @Get()
  @UseGuards(RolesGuard)
  @SetMetadata("roles", ["admin"])
  async getAll() {
    return this.userRepo.find({ relations: ["measurements", "device"] });
  }

  @Get(":id")
  @UseGuards(RolesGuard)
  @SetMetadata("roles", ["admin"])
  async getById(@Req() req: RequestWithUser, @Param("id", ParseIntPipe) id: number) {
    const user = await this.userRepo.findOne({
      where: { id },
      relations: ["measurements", "device"]
    });
    return user || {};
  }

  @Patch(":id/lifetime-free")
  @UseGuards(RolesGuard)
  @SetMetadata("roles", ["admin"])
  async toggleLifeTimeFree(@Param("id", ParseIntPipe) id: number, @Body("status") status: boolean) {
    const user = await this.userRepo.findOne({ where: { id } });
    if (!user) {
      throw new UnauthorizedException("User not found");
    }
    user.lifeTimeFree = status;
    await this.userRepo.save(user);
    return { success: true, lifeTimeFree: user.lifeTimeFree };
  }
}
