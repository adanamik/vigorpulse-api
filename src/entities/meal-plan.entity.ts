import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, CreateDateColumn } from "typeorm";
import { User } from "./user.entity";
import { MealEntry } from "./meal-entry.entity";

@Entity("meal_plans")
export class MealPlan {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: "date" })
    startDate: Date;

    @CreateDateColumn()
    createdAt: Date;

    @ManyToOne(() => User, (u) => u.mealPlans)
    user: User;

    @OneToMany(() => MealEntry, (me) => me.mealPlan, { cascade: true })
    entries: MealEntry[];
}