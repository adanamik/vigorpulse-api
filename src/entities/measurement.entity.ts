import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { User } from "./user.entity";

@Entity("measurements")
export class Measurement {
  @PrimaryGeneratedColumn()
  id: number;

  @Column("float")
  weight: number;

  @Column("float")
  height: number;

  @Column("float", { nullable: true })
  bmi: number;

  @Column("float", { nullable: true })
  fatPercentage: number;

  @Column("float", { nullable: true })
  muscleMass: number;

  @Column("float", { nullable: true })
  arm: number;

  @Column("float", { nullable: true })
  chest: number;

  @Column("float", { nullable: true })
  waist: number;

  @Column("float", { nullable: true })
  hips: number;

  @Column("float", { nullable: true })
  thigh: number;

  @Column("float", { nullable: true })
  bicep: number;

  @Column("float", { nullable: true, default: 0 })
  benchPressPR: number;

  @Column("float", { nullable: true, default: 0 })
  squatPR: number;

  @Column("float", { nullable: true, default: 0 })
  deadliftPR: number;

  @Column("float", { nullable: true, default: 0 })
  pullupsPR: number;

  @Column('float', { nullable: true })
  visceralFat: number;

  @Column('float', { nullable: true })
  bodyWater: number;

  @Column('float', { nullable: true })
  boneMass: number;

  @Column('float', { nullable: true })
  bmr: number;

  @Column('float', { nullable: true })
  proteinPercentage: number;

  @Column('float', { nullable: true })
  bodyAge: number;

  @CreateDateColumn()
  date: Date;

  @ManyToOne(() => User, (user) => user.measurements)
  user: User;
}