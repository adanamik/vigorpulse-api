import { CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { User } from "./user.entity";

@Entity("social_blocks")
export class SocialBlock {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  blocker: User;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  blocked: User;

  @CreateDateColumn({ type: "timestamp" })
  createdAt: Date;
}
