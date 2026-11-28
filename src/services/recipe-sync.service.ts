import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Recipe } from "../entities/recipe.entity";
import { RecipeCategory } from "../entities/recipe-category.entity";
import { AiService } from "./ai.service";
import axios from "axios";
import * as fs from "fs";
import { join } from "path";
import { ConfigService } from "@nestjs/config";

@Injectable()
export class RecipeSyncService {
    private readonly logger = new Logger(RecipeSyncService.name);

    constructor(
        @InjectRepository(Recipe) private recipeRepo: Repository<Recipe>,
        @InjectRepository(RecipeCategory) private categoryRepo: Repository<RecipeCategory>,
        private aiService: AiService,
        private config: ConfigService,
    ) {
    }

    async syncAllRecipes() {
        const categories = ["breakfast", "appetizer", "main course", "salad", "soup", "snack"];

        for (const catName of categories) {
            try {
                let category = await this.categoryRepo.findOne({ where: { name: catName.toUpperCase() } });
                if (!category) {
                    category = await this.categoryRepo.save(this.categoryRepo.create({ name: catName.toUpperCase() }));
                }

                this.logger.log(`Fetching recipes for: ${ catName }`);
                const res = await axios.get(`https://api.spoonacular.com/recipes/random`, {
                    params: { number: 20, tags: catName, apiKey: this.config.get<string>("SPOONACULAR_API_KEY") },
                });

                if (res.data && res.data.recipes) {
                    for (const raw of res.data.recipes) {
                        const existing = await this.recipeRepo.findOne({ where: { originalName: raw.title } });
                        if (existing) {
                            this.logger.log(`Skipping existing recipe: ${ raw.title }`);
                            continue;
                        }

                        const localImg = await this.downloadFile(raw.image);

                        const translated = await this.aiService.translateRecipe({
                            title: raw.title,
                            instructions: raw.instructions || raw.summary,
                        }, ["tr", "en", "ru", "az"]);

                        const nutrition = await this.getNutrition(raw.id);

                        const recipe = new Recipe();
                        recipe.originalName = raw.title;
                        recipe.title = translated.titles;
                        recipe.instructions = translated.instructions;
                        recipe.imageUrl = localImg;
                        recipe.prepTime = raw.readyInMinutes;
                        recipe.isLocal = false;
                        recipe.category = category;
                        recipe.calories = nutrition.calories;
                        recipe.protein = nutrition.protein;
                        recipe.carbs = nutrition.carbs;
                        recipe.fat = nutrition.fat;

                        await this.recipeRepo.save(recipe);
                        this.logger.log(`Saved: ${ raw.title } in ${ catName }`);
                    }
                }
            } catch (e) {
                this.logger.error(`Error on category ${ catName }: ${ e.message }`);
            }
        }
    }

    private async getNutrition(id: number) {
        try {
            const res = await axios.get(`https://api.spoonacular.com/recipes/${ id }/nutritionWidget.json`, {
                params: { apiKey: this.config.get<string>("SPOONACULAR_API_KEY") },
            });
            return {
                calories: parseFloat(res.data.calories) || 0,
                protein: parseFloat(res.data.protein.replace("g", "")) || 0,
                carbs: parseFloat(res.data.carbs.replace("g", "")) || 0,
                fat: parseFloat(res.data.fat.replace("g", "")) || 0,
            };
        } catch {
            return { calories: 0, protein: 0, carbs: 0, fat: 0 };
        }
    }

    private async downloadFile(url: string): Promise<string> {
        if (!url) return "";
        try {
            const fileName = `recipe-${ Date.now() }-${ Math.floor(Math.random() * 1000) }.jpg`;
            const uploadDir = join(__dirname, "..", "..", "public", "uploads", "recipe");
            if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
            const filePath = join(uploadDir, fileName);
            const response = await axios({ url, method: "GET", responseType: "stream" });
            const writer = fs.createWriteStream(filePath);
            return new Promise((resolve) => {
                writer.on("finish", () => resolve(`/uploads/${ fileName }`));
                writer.on("error", () => resolve(""));
            });
        } catch {
            return "";
        }
    }
}