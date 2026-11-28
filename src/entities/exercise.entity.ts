import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { ExerciseCategory } from "./exercise-category.entity";

@Entity("exercises")
export class Exercise {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "json" })
  name: Record<string, string>;

  @Column({ nullable: true })
  searchKey: string;

  @Column({ type: "json" })
  description: Record<string, string>;

  @Column({ type: "json", nullable: true })
  instructions: Record<string, string[]>;

  @Column({ nullable: true })
  imageUrl: string;

  @Column({ nullable: true })
  videoUrl: string;

  @Column()
  suggestedSets: number;

  @Column()
  suggestedReps: number;

  @Column({ type: "json" })
  benefit: Record<string, string>;

  @Column({ type: "varchar", default: "Intermediate" })
  difficulty: string;

  @Column({ type: "int", default: 0 })
  calories: number;

  @Column({ type: "int", default: 0 })
  duration: number;

  @Column({ type: "json", nullable: true })
  equipment: Record<string, string>;

  @Column({ type: "json", nullable: true })
  primaryMuscles: Record<string, string>;

  @Column({ type: "json", nullable: true })
  secondaryMuscles: Record<string, string>;

  @ManyToOne(() => ExerciseCategory, (category) => category.exercises, { onDelete: "SET NULL" })
  @JoinColumn({ name: "category_id" })
  category: ExerciseCategory;
}
