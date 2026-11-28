import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { User } from "./user.entity";

export interface WalkRoutePoint {
  latitude: number;
  longitude: number;
  timestamp: number;
}

@Entity("walk_sessions")
export class WalkSession {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  steps: number;

  @Column({ type: "float" })
  distanceMeters: number;

  @Column({ type: "float" })
  caloriesBurned: number;

  @Column()
  durationSeconds: number;

  @Column({ type: "json" })
  route: WalkRoutePoint[];

  @Column({ type: "timestamp" })
  startedAt: Date;

  @Column({ type: "timestamp" })
  endedAt: Date;

  @ManyToOne(() => User)
  user: User;

  @CreateDateColumn({ type: "timestamp" })
  createdAt: Date;
}
