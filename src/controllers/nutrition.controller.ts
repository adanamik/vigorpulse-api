import { Body, Controller, Delete, Get, Logger, Param, Post, Query, Req, UseGuards } from "@nestjs/common";
import { AiService } from "../services/ai.service";
import { NutritionService } from "../services/nutrition.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RequestWithUser } from "../auth/interfaces/request-with-user.interface";
import { InjectRepository } from "@nestjs/typeorm";
import { User } from "../entities/user.entity";
import { NutritionLog, MealType } from "../entities/nutrition-log.entity";
import { Repository } from "typeorm";
import * as fs from "fs";
import { join } from "path";
import axios from "axios";
import { Throttle } from "@nestjs/throttler";
import { StorageService } from "../services/storage.service";

@Controller("nutrition")
@UseGuards(JwtAuthGuard)
export class NutritionController {
  private readonly logger = new Logger(NutritionController.name);

  constructor(
    private readonly aiService: AiService,
    private readonly nutritionService: NutritionService,
    private readonly storageService: StorageService,
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(NutritionLog) private nutritionRepo: Repository<NutritionLog>
  ) {}

  @Get("mine")
  async getMyLogs(@Req() req: RequestWithUser) {
    return this.nutritionRepo.find({
      where: { user: { id: req.user.userId } },
      order: { createdAt: "DESC" }
    });
  }

  @Get("daily-summary")
  async getDailySummary(@Req() req: RequestWithUser, @Query("date") date: string) {
    return this.nutritionService.getDailySummary(req.user.userId, date);
  }

  @Post("analyze")
  @Throttle({ default: { limit: 15, ttl: 60 * 1000, blockDuration: 60 * 1000 } })
  async analyze(@Req() req: RequestWithUser, @Body() body: { image: string, note: string }) {
    const langs = await this.userRepo.manager.find("languages") as any[];
    const codes = langs.map(l => l.code);
    const cleanImage = body.image ? body.image.replace(/^data:image\/\w+;base64,/, '') : '';
    return this.aiService.analyzeNutritionMultiLang(cleanImage, body.note, codes);
  }

  @Post("confirm-save")
  @Throttle({ default: { limit: 30, ttl: 60 * 1000, blockDuration: 60 * 1000 } })
  async confirmSave(@Req() req: RequestWithUser, @Body() dto: {
    multiLangData: Record<string, any>,
    scanMode: string,
    image: string,
    imageUrl: string,
    serving: number,
    customDescription: string,
    healthScore: string,
    mealType: MealType
  }) {
    const { scanMode, ...body } = dto;
    let finalImageUrl = body.imageUrl || "";

    if (body.image) {
      if (body.image.length > 25000000) {
        throw new Error("Image too large");
      }
      const cleanBase64 = body.image.replace(/^data:image\/\w+;base64,/, '');
      const key = `meal/${req.user.userId}/${Date.now()}.jpg`;
      try {
        this.logger.log(`Uploading meal image to Cloudflare R2 key: ${key}`);
        finalImageUrl = await this.storageService.uploadBase64(key, cleanBase64, "image/jpeg");
        this.logger.log(`Meal image Cloudflare R2 upload success: ${finalImageUrl}`);
      } catch (err) {
        this.logger.error(`Cloudflare R2 upload failed for meal image: ${err.message}. Falling back to local storage.`, err.stack);
        const fileName = `meal-${Date.now()}.jpg`;
        const uploadDir = join(__dirname, "..", "..", "public", "uploads");
        if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
        fs.writeFileSync(join(uploadDir, fileName), cleanBase64, "base64");
        finalImageUrl = `/uploads/${fileName}`;
      }
    } else if (scanMode === "barcode" && body.imageUrl) {
      finalImageUrl = await this.downloadAndUploadToCloudflare(body.imageUrl, req.user.userId);
    }

    const portion = Number(body.serving) || 1;
    const defaultData = body.multiLangData["en"] || Object.values(body.multiLangData)[0];

    Object.keys(body.multiLangData).forEach(lang => {
      body.multiLangData[lang].description = body.customDescription;
    });

    const log = this.nutritionRepo.create({
      calories: Number(defaultData.calories) * portion,
      protein: Number(defaultData.protein) * portion,
      carbs: Number(defaultData.carbs) * portion,
      fat: Number(defaultData.fat) * portion,
      serving: portion,
      mealType: body.mealType || MealType.LUNCH,
      analysisResult: body.multiLangData,
      imageUrl: finalImageUrl,
      user: { id: req.user.userId }
    });

    return this.nutritionRepo.save(log);
  }

  @Post("log-recipe")
  async logFromRecipe(@Req() req: RequestWithUser, @Body() body: { recipeId: number, mealType: MealType, serving: number }) {
    return this.nutritionService.logFromRecipe(req.user.userId, body.recipeId, body.mealType, body.serving);
  }

  @Delete(":id")
  async delete(@Req() req: RequestWithUser, @Param("id") id: number) {
    const log = await this.nutritionRepo.findOne({ where: { id, user: { id: req.user.userId } } });
    if (log && log.imageUrl) {
      const key = this.storageService.extractKeyFromUrl(log.imageUrl);
      if (key) {
        try {
          await this.storageService.deleteObject(key);
          this.logger.log(`Deleted Cloudflare R2 meal image object: ${key}`);
        } catch (err) {
          this.logger.warn(`Failed to delete Cloudflare R2 meal image ${key}: ${err.message}`);
        }
      } else if (log.imageUrl.startsWith("/uploads/")) {
        try {
          const fullPath = join(__dirname, "..", "..", "public", log.imageUrl);
          if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
        } catch (e) {}
      }
    }
    return this.nutritionRepo.delete({ id, user: { id: req.user.userId } });
  }

  private async downloadAndUploadToCloudflare(url: string, userId: number): Promise<string> {
    if (!url) return "";
    const key = `meal/${userId}/barcode-${Date.now()}-${Math.floor(Math.random() * 1000)}.jpg`;
    try {
      const res = await axios.get(url, { responseType: "arraybuffer" });
      const buffer = Buffer.from(res.data);
      const publicUrl = await this.storageService.uploadBuffer(key, buffer, "image/jpeg");
      return publicUrl;
    } catch (err) {
      this.logger.warn(`Could not upload barcode image to Cloudflare R2, keeping original URL: ${err.message}`);
      return url;
    }
  }
}
