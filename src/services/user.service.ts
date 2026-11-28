import { BadRequestException, Injectable, NotFoundException, Inject } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { User } from "../entities/user.entity";
import { MealPlan } from "../entities/meal-plan.entity";
import { WorkoutPlan } from "../entities/workout-plan.entity";
import { Language } from "../entities/language.entity";
import { Measurement } from "../entities/measurement.entity";
import { AiService } from "./ai.service";
import { Exercise } from "../entities/exercise.entity";
import { RecipeService } from "./recipe.service";
import { UpdateProfileDto } from "../dtos/user-settings.dto";
import { UserDevice } from "../entities/user-device.entity";
import { CACHE_MANAGER } from "@nestjs/cache-manager";
import { Cache } from "cache-manager";
import { Feedback, FeedbackType } from "../entities/feedback.entity";
import { FeedbackDto } from "../dtos/user-settings.dto";

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Measurement) private measureRepo: Repository<Measurement>,
    @InjectRepository(Language) private langRepo: Repository<Language>,
    @InjectRepository(MealPlan) private mealPlanRepo: Repository<MealPlan>,
    @InjectRepository(WorkoutPlan) private workoutRepo: Repository<WorkoutPlan>,
    @InjectRepository(Exercise) private exerciseRepo: Repository<Exercise>,
    @InjectRepository(UserDevice) private deviceRepo: Repository<UserDevice>,
    @InjectRepository(Feedback) private feedbackRepo: Repository<Feedback>,
    private aiService: AiService,
    private recipeService: RecipeService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) {
  }

  private getAge(birthDate?: Date | null): number | null {
    if (!birthDate) return null;
    const today = new Date();
    const dob = new Date(birthDate);
    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) age--;
    return age > 0 ? age : null;
  }

  private resolveTrainingDays(exerciseFreq?: string | null): number {
    if (!exerciseFreq) return 3;
    const exact = Number(exerciseFreq);
    if (!Number.isNaN(exact) && exact > 0) return Math.min(Math.max(Math.round(exact), 2), 5);
    if (exerciseFreq.includes("6")) return 5;
    if (exerciseFreq.includes("5")) return 5;
    if (exerciseFreq.includes("3")) return 3;
    return 2;
  }

  private buildDayPattern(trainingDays: number, homeExerciseIds: number[], gymExerciseIds: number[]) {
    const homeIds = homeExerciseIds.length ? homeExerciseIds : gymExerciseIds;
    const gymIds = gymExerciseIds.length ? gymExerciseIds : homeExerciseIds;

    if (trainingDays >= 5) {
      return [
        { day: 1, type: "LIGHT_HOME", allowedExerciseIds: homeIds },
        { day: 2, type: "STRENGTH_GYM", allowedExerciseIds: gymIds },
        { day: 4, type: "STRENGTH_GYM", allowedExerciseIds: gymIds },
        { day: 5, type: "LIGHT_HOME", allowedExerciseIds: homeIds },
        { day: 6, type: "STRENGTH_GYM", allowedExerciseIds: gymIds },
      ];
    }

    if (trainingDays === 4) {
      return [
        { day: 1, type: "LIGHT_HOME", allowedExerciseIds: homeIds },
        { day: 2, type: "STRENGTH_GYM", allowedExerciseIds: gymIds },
        { day: 4, type: "STRENGTH_GYM", allowedExerciseIds: gymIds },
        { day: 6, type: "STRENGTH_GYM", allowedExerciseIds: gymIds },
      ];
    }

    if (trainingDays === 3) {
      return [
        { day: 2, type: "STRENGTH_GYM", allowedExerciseIds: gymIds },
        { day: 4, type: "STRENGTH_GYM", allowedExerciseIds: gymIds },
        { day: 6, type: "STRENGTH_GYM", allowedExerciseIds: gymIds },
      ];
    }

    return [
      { day: 2, type: "STRENGTH_GYM", allowedExerciseIds: gymIds },
      { day: 5, type: "LIGHT_HOME", allowedExerciseIds: homeIds },
    ];
  }

  private stringifyExerciseField(value: unknown): string {
    if (!value) return "";
    if (typeof value === "string") return value.toLowerCase();
    if (Array.isArray(value)) return value.map(item => this.stringifyExerciseField(item)).join(" ");
    if (typeof value === "object") return Object.values(value).map(item => this.stringifyExerciseField(item)).join(" ");
    return String(value).toLowerCase();
  }

  private getExerciseBuckets(exercises: Exercise[]) {
    const homeTerms = ["bodyweight", "body weight", "no equipment", "none", "mat", "band", "resistance band", "home"];
    const gymTerms = ["barbell", "dumbbell", "machine", "cable", "kettlebell", "bench", "smith", "plate", "gym"];

    const home = exercises.filter(ex => {
      const text = `${ this.stringifyExerciseField(ex.equipment) } ${ ex.category?.name || "" } ${ this.stringifyExerciseField(ex.primaryMuscles) }`;
      return homeTerms.some(term => text.includes(term)) || ex.difficulty === "Beginner";
    });

    const gym = exercises.filter(ex => {
      const text = `${ this.stringifyExerciseField(ex.equipment) } ${ ex.category?.name || "" }`;
      return gymTerms.some(term => text.includes(term)) || ex.difficulty === "Intermediate" || ex.difficulty === "Advanced";
    });

    return {
      home: home.length >= 5 ? home : exercises,
      gym: gym.length >= 5 ? gym : exercises,
    };
  }

  private normalizeWorkoutPlan(planData: Record<string, any>, languages: string[], exercises: Exercise[], dayPattern: any[]) {
    const exerciseById = new Map(exercises.map(ex => [ex.id, ex]));
    const allowedByDay = new Map(dayPattern.map(day => [day.day, new Set<number>(day.allowedExerciseIds)]));
    const typeByDay = new Map(dayPattern.map(day => [day.day, day.type]));

    return languages.reduce((result, lang) => {
      const localizedPlan = Array.isArray(planData?.[lang]) ? planData[lang] : [];
      result[lang] = dayPattern.map(dayConfig => {
        const aiDay = localizedPlan.find((day: any) => Number(day?.day) === dayConfig.day) || {};
        const allowedIds = allowedByDay.get(dayConfig.day) || new Set<number>();
        const normalizedExercises = (Array.isArray(aiDay.exercises) ? aiDay.exercises : [])
          .map((item: any) => {
            const exerciseId = Number(item?.exerciseId);
            const exercise = exerciseById.get(exerciseId);
            if (!exercise || !allowedIds.has(exerciseId)) return null;

            return {
              name: exercise.name?.[lang] || exercise.name?.en || exercise.searchKey,
              detail: item.detail || exercise.description?.[lang] || exercise.description?.en || "",
              searchKey: exercise.searchKey,
              exerciseId: exercise.id,
              sets: Number(item.sets) || exercise.suggestedSets,
              reps: item.reps || String(exercise.suggestedReps),
              restSeconds: Number(item.restSeconds) || (dayConfig.type === "LIGHT_HOME" ? 45 : 90),
            };
          })
          .filter(Boolean);
        const targetCount = dayConfig.type === "LIGHT_HOME" ? 4 : 5;
        const selectedIds = new Set(normalizedExercises.map((item: any) => item.exerciseId));

        for (const exerciseId of allowedIds) {
          if (normalizedExercises.length >= targetCount) break;
          if (selectedIds.has(exerciseId)) continue;

          const exercise = exerciseById.get(exerciseId);
          if (!exercise) continue;

          normalizedExercises.push({
            name: exercise.name?.[lang] || exercise.name?.en || exercise.searchKey,
            detail: exercise.description?.[lang] || exercise.description?.en || "",
            searchKey: exercise.searchKey,
            exerciseId: exercise.id,
            sets: exercise.suggestedSets,
            reps: String(exercise.suggestedReps),
            restSeconds: dayConfig.type === "LIGHT_HOME" ? 45 : 90,
          });
        }

        return {
          day: dayConfig.day,
          type: typeByDay.get(dayConfig.day),
          title: aiDay.title || (dayConfig.type === "LIGHT_HOME" ? "Light Home Workout" : "Strength Workout"),
          focus: aiDay.focus || "",
          exercises: normalizedExercises,
        };
      });
      return result;
    }, {} as Record<string, any>);
  }

  async registerDevice(userId: number, dto: { deviceId: string, brand: string, model: string, os: string, osVersion?: string, fcmToken?: string }) {
    let device = await this.deviceRepo.findOne({
      where: { user: { id: userId } }
    });

    if (device) {
      Object.assign(device, dto);
    } else {
      device = this.deviceRepo.create({
        ...dto,
        user: { id: userId }
      });
    }

    return this.deviceRepo.save(device);
  }
  
  async getNextMealFromPlan(userId: number, lang: string) {
    const mealPlan = await this.mealPlanRepo.findOne({
      where: { user: { id: userId } },
      relations: ["entries", "entries.recipe"],
      order: { createdAt: "DESC" }
    });

    if (!mealPlan || !mealPlan.entries) return null;

    const dayOfWeek = new Date().getDay();
    const currentDay = dayOfWeek === 0 ? 7 : dayOfWeek;
    const now = new Date();
    const currentTime = `${ now.getHours().toString().padStart(2, "0") }:${ now.getMinutes().toString().padStart(2, "0") }`;

    const nextEntry = mealPlan.entries
      .filter(e => e.dayNumber === currentDay)
      .find(e => e.time > currentTime);

    if (nextEntry && nextEntry.recipe) {
      const title = nextEntry.recipe.title[lang] || nextEntry.recipe.title["en"];
      return {
        title: nextEntry.type,
        description: `${ nextEntry.time } - ${ title }`,
        type: "meal"
      };
    }
    return null;
  }

  async generateAndSaveWorkoutPlan(userId: number) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException();

    const latestMeasurement = await this.measureRepo.findOne({
      where: { user: { id: userId } },
      order: { date: "DESC" }
    });

    const exercises = await this.exerciseRepo.find({ relations: ["category"] });
    if (!exercises.length) throw new BadRequestException("Exercise catalog is empty");
    const exerciseBuckets = this.getExerciseBuckets(exercises);
    const trainingDays = this.resolveTrainingDays(user.exerciseFreq);
    const dayPattern = this.buildDayPattern(
      trainingDays,
      exerciseBuckets.home.map(ex => ex.id),
      exerciseBuckets.gym.map(ex => ex.id)
    );

    const simplifiedExercises = exercises.map(ex => ({
      id: ex.id,
      name: ex.name["en"] || ex.searchKey,
      searchKey: ex.searchKey,
      category: ex.category?.name,
      difficulty: ex.difficulty,
      equipment: ex.equipment,
      primaryMuscles: ex.primaryMuscles,
      suggestedSets: ex.suggestedSets,
      suggestedReps: ex.suggestedReps,
    }));

    const languages = await this.langRepo.find();
    const codes = languages.map(l => l.code);

    let planData: Record<string, any> = {};
    try {
      planData = await this.aiService.generateWorkoutPlanOnly({
        goal: user.goal,
        gender: user.gender,
        age: this.getAge(user.birthDate),
        height: user.height || latestMeasurement?.height,
        weight: latestMeasurement?.weight,
        targetWeight: user.targetWeight,
        pace: user.pace,
        diet: user.diet,
        motivation: user.motivation,
        activityLevel: user.activityLevel,
        exerciseFreq: user.exerciseFreq,
        trainingDays,
        dayPattern
      }, codes, simplifiedExercises);
    } catch (e) {
      console.error("AI workout plan generation failed, falling back to default plan:", e);
    }

    const normalizedPlan = this.normalizeWorkoutPlan(planData, codes, exercises, dayPattern);

    await this.workoutRepo.delete({ user: { id: userId } });
    const savedPlan = await this.workoutRepo.save(this.workoutRepo.create({ plan: normalizedPlan, user }));

    user.onboardingStep = "completed";
    user.isOnboardingCompleted = true;
    await this.userRepo.save(user);
    return savedPlan;
  }

  async getLatestMealPlan(userId: number) {
    return this.mealPlanRepo.findOne({
      where: { user: { id: userId } },
      relations: ["entries", "entries.recipe"],
      order: { createdAt: "DESC" }
    });
  }

  async getLatestWorkoutPlan(userId: number) {
    return this.workoutRepo.findOne({ where: { user: { id: userId } }, order: { createdAt: "DESC" } });
  }

  async updateGoalAndRecalculate(userId: number, updateDto: any) {
    const user = await this.userRepo.findOne({
      where: { id: userId },
      relations: ["measurements"],
      select: ["id", "email", "fullName", "height", "gender", "birthDate", "language", "exerciseFreq", "diet", "pace", "motivation"]
    });

    if (!user) throw new NotFoundException();

    const latestMeasurement = await this.measureRepo.findOne({
      where: { user: { id: userId } },
      order: { date: "DESC" }
    });

    const currentWeight = latestMeasurement ? latestMeasurement.weight : 70;

    user.goal = updateDto.goal;
    user.targetWeight = Number(updateDto.targetWeight);
    user.pace = Number(updateDto.pace);
    user.diet = updateDto.diet;
    user.exerciseFreq = updateDto.exerciseFreq;
    user.motivation = updateDto.motivation;

    const weightDiff = Math.abs(currentWeight - user.targetWeight);
    const weeksToGoal = weightDiff / (user.pace || 0.5);
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + (weeksToGoal * 7));
    user.targetDate = targetDate;

    const languages = ["az", "en", "tr", "ru"];

    const aiPayload = {
      ...user,
      weight: currentWeight,
      targetWeight: user.targetWeight,
      pace: user.pace
    };

    const cacheKey = `ai_advice_${userId}_${JSON.stringify(aiPayload)}`;
    let advice = await this.cacheManager.get(cacheKey);
    if (!advice) {
      advice = await this.aiService.getHealthSuggestionsMultiLang(aiPayload, languages);
      await this.cacheManager.set(cacheKey, advice, 3600000);
    }

    user.smartAdviceCache = advice;
    const currentLang = user.language || "az";
    const langAdvice = advice[currentLang] || advice["en"];

    user.dailyCalorieTarget = langAdvice.dailyCalories;
    user.dailyProteinTarget = langAdvice.dailyProtein;
    user.dailyCarbsTarget = langAdvice.dailyCarbs;
    user.dailyFatTarget = langAdvice.dailyFat;

    await this.userRepo.save(user);

    await this.recipeService.generateWeeklyPlan(user);
    await this.generateAndSaveWorkoutPlan(user.id);

    return { success: true, user };
  }

  async updateProfile(userId: number, dto: UpdateProfileDto | any) {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException();

    const userFields = ["fullName", "birthDate", "gender", "height", "language"];
    const measureFields = ["weight", "chest", "waist", "hips", "thigh", "bicep"];

    userFields.forEach(field => {
      if (dto[field] !== undefined) {
        if (field === "birthDate") user[field] = new Date(dto[field]);
        else user[field] = dto[field];
      }
    });
    await this.userRepo.save(user);

    const hasMeasureUpdate = measureFields.some(f => dto[f] !== undefined);
    if (hasMeasureUpdate) {
      const lastM = await this.measureRepo.findOne({
        where: { user: { id: userId } },
        order: { date: "DESC" }
      });


      const newM = this.measureRepo.create({
        ...lastM,
        id: undefined,
        date: new Date(),
        user: { id: userId },
        height: user.height,
        weight: dto.weight !== undefined ? Number(dto.weight) : (lastM?.weight || 0),
        chest: dto.chest !== undefined ? Number(dto.chest) : (lastM?.chest || 0),
        waist: dto.waist !== undefined ? Number(dto.waist) : (lastM?.waist || 0),
        hips: dto.hips !== undefined ? Number(dto.hips) : (lastM?.hips || 0),
        thigh: dto.thigh !== undefined ? Number(dto.thigh) : (lastM?.thigh || 0),
        bicep: dto.bicep !== undefined ? Number(dto.bicep) : (lastM?.bicep || 0)
      });
      await this.measureRepo.save(newM);
    }

    const updatedUser = await this.userRepo.findOne({ where: { id: userId } });
    const latestMeasure = await this.measureRepo.findOne({ where: { user: { id: userId } }, order: { date: "DESC" } });

    if (!updatedUser) throw new NotFoundException();
    const { password, ...result } = updatedUser;
    const { id: measurementId, user: _mUser, ...measureData } = latestMeasure || {};
    return { ...measureData, ...result, id: updatedUser.id, measurementId };
  }

  async updateLanguage(userId: number, language: string) {
    await this.userRepo.update(userId, { language });
    return { success: true, language };
  }

  async saveFeedback(userId: number, dto: FeedbackDto) {
    const feedback = this.feedbackRepo.create({
      ...dto,
      type: dto.type || FeedbackType.GENERAL,
      user: { id: userId }
    });

    const saved = await this.feedbackRepo.save(feedback);
    return { success: true, id: saved.id };
  }
}
