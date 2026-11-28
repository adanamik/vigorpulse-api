import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Exercise } from "../entities/exercise.entity";
import { ExerciseCategory } from "../entities/exercise-category.entity";
import axios from "axios";
import * as fs from "fs";
import { join } from "path";
import { AiService } from "./ai.service";
import { ConfigService } from "@nestjs/config";

@Injectable()
export class ExerciseSyncService {
  private readonly logger = new Logger(ExerciseSyncService.name);

  constructor(@InjectRepository(Exercise) private exRepo: Repository<Exercise>,
              @InjectRepository(ExerciseCategory) private catRepo: Repository<ExerciseCategory>,
              private aiService: AiService,
              private config: ConfigService) {
  }

  async syncAll(exerciseMap: Record<string, string[]>) {
    for (const [categoryName, searchKeys] of Object.entries(exerciseMap)) {
      let category = await this.catRepo.findOne({ where: { name: categoryName.toUpperCase() } });
      if (!category) {
        category = await this.catRepo.save(this.catRepo.create({ name: categoryName.toUpperCase() }));
      }

      for (const searchKey of searchKeys) {
        try {
          const searchRes = await axios.get(`${ this.config.get<string>("RAPIDAPI_BASE_URL") || "https://edb-with-videos-and-images-by-ascendapi.p.rapidapi.com/api/v1" }/exercises/search`, {
            params: { search: searchKey.toLowerCase() },
            headers: {
              "x-rapidapi-key": this.config.get<string>("RAPIDAPI_KEY"),
              "x-rapidapi-host": this.config.get<string>("RAPIDAPI_HOST")
            }
          });

          if (searchRes.data.success && Array.isArray(searchRes.data.data)) {
            for (const item of searchRes.data.data) {
              const existing = await this.exRepo.findOne({
                where: { searchKey: item.name }
              });

              if (existing) continue;

              const detailsRes = await axios.get(`${ this.config.get<string>("RAPIDAPI_BASE_URL") || "https://edb-with-videos-and-images-by-ascendapi.p.rapidapi.com/api/v1" }/exercises/${ item.exerciseId }`, {
                headers: {
                  "x-rapidapi-key": this.config.get<string>("RAPIDAPI_KEY"),
                  "x-rapidapi-host": this.config.get<string>("RAPIDAPI_HOST")
                }
              });

              const raw = detailsRes.data.data;

              const localImg = await this.downloadFile(raw.imageUrl, "jpg");
              const localVid = await this.downloadFile(raw.videoUrl, "mp4");

              const translations = await this.translateExercise(raw);

              const newEx = new Exercise();
              newEx.name = translations.names;
              newEx.searchKey = raw.name;
              newEx.description = translations.descriptions;
              newEx.benefit = translations.benefits;
              newEx.imageUrl = localImg;
              newEx.videoUrl = localVid;
              newEx.suggestedSets = translations.suggestedSets || 3;
              newEx.suggestedReps = translations.suggestedReps || 12;
              newEx.category = category;

              await this.exRepo.save(newEx);
              this.logger.log(`Saved: ${ raw.name } (Sets: ${ newEx.suggestedSets }, Reps: ${ newEx.suggestedReps })`);
            }
          }
        } catch (e) {
          this.logger.error(`Error on ${ searchKey }: ${ e.message }`);
        }
      }
    }
  }

  async bulkUpdateExercises() {
    const exercises = await this.exRepo.find();
    this.logger.log(`Starting bulk update for ${ exercises.length } exercises...`);

    for (const ex of exercises) {
      try {
        const enrichedData = await this.getEnrichedDataFromAi(ex);

        ex.difficulty = enrichedData.difficulty;
        ex.calories = enrichedData.calories;
        ex.duration = enrichedData.duration;
        ex.equipment = enrichedData.equipment;
        ex.primaryMuscles = enrichedData.primaryMuscles;
        ex.secondaryMuscles = enrichedData.secondaryMuscles;

        await this.exRepo.save(ex);
        this.logger.log(`Updated metadata for: ${ ex.name["en"] || ex.searchKey }`);
      } catch (e) {
        this.logger.error(`Failed to update exercise ${ ex.id }: ${ e.message }`);
      }
    }
    this.logger.log("Bulk update completed.");
  }

  private async getEnrichedDataFromAi(ex: Exercise) {
    const prompt = `Analyze this exercise and estimate REALISTIC fitness metadata.
        Exercise Name (EN): ${ ex.name["en"] }
        Description (EN): ${ ex.description["en"] }
        Suggested Sets: ${ ex.suggestedSets }
        Suggested Reps: ${ ex.suggestedReps }
        
        STRICT LANGUAGE RULES FOR TRANSLATIONS (tr, en, ru, az):
        - AZ (Azerbaijani) must be native. No Turkish terms like 'ısınma', 'omuz', 'pazu', 'karın'.
        - Use 'isinmə', 'çiyin', 'qol', 'qarın', 'nahar', 'şam yeməyi'.
        
        INSTRUCTIONS:
        1. "difficulty": Choose based on the exercise complexity (Beginner, Intermediate, Advanced).
        2. "calories": ESTIMATE realistic calories burned for the suggested sets/reps based on effort level.
        3. "duration": ESTIMATE average completion time in minutes including rest.
        4. "equipment", "primaryMuscles", "secondaryMuscles": Translate into 4 languages.
        
        Return ONLY valid JSON:
        {
          "difficulty": "string",
          "calories": number,
          "duration": number,
          "equipment": { "tr": "", "en": "", "ru": "", "az": "" },
          "primaryMuscles": { "tr": "", "en": "", "ru": "", "az": "" },
          "secondaryMuscles": { "tr": "", "en": "", "ru": "", "az": "" }
        }`;

    const model = this.aiService.getGeminiModel();
    const result = await model.generateContent(prompt);
    const cleanText = result.response.text().replace(/```json|```/g, "").trim();
    return JSON.parse(cleanText);
  }

  private async downloadFile(url: string, ext: string): Promise<string | null> {
    if (!url) return null;
    try {
      const fileName = `sync-${ Date.now() }-${ Math.floor(Math.random() * 100000) }.${ ext }`;
      const uploadDir = join(__dirname, "..", "..", "public", "uploads", "exercise", ext === "jpg" ? "image" : "video");
      if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

      const filePath = join(uploadDir, fileName);
      const response = await axios({ url, method: "GET", responseType: "stream" });
      const writer = fs.createWriteStream(filePath);

      return new Promise((resolve, reject) => {
        writer.on("finish", () => resolve(`/uploads/${ fileName }`));
        writer.on("error", reject);
      });
    } catch (e) {
      return null;
    }
  }

  private async translateExercise(data: any) {
    const prompt = `Translate fitness details and suggest workout volume.
        Original Name: ${ data.name }
        Overview: ${ data.overview }
        Instructions: ${ data.instructions.join(" ") }
        
        STRICT LANGUAGE RULES:
        - AZ must be 100% native. No Turkish terms like 'ısınma', 'omuz', 'karın'.
        - Use 'isinmə', 'çiyin', 'qarın', 'nahar', 'şam yeməyi'.
        
        Task:
        1. Translate fields to tr, en, ru, az.
        2. Based on the exercise difficulty and type, suggest professional "suggestedSets" and "suggestedReps" as integers.
        
        Return ONLY JSON:
        {
          "names": { "tr": "", "en": "", "ru": "", "az": "" },
          "descriptions": { "tr": "", "en": "", "ru": "", "az": "" },
          "benefits": { "tr": "", "en": "", "ru": "", "az": "" },
          "suggestedSets": number,
          "suggestedReps": number
        }`;

    const model = this.aiService.getGeminiModel();
    const result = await model.generateContent(prompt);
    const cleanText = result.response.text().replace(/```json|```/g, "").trim();
    return JSON.parse(cleanText);
  }
}