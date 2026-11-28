import { Column, CreateDateColumn, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { User } from "./user.entity";
import { Like } from "./like.entity";
import { Comment } from "./comment.entity";

export enum PostType {
  TEXT = "TEXT",
  WORKOUT = "WORKOUT",
  MEAL = "MEAL"
}

@Entity("posts")
export class Post {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, user => user.posts, { onDelete: "CASCADE" })
  user: User;

  @Column({ type: "enum", enum: PostType, default: PostType.TEXT })
  type: PostType;

  @Column({ type: "text", nullable: true })
  content: string;

  @Column({ type: "varchar", length: 255, nullable: true })
  mediaUrl: string;

  @Column({ type: "int", nullable: true })
  referenceId: number;

  @Column({ type: "int", default: 0 })
  likesCount: number;

  @Column({ type: "int", default: 0 })
  commentsCount: number;

  @Column({ type: "boolean", default: false })
  isHidden: boolean;

  @Column({ type: "varchar", length: 500, nullable: true })
  moderationNote: string;

  @Column({ type: "timestamp", nullable: true })
  deletedAt: Date;

  @OneToMany(() => Like, like => like.post)
  likes: Like[];

  @OneToMany(() => Comment, comment => comment.post)
  comments: Comment[];

  @CreateDateColumn({ type: "timestamp" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamp", nullable: true })
  updatedAt: Date;
}
