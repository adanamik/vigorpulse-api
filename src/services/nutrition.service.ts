import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Between, Repository } from "typeorm";
import { MealType, NutritionLog } from "../entities/nutrition-log.entity";
import { Recipe } from "../entities/recipe.entity";

@Injectable()
export class NutritionService {
  constructor(@InjectRepository(NutritionLog) private nutritionRepo: Repository<NutritionLog>,
    @InjectRepository(Recipe) private recipeRepo: Repository<Recipe>) {
  }

  async getDailySummary(userId: number, dateStr: string) {
    const start = new Date(dateStr);
    start.setHours(0, 0, 0, 0);
    const end = new Date(dateStr);
    end.setHours(23, 59, 59, 999);

    const logs = await this.nutritionRepo.find({
      where: {
        user: { id: userId },
        createdAt: Between(start, end)
      },
      relations: ["recipe"]
    });

    const summary = {
      totalCalories: 0,
      totalProtein: 0,
      totalCarbs: 0,
      totalFat: 0,
      meals: {
        BREAKFAST: [],
        SNACK1: [],
        LUNCH: [],
        SNACK2: [],
        DINNER: [],
        SNACK3: []
      }
    };

    logs.forEach(log => {
      summary.totalCalories += log.calories;
      summary.totalProtein += log.protein;
      summary.totalCarbs += log.carbs;
      summary.totalFat += log.fat;
      if (summary.meals[log.mealType]) {
        summary.meals[log.mealType].push(log);
      }
    });

    return summary;
  }

  async logFromRecipe(userId: number, recipeId: number, mealType: MealType, serving: number) {
    const recipe = await this.recipeRepo.findOneOrFail({ where: { id: recipeId } });

    const log = this.nutritionRepo.create({
      user: { id: userId },
      recipe: { id: recipeId },
      mealType: mealType,
      serving: serving,
      calories: recipe.calories * serving,
      protein: recipe.protein * serving,
      carbs: recipe.carbs * serving,
      fat: recipe.fat * serving,
      imageUrl: recipe.imageUrl,
      analysisResult: recipe.title
    });

    return this.nutritionRepo.save(log);
  }
}