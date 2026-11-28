export interface NutritionAnalysisRequest {
    image: string;
    extraInfo?: string;
}

export interface HealthAdviceRequest {
    height: number;
    weight: number;
    age: number;
    gender: string;
    goal: "loss" | "gain" | "maintain";
}

export interface AIResponse {
    success: boolean;
    data: string;
}