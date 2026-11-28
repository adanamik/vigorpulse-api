import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { User } from "./user.entity";

export enum FeedbackType {
  GENERAL = "GENERAL",
  BUG = "BUG",
  ERROR = "ERROR",
  FEATURE = "FEATURE"
}

export enum FeedbackStatus {
  OPEN = "OPEN",
  REVIEWED = "REVIEWED",
  RESOLVED = "RESOLVED",
  DISMISSED = "DISMISSED"
}

@Entity("feedbacks")
export class Feedback {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "enum", enum: FeedbackType, default: FeedbackType.GENERAL })
  type: FeedbackType;

  @Column({ type: "enum", enum: FeedbackStatus, default: FeedbackStatus.OPEN })
  status: FeedbackStatus;

  @Column({ type: "text" })
  message: string;

  @Column({ nullable: true })
  screen: string;

  @Column({ nullable: true })
  endpoint: string;

  @Column({ nullable: true })
  method: string;

  @Column({ type: "int", nullable: true })
  statusCode: number;

  @Column({ type: "text", nullable: true })
  errorMessage: string;

  @Column({ type: "json", nullable: true })
  context: Record<string, any>;

  @ManyToOne(() => User, (user) => user.feedbacks, { onDelete: "SET NULL", nullable: true })
  user: User;

  @CreateDateColumn({ type: "timestamp" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamp", nullable: true })
  updatedAt: Date;
}
