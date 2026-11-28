import { IsArray, IsEnum, IsISO8601, IsNumber, Min, ValidateNested } from "class-validator";
import { Type } from "class-transformer";
import { StepGoalPeriod } from "../entities/step-goal.entity";

export class UpsertStepGoalDto {
  @IsEnum(StepGoalPeriod)
  period: StepGoalPeriod;

  @IsNumber()
  @Min(1)
  targetSteps: number;
}

export class WalkRoutePointDto {
  @IsNumber()
  latitude: number;

  @IsNumber()
  longitude: number;

  @IsNumber()
  timestamp: number;
}

export class CreateWalkSessionDto {
  @IsNumber()
  @Min(0)
  steps: number;

  @IsNumber()
  @Min(0)
  distanceMeters: number;

  @IsNumber()
  @Min(0)
  caloriesBurned: number;

  @IsNumber()
  @Min(1)
  durationSeconds: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WalkRoutePointDto)
  route: WalkRoutePointDto[];

  @IsISO8601()
  startedAt: string;

  @IsISO8601()
  endedAt: string;
}
