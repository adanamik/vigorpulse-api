import { CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { User } from "./user.entity";
import { Post } from "./post.entity";
import { Story } from "./story.entity";

@Entity("likes")
export class Like {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, user => user.likes, { onDelete: "CASCADE" })
  user: User;

  @ManyToOne(() => Post, post => post.likes, { onDelete: "CASCADE", nullable: true })
  post: Post;

  @ManyToOne(() => Story, story => story.likes, { onDelete: "CASCADE", nullable: true })
  story: Story;

  @CreateDateColumn({ type: "timestamp" })
  createdAt: Date;
}
