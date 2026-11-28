import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Put,
  SetMetadata,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { PaginatedRecipes, RecipeService } from '../services/recipe.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';

@Controller('recipes')
export class RecipeController {
  constructor(private readonly recipeService: RecipeService) {}

  @Get('categories')
  async findAllCategories() {
    return this.recipeService.findAllCategories();
  }

  @Get('categorized')
  async getCategorized() {
    return this.recipeService.getCategorizedRecipes();
  }

  @Get('category/:id')
  async getByCategory(@Param('id') id: number) {
    return this.recipeService.getRecipesByCategoryId(id);
  }

  @Get()
  async findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ): Promise<PaginatedRecipes | Awaited<ReturnType<RecipeService['findAllRecipes']>>> {
    if (page || limit || search) {
      return this.recipeService.findPaginatedRecipes(Number(page), Number(limit), search || '');
    }
    return this.recipeService.findAllRecipes();
  }

  @Get(':id')
  async findOne(@Param('id') id: number) {
    return this.recipeService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @SetMetadata('roles', ['admin'])
  @UseInterceptors(
    FileInterceptor('image', {
      storage: diskStorage({
        destination: './public/uploads',
        filename: (req, file, cb) => {
          const uniqueSuffix =
            Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `recipe-${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  async create(@UploadedFile() file: Express.Multer.File, @Body() dto: any) {
    return this.recipeService.createRecipe(dto, file);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @SetMetadata('roles', ['admin'])
  @UseInterceptors(
    FileInterceptor('image', {
      storage: diskStorage({
        destination: './public/uploads',
        filename: (req, file, cb) => {
          const uniqueSuffix =
            Date.now() + '-' + Math.round(Math.random() * 1e9);
          cb(null, `recipe-${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
    }),
  )
  async update(
    @Param('id') id: number,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: any,
  ) {
    return this.recipeService.updateRecipe(id, dto, file);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @SetMetadata('roles', ['admin'])
  async remove(@Param('id') id: number) {
    return this.recipeService.deleteRecipe(id);
  }
}
