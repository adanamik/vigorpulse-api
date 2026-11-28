import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { MealPlan } from "./meal-plan.entity";
import { Recipe } from "./recipe.entity";

@Entity("meal_entries")
export class MealEntry {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    dayNumber: number;

    @Column({ type: "enum", enum: ["BREAKFAST", "SNACK1", "LUNCH", "SNACK2", "DINNER", "SNACK3"] })
    type: string;

    @Column()
    time: string;

    @ManyToOne(() => MealPlan, (mp) => mp.entries, { onDelete: "CASCADE" })
    mealPlan: MealPlan;

    @ManyToOne(() => Recipe)
    recipe: Recipe;
}