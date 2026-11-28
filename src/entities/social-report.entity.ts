import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { User } from "./user.entity";
import { Post } from "./post.entity";
import { Comment } from "./comment.entity";

export enum SocialReportTargetType {
  POST = "POST",
  COMMENT = "COMMENT",
  USER = "USER"
}

@Entity("social_reports")
export class SocialReport {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  reporter: User;

  @ManyToOne(() => User, { onDelete: "CASCADE", nullable: true })
  reportedUser: User;

  @ManyToOne(() => Post, { onDelete: "CASCADE", nullable: true })
  post: Post;

  @ManyToOne(() => Comment, { onDelete: "CASCADE", nullable: true })
  comment: Comment;

  @Column({ type: "enum", enum: SocialReportTargetType })
  targetType: SocialReportTargetType;

  @Column({ type: "varchar", length: 500, nullable: true })
  reason: string;

  @Column({ type: "boolean", default: false })
  isReviewed: boolean;

  @CreateDateColumn({ type: "timestamp" })
  createdAt: Date;
}
