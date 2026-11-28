import { IsString, IsOptional, IsNumber, IsBoolean, IsDateString, IsEnum, MinLength, MaxLength, IsObject } from "class-validator";
import { Gender } from "../entities/user.entity";
import { FeedbackStatus, FeedbackType } from "../entities/feedback.entity";

export class UpdateProfileDto {
    @IsOptional()
    @IsString()
    @MinLength(3)
    fullName?: string;

    @IsOptional()
    @IsDateString()
    birthDate?: string;

    @IsOptional()
    @IsNumber()
    height?: number;

    @IsOptional()
    @IsEnum(Gender)
    gender?: Gender;

    @IsOptional()
    @IsNumber()
    weight?: number;

    @IsOptional()
    @IsNumber()
    chest?: number;

    @IsOptional()
    @IsNumber()
    waist?: number;

    @IsOptional()
    @IsNumber()
    hips?: number;

    @IsOptional()
    @IsNumber()
    thigh?: number;

    @IsOptional()
    @IsNumber()
    bicep?: number;
}

export class UpdateNotificationDto {
    @IsOptional()
    @IsBoolean()
    allEnabled?: boolean;

    @IsOptional()
    @IsBoolean()
    mealReminders?: boolean;

    @IsOptional()
    @IsBoolean()
    waterReminders?: boolean;

    @IsOptional()
    @IsBoolean()
    workoutReminders?: boolean;

    @IsOptional()
    @IsBoolean()
    healthTips?: boolean;
}

export class FeedbackDto {
    @IsString()
    @MinLength(10)
    @MaxLength(4000)
    message: string;

    @IsOptional()
    @IsEnum(FeedbackType)
    type?: FeedbackType;

    @IsOptional()
    @IsString()
    @MaxLength(120)
    screen?: string;

    @IsOptional()
    @IsString()
    @MaxLength(200)
    endpoint?: string;

    @IsOptional()
    @IsString()
    @MaxLength(12)
    method?: string;

    @IsOptional()
    @IsNumber()
    statusCode?: number;

    @IsOptional()
    @IsString()
    @MaxLength(1000)
    errorMessage?: string;

    @IsOptional()
    @IsObject()
    context?: Record<string, any>;
}

export class UpdateFeedbackStatusDto {
    @IsEnum(FeedbackStatus)
    status: FeedbackStatus;
}
