import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { User } from "./user.entity";

export enum FollowStatus {
  PENDING = "PENDING",
  ACCEPTED = "ACCEPTED"
}

@Entity("follows")
export class Follow {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, user => user.followers, { onDelete: "CASCADE" })
  follower: User;

  @ManyToOne(() => User, user => user.following, { onDelete: "CASCADE" })
  following: User;

  @Column({ type: "enum", enum: FollowStatus, default: FollowStatus.ACCEPTED })
  status: FollowStatus;

  @CreateDateColumn({ type: "timestamp" })
  createdAt: Date;
}
