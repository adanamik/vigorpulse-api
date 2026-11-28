import { Column, CreateDateColumn, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { User } from "./user.entity";
import { Like } from "./like.entity";
import { StoryView } from "./story-view.entity";

@Entity("stories")
export class Story {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, user => user.stories, { onDelete: "CASCADE" })
  user: User;

  @Column({ type: "varchar", length: 255 })
  mediaUrl: string;

  @Column({ type: "text", nullable: true })
  caption: string;

  @Column({ type: "boolean", default: false })
  isArchived: boolean;

  @Column({ type: "timestamp", nullable: true })
  deletedAt: Date;

  @Column({ type: "timestamp" })
  expiresAt: Date;

  @OneToMany(() => Like, like => like.story)
  likes: Like[];

  @OneToMany(() => StoryView, view => view.story)
  views: StoryView[];

  @CreateDateColumn({ type: "timestamp" })
  createdAt: Date;
}
