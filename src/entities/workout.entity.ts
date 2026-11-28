import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { User } from "./user.entity";

@Entity("workouts")
export class Workout {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  exerciseName: string;

  @Column()
  suggestedSets: number;

  @Column()
  suggestedReps: number;

  @Column({ type: "json", nullable: true })
  completedSets: { setIndex: number; reps: number; weight: number }[];

  @Column({ nullable: true })
  heartRateAvg: number;

  @Column({ nullable: true })
  caloriesBurned: number;

  @Column({ nullable: true })
  durationSeconds: number;

  @CreateDateColumn()
  startTime: Date;

  @Column({ nullable: true })
  endTime: Date;

  @ManyToOne(() => User, (user) => user.workouts)
  user: User;

  @CreateDateColumn({ type: "timestamp" })
  createdAt: Date;
}