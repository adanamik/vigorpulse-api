import { Type } from "class-transformer";
import { IsArray, IsBoolean, IsDateString, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, ValidateNested } from "class-validator";

export class FitPlanExtraFoodDto {
  @IsString()
  @MaxLength(64)
  id: string;

  @IsString()
  @MaxLength(160)
  name: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(10000)
  calories?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1000)
  protein?: number;
}

export class FitPlanWorkoutSetDto {
  @IsString()
  @MaxLength(120)
  exerciseId: string;

  @IsInt()
  @Min(1)
  @Max(20)
  setNumber: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1000)
  weightKg?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000)
  reps?: number;

  @IsBoolean()
  completed: boolean;
}

export class UpdateFitPlanDailyLogDto {
  @IsDateString({ strict: true })
  date: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  completedMealIds?: string[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FitPlanExtraFoodDto)
  extraFoods?: FitPlanExtraFoodDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FitPlanWorkoutSetDto)
  workoutSets?: FitPlanWorkoutSetDto[];

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(20000)
  waterMl?: number;

  @IsOptional()
  @IsBoolean()
  iso100Taken?: boolean;

  @IsOptional()
  @IsBoolean()
  creatineTaken?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(20)
  @Max(500)
  weightKg?: number | null;

  @IsOptional()
  @IsNumber()
  @Min(20)
  @Max(500)
  waistCm?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;
}

export class FitPlanLogRangeDto {
  @IsDateString({ strict: true })
  from: string;

  @IsDateString({ strict: true })
  to: string;
}
