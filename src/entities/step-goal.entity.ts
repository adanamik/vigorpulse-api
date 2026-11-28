import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn, Unique, UpdateDateColumn } from "typeorm";
import { User } from "./user.entity";

export enum StepGoalPeriod {
  WEEKLY = "WEEKLY",
  MONTHLY = "MONTHLY",
}

@Entity("step_goals")
@Unique(["user", "period"])
export class StepGoal {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "enum", enum: StepGoalPeriod })
  period: StepGoalPeriod;

  @Column()
  targetSteps: number;

  @ManyToOne(() => User)
  user: User;

  @CreateDateColumn({ type: "timestamp" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamp" })
  updatedAt: Date;
}
