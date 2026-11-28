import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { User } from "./user.entity";
import { Recipe } from "./recipe.entity";

export enum MealType {
  BREAKFAST = "BREAKFAST",
  SNACK1 = "SNACK1",
  LUNCH = "LUNCH",
  SNACK2 = "SNACK2",
  DINNER = "DINNER",
  SNACK3 = "SNACK3"
}

@Entity("nutrition_logs")
export class NutritionLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column("float")
  calories: number;

  @Column("float", { default: 0 })
  protein: number;

  @Column("float", { default: 0 })
  carbs: number;

  @Column("float", { default: 0 })
  fat: number;

  @Column("float", { default: 1 })
  serving: number;

  @Column({ type: "enum", enum: MealType, default: MealType.LUNCH })
  mealType: MealType;

  @Column({ type: "json" })
  analysisResult: Record<string, any>;

  @Column({ nullable: true })
  imageUrl: string;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => User, (user) => user.nutritionLogs)
  user: User;

  @ManyToOne(() => Recipe, { nullable: true, onDelete: "SET NULL" })
  recipe: Recipe;
}