import { IsNumber, IsOptional, IsString } from "class-validator";

export class CreateExerciseDto {
    @IsString()
    name: string;

    @IsString()
    description: string;

    @IsString()
    category: string;

    @IsString()
    @IsOptional()
    imageUrl?: string;

    @IsString()
    @IsOptional()
    videoUrl?: string;

    @IsNumber()
    suggestedSets: number;

    @IsNumber()
    suggestedReps: number;

    @IsString()
    benefit: string;
}