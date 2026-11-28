import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Recipe } from '../entities/recipe.entity';
import { User } from '../entities/user.entity';
import { MealPlan } from '../entities/meal-plan.entity';
import { MealEntry } from '../entities/meal-entry.entity';
import { AiService } from './ai.service';
import { RecipeCategory } from '../entities/recipe-category.entity';

export interface PaginatedRecipes {
  items: Recipe[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

@Injectable()
export class RecipeService {
  constructor(@InjectRepository(Recipe) private recipeRepo: Repository<Recipe>,
    @InjectRepository(RecipeCategory)
    private categoryRepo: Repository<RecipeCategory>,
    @InjectRepository(MealPlan) private planRepo: Repository<MealPlan>,
    @InjectRepository(MealEntry) private entryRepo: Repository<MealEntry>,
    private aiService: AiService) {
  }

  async getCategorizedRecipes() {
    const categories = await this.categoryRepo.find({
      relations: ['recipes'],
    });

    return categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      imageUrl: cat.imageUrl,
      recipes: cat.recipes.slice(0, 6),
    }));
  }

  async getRecipesByCategoryId(categoryId: number) {
    return this.categoryRepo.findOne({
      where: { id: categoryId },
      relations: ['recipes'],
    });
  }

  async findAllCategories() {
    return this.categoryRepo.find();
  }

  async findAllRecipes() {
    return this.recipeRepo.find({ relations: ['category'] });
  }

  async findPaginatedRecipes(page: number, limit: number, search = ''): Promise<PaginatedRecipes> {
    const safePage = Number.isFinite(page) && page > 0 ? page : 1;
    const safeLimit = Number.isFinite(limit) && limit > 0 ? Math.min(limit, 100) : 20;
    const query = this.recipeRepo
      .createQueryBuilder('recipe')
      .leftJoinAndSelect('recipe.category', 'category')
      .orderBy('recipe.id', 'DESC')
      .skip((safePage - 1) * safeLimit)
      .take(safeLimit);

    const term = search.trim().toLowerCase();
    if (term) {
      query.andWhere(
        `(
          LOWER(JSON_UNQUOTE(JSON_EXTRACT(recipe.title, '$.tr'))) LIKE :term OR
          LOWER(JSON_UNQUOTE(JSON_EXTRACT(recipe.title, '$.en'))) LIKE :term OR
          LOWER(JSON_UNQUOTE(JSON_EXTRACT(recipe.title, '$.az'))) LIKE :term OR
          LOWER(JSON_UNQUOTE(JSON_EXTRACT(recipe.title, '$.ru'))) LIKE :term OR
          LOWER(recipe.originalName) LIKE :term OR
          LOWER(category.name) LIKE :term
        )`,
        { term: `%${term}%` },
      );
    }

    const [items, total] = await query.getManyAndCount();

    return {
      items,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    };
  }

  async findOne(id: number) {
    return this.recipeRepo.findOne({ where: { id }, relations: ['category'] });
  }

  async createRecipe(dto: any, file?: Express.Multer.File): Promise<Recipe> {
    const recipe = new Recipe();
    const data = this.prepareData(dto, file);
    Object.assign(recipe, data);
    return this.recipeRepo.save(recipe);
  }

  async updateRecipe(
    id: number,
    dto: any,
    file?: Express.Multer.File,
  ): Promise<Recipe> {
    const recipe = await this.findOne(id);
    const data = this.prepareData(dto, file);
    Object.assign(recipe, data);
    return this.recipeRepo.save(recipe);
  }

  async deleteRecipe(id: number): Promise<void> {
    await this.recipeRepo.delete(id);
  }

  async generateWeeklyPlan(user: User) {
    const recipes = await this.recipeRepo.find();

    const userDiet = (user.diet || 'CLASSIC').toUpperCase();
    const filteredRecipes = recipes.filter(r => {
      const recipeDiet = (r.dietType || 'Classic').toUpperCase();
      if (userDiet === 'VEGAN') return recipeDiet === 'VEGAN';
      if (userDiet === 'VEGETARIAN') return recipeDiet === 'VEGETARIAN' || recipeDiet === 'VEGAN';
      if (userDiet === 'PESKATARIAN') return recipeDiet === 'PESKATARIAN' || recipeDiet === 'VEGETARIAN' || recipeDiet === 'VEGAN';
      return true;
    });

    const recipeMapById = new Map(filteredRecipes.map((r) => [r.id, r]));
    const recipeMapByName = new Map(
      filteredRecipes.map((r) => [r.originalName.toLowerCase(), r]),
    );

    const simplifiedRecipes = filteredRecipes.map((r) => ({
      id: r.id,
      isLocal: r.isLocal,
      originalName: r.originalName,
      calories: r.calories,
      protein: r.protein,
      carbs: r.carbs,
      fat: r.fat,
      countries: r.countries,
      dietType: r.dietType,
    }));

    let aiPlan: Record<string, any> = {};

    console.log({ simplifiedRecipes, aiPlan });
    try {
      aiPlan = await this.aiService.generateMealPlanOnly(
        {
          weight: user.measurements?.[0]?.weight || 70,
          targetWeight: user.targetWeight,
          goal: user.goal,
          gender: user.gender,
          activityLevel: user.activityLevel,
          dailyCalorieTarget: user.dailyCalorieTarget,
          dailyProteinTarget: user.dailyProteinTarget,
          dailyCarbsTarget: user.dailyCarbsTarget,
          dailyFatTarget: user.dailyFatTarget,
          country: user.country,
          diet: user.diet,
        },
        ['az', 'en', 'tr', 'ru'],
        simplifiedRecipes,
      );
    } catch (e) {
      console.log({e});
      console.error('AI Meal plan generation error, using fallback recipes:', e);
    }

    console.log({ aiPlan });

    const plan = new MealPlan();
    plan.user = user;
    plan.startDate = new Date();
    const savedPlan = await this.planRepo.save(plan);

    const entries: MealEntry[] = [];
    let currentLangPlan = aiPlan && (aiPlan[user.language || 'az'] || aiPlan['en'] || aiPlan);

    if (!Array.isArray(currentLangPlan)) {
      currentLangPlan = [];
      const mealTypesFallback = ['BREAKFAST', 'SNACK1', 'LUNCH', 'SNACK2', 'DINNER', 'SNACK3'];
      for (let day = 1; day <= 7; day++) {
        currentLangPlan.push({
          day,
          meals: mealTypesFallback.map((type, idx) => ({
            type,
            time: this.getDefaultTime(type) || '12:00',
            recipeId: filteredRecipes[idx % filteredRecipes.length]?.id || recipes[idx % recipes.length]?.id,
          })),
        });
      }
    }

    for (const dayPlan of currentLangPlan) {
      const mealTypes = [
        'BREAKFAST',
        'SNACK1',
        'LUNCH',
        'SNACK2',
        'DINNER',
        'SNACK3',
      ];

      for (const type of mealTypes) {
        const meal = (dayPlan.meals || []).find((m: any) => m.type === type);
        if (!meal) continue;

        let foundRecipe = recipeMapById.get(meal.recipeId);
        if (!foundRecipe && meal.originalName) {
          foundRecipe = recipeMapByName.get(meal.originalName.toLowerCase());
        }

        if (!foundRecipe) {
          foundRecipe = filteredRecipes[Math.floor(Math.random() * filteredRecipes.length)] || recipes[0];
        }

        if (!foundRecipe) continue;

        const entry = new MealEntry();
        entry.dayNumber = dayPlan.day || 1;
        entry.type = foundRecipe.calories > 0 ? meal.type : type;
        entry.time = meal.time || this.getDefaultTime(type) || '12:00';
        entry.recipe = foundRecipe;
        entry.mealPlan = savedPlan;
        entries.push(entry);
      }
    }

    console.log({ entries });

    await this.entryRepo.save(entries);
    return savedPlan;
  }

  async fixZeroValueRecipes() {
    const zeroRecipes = await this.recipeRepo.find({
      where: [{ calories: 0 }, { protein: 0 }, { carbs: 0 }, { fat: 0 }],
    });

    let successCount = 0;

    for (const recipe of zeroRecipes) {
      try {
        const title =
          recipe.originalName ||
          (recipe.title && recipe.title['en']) ||
          'Unknown Dish';
        const instText = recipe.instructions
          ? typeof recipe.instructions === 'string'
            ? recipe.instructions
            : JSON.stringify(recipe.instructions)
          : '';

        const macros = await this.aiService.estimateRecipeMacros(
          title,
          instText,
        );

        if (macros && typeof macros.calories === 'number') {
          recipe.calories = macros.calories;
          recipe.protein = macros.protein || 0;
          recipe.carbs = macros.carbs || 0;
          recipe.fat = macros.fat || 0;

          await this.recipeRepo.save(recipe);
          successCount++;
        }
      } catch (error) {
        console.error(`Error ID ${recipe.id}:`, error.message);
      }
    }
    return {
      success: true,
      totalFixed: successCount,
      totalAttempted: zeroRecipes.length,
    };
  }

  async fixNullCountryValueRecipes() {
    const nullCountryRecipes = await this.recipeRepo.find({
      where: { countries: null },
    });

    let successCount = 0;

    for (const recipe of nullCountryRecipes) {
      try {
        const title =
          recipe.originalName ||
          (recipe.title && recipe.title['en']) ||
          'Unknown Dish';
        const instText = recipe.instructions
          ? typeof recipe.instructions === 'string'
            ? recipe.instructions
            : JSON.stringify(recipe.instructions)
          : '';

        const { countries } = await this.aiService.estimateRecipeCountry(title, instText);

        console.log({ countries });

        if (countries) {
          recipe.countries = countries?.map((c: string) => c.trim()) || [];
          if (recipe.countries.includes('AZ') || recipe.countries.includes('TR')) {
            recipe.isLocal = true;
          }

          await this.recipeRepo.save(recipe);
          successCount++;
        }
      } catch (error) {
        console.error(`Error ID ${recipe.id}:`, error.message);
      }
    }
    return {
      success: true,
      totalFixed: successCount,
      totalAttempted: nullCountryRecipes.length,
    };
  }

  private prepareData(dto: any, file?: Express.Multer.File) {
    const data = { ...dto };
    if (file) {
      data.imageUrl = `/uploads/${file.filename}`;
    }

    if (typeof data.title === 'string') data.title = JSON.parse(data.title);
    if (typeof data.instructions === 'string')
      data.instructions = JSON.parse(data.instructions);
    if (typeof data.benefit === 'string')
      data.benefit = JSON.parse(data.benefit);

    if (data.countries) {
      if (typeof data.countries === 'string') {
        try {
          data.countries = JSON.parse(data.countries);
        } catch {
          data.countries = data.countries
            .split(',')
            .map((c: string) => c.trim());
        }
      }
    }

    if (data.calories) data.calories = Number(data.calories);
    if (data.protein) data.protein = Number(data.protein);
    if (data.carbs) data.carbs = Number(data.carbs);
    if (data.fat) data.fat = Number(data.fat);
    if (data.prepTime) data.prepTime = Number(data.prepTime);

    if (data.isLocal !== undefined) {
      data.isLocal =
        data.isLocal === 'true' ||
        data.isLocal === 1 ||
        data.isLocal === '1' ||
        data.isLocal === true;
    }

    if (data.categoryId) {
      data.category = { id: Number(data.categoryId) };
      delete data.categoryId;
    }
    return data;
  }

  private getDefaultTime(type: string): string {
    const times = {
      BREAKFAST: '08:00',
      SNACK1: '11:00',
      LUNCH: '13:30',
      SNACK2: '16:00',
      DINNER: '19:30',
      SNACK3: '21:30',
    };
    return times[type];
  }
}
