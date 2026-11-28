import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  SetMetadata,
  UploadedFiles,
  UseGuards,
  UseInterceptors
} from "@nestjs/common";
import { FileFieldsInterceptor } from "@nestjs/platform-express";
import { diskStorage } from "multer";
import { extname } from "path";
import { ExerciseService, PaginatedExercises } from "../services/exercise.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard } from "../auth/roles.guard";
import { Exercise } from "../entities/exercise.entity";

@Controller("exercises")
@UseGuards(JwtAuthGuard, RolesGuard)
export class ExerciseController {
  constructor(private readonly exerciseService: ExerciseService) {
  }

  @Get("categories")
  async getCategories() {
    return this.exerciseService.findAllCategories();
  }

  @Get(":id")
  async findOne(@Param("id") id: number): Promise<Exercise | null> {
    return this.exerciseService.findOne(id);
  }

  @Post()
  @SetMetadata("roles", ["admin"])
  @UseInterceptors(FileFieldsInterceptor([
    { name: "image", maxCount: 1 },
    { name: "video", maxCount: 1 }
  ], {
    storage: diskStorage({
      destination: "./public/uploads",
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        cb(null, `${ file.fieldname }-${ uniqueSuffix }${ extname(file.originalname) }`);
      }
    })
  }))
  async create(
    @UploadedFiles() files: { image?: Express.Multer.File[], video?: Express.Multer.File[] },
    @Body() body: Record<string, any>
  ): Promise<Exercise> {
    const data = {
      ...body,
      categoryId: Number(body["categoryId"]),
      suggestedSets: Number(body["suggestedSets"]),
      suggestedReps: Number(body["suggestedReps"]),
      imageUrl: files.image?.[0] ? `/uploads/image/${ files.image[0].filename }` : undefined,
      videoUrl: files.video?.[0] ? `/uploads/video/${ files.video[0].filename }` : undefined
    };
    return this.exerciseService.create(data);
  }

  @Get()
  async findAll(
    @Query("page") page?: string,
    @Query("limit") limit?: string,
    @Query("search") search?: string,
  ): Promise<Exercise[] | PaginatedExercises> {
    if (page || limit || search) {
      return this.exerciseService.findPaginated(Number(page), Number(limit), search || "");
    }
    return this.exerciseService.findAll();
  }
}
