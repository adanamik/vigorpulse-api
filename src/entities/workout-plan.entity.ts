import { Column, Entity, ManyToOne, PrimaryGeneratedColumn, CreateDateColumn } from "typeorm";
import { User } from "./user.entity";

@Entity("workout_plans")
export class WorkoutPlan {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: "json" })
    plan: Record<string, any>;

    @CreateDateColumn()
    createdAt: Date;

    @ManyToOne(() => User, (user) => user.workoutPlans, { onDelete: "CASCADE" })
    user: User;
}