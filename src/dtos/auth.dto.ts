import { IsDateString, IsEmail, IsEnum, IsNumber, IsOptional, IsString, MinLength } from "class-validator";
import { ActivityLevel, Gender, UserGoal } from "../entities/user.entity";

export class RegisterDto {
    @IsEmail()
    email: string;
    @IsString()
    @MinLength(3)
    fullName: string;
    @IsString()
    @IsOptional()
    firstName?: string;
    @IsString()
    @IsOptional()
    lastName?: string;
    @IsString()
    @IsOptional()
    password?: string;
    @IsString()
    @IsOptional()
    providerId?: string;
    language: string;
    @IsString()
    @IsOptional()
    country?: string;
    @IsString()
    @IsOptional()
    os?: string;
}

export class LoginDto {
    @IsEmail()
    email: string;
    @IsString()
    @IsOptional()
    password?: string;
    language: string;
    @IsString()
    @IsOptional()
    country?: string;
    @IsString()
    @IsOptional()
    os?: string;
}

export class GoogleLoginDto {
    @IsString()
    token: string;
    @IsString()
    @IsOptional()
    country?: string;
    @IsString()
    @IsOptional()
    os?: string;
}

export class AppleLoginDto {
    @IsString()
    identityToken: string;
    @IsOptional()
    @IsString()
    fullName?: string;
    @IsString()
    @IsOptional()
    country?: string;
    @IsString()
    @IsOptional()
    os?: string;
}

export class OnboardingDto {
    @IsNumber()
    height: number;
    @IsNumber()
    weight: number;
    @IsNumber()
    @IsOptional()
    arm: number;
    @IsEnum(Gender)
    gender: Gender;
    @IsEnum(ActivityLevel)
    activityLevel: ActivityLevel;
    @IsNumber()
    dailyWaterTarget: number;
    @IsNumber()
    dailyStepTarget: number;
    @IsEnum(UserGoal)
    goal: UserGoal;
    @IsNumber()
    targetWeight: number;
    @IsDateString()
    targetDate: string;
    @IsString()
    @IsOptional()
    diet?: string;
    @IsNumber()
    @IsOptional()
    pace?: number;
    @IsString()
    @IsOptional()
    exerciseFreq?: string;
    @IsString()
    @IsOptional()
    motivation?: string;
}

export class OnboardingPreviewDto {
    @IsNumber()
    height: number;
    @IsNumber()
    weight: number;
    @IsNumber()
    @IsOptional()
    arm?: number;
    @IsEnum(Gender)
    gender: Gender;
    @IsString()
    goal: string;
    @IsNumber()
    targetWeight: number;
    @IsString()
    @IsOptional()
    birthDate?: string;
    @IsString()
    @IsOptional()
    diet?: string;
    @IsNumber()
    @IsOptional()
    pace?: number;
    @IsString()
    @IsOptional()
    exerciseFreq?: string;
    @IsString()
    @IsOptional()
    motivation?: string;
    @IsEnum(ActivityLevel)
    @IsOptional()
    activityLevel?: ActivityLevel;
    @IsNumber()
    @IsOptional()
    dailyWaterTarget?: number;
    @IsNumber()
    @IsOptional()
    dailyStepTarget?: number;
    @IsDateString()
    @IsOptional()
    targetDate?: string;
}
