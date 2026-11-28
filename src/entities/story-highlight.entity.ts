import { Column, CreateDateColumn, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { User } from "./user.entity";
import { StoryHighlightItem } from "./story-highlight-item.entity";

@Entity("story_highlights")
export class StoryHighlight {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, user => user.storyHighlights, { onDelete: "CASCADE" })
  user: User;

  @Column({ type: "varchar", length: 100 })
  title: string;

  @Column({ type: "varchar", length: 255, nullable: true })
  coverImageUrl: string;

  @OneToMany(() => StoryHighlightItem, item => item.highlight)
  items: StoryHighlightItem[];

  @CreateDateColumn({ type: "timestamp" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamp", nullable: true })
  updatedAt: Date;
}
