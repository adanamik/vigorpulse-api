import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { StoryHighlight } from "./story-highlight.entity";
import { Story } from "./story.entity";

@Entity("story_highlight_items")
export class StoryHighlightItem {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => StoryHighlight, highlight => highlight.items, { onDelete: "CASCADE" })
  highlight: StoryHighlight;

  @ManyToOne(() => Story, { onDelete: "CASCADE" })
  story: Story;

  @Column({ type: "int", default: 0 })
  orderIndex: number;

  @CreateDateColumn({ type: "timestamp" })
  addedAt: Date;
}
