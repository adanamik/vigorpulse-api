import { Column, CreateDateColumn, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { User } from "./user.entity";
import { Post } from "./post.entity";

@Entity("comments")
export class Comment {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, user => user.comments, { onDelete: "CASCADE" })
  user: User;

  @ManyToOne(() => Post, post => post.comments, { onDelete: "CASCADE" })
  post: Post;

  @ManyToOne(() => Comment, comment => comment.replies, { onDelete: "CASCADE", nullable: true })
  parent: Comment;

  @OneToMany(() => Comment, comment => comment.parent)
  replies: Comment[];

  @Column({ type: "text" })
  text: string;

  @Column({ type: "int", default: 0 })
  repliesCount: number;

  @Column({ type: "timestamp", nullable: true })
  deletedAt: Date;

  @CreateDateColumn({ type: "timestamp" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamp", nullable: true })
  updatedAt: Date;
}
