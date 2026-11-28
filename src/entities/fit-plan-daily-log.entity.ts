import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique, UpdateDateColumn } from "typeorm";
import { User } from "./user.entity";

export type FitPlanExtraFood = {
  id: string;
  name: string;
  calories?: number;
  protein?: number;
};

export type FitPlanWorkoutSet = {
  exerciseId: string;
  setNumber: number;
  weightKg?: number;
  reps?: number;
  completed: boolean;
};

@Entity("fit_plan_daily_logs")
@Unique(["userId", "date"])
export class FitPlanDailyLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @Column({ type: "date" })
  date: string;

  @Column({ type: "json", nullable: true })
  completedMealIds: string[] | null;

  @Column({ type: "json", nullable: true })
  extraFoods: FitPlanExtraFood[] | null;

  @Column({ type: "json", nullable: true })
  workoutSets: FitPlanWorkoutSet[] | null;

  @Column({ type: "int", default: 0 })
  waterMl: number;

  @Column({ default: false })
  iso100Taken: boolean;

  @Column({ default: false })
  creatineTaken: boolean;

  @Column({ type: "decimal", precision: 5, scale: 2, nullable: true })
  weightKg: number | null;

  @Column({ type: "decimal", precision: 5, scale: 2, nullable: true })
  waistCm: number | null;

  @Column({ type: "text", nullable: true })
  notes: string | null;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "userId" })
  user: User;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
