import { CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { User } from "./user.entity";
import { Story } from "./story.entity";

@Entity("story_views")
export class StoryView {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, user => user.storyViews, { onDelete: "CASCADE" })
  user: User;

  @ManyToOne(() => Story, story => story.views, { onDelete: "CASCADE" })
  story: Story;

  @CreateDateColumn({ type: "timestamp" })
  viewedAt: Date;
}
