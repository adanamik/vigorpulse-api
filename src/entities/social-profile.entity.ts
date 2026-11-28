import { Column, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn } from "typeorm";
import { User } from "./user.entity";

export enum PrivacyLevel {
  PUBLIC = "PUBLIC",
  PRIVATE = "PRIVATE"
}

@Entity("social_profiles")
export class SocialProfile {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "text", nullable: true })
  bio: string;

  @Column({ type: "varchar", length: 255, nullable: true })
  avatarUrl: string;

  @Column({ type: "enum", enum: PrivacyLevel, default: PrivacyLevel.PUBLIC })
  privacy: PrivacyLevel;

  @Column({ type: "int", default: 0 })
  followersCount: number;

  @Column({ type: "int", default: 0 })
  followingCount: number;

  @OneToOne(() => User, user => user.socialProfile, { onDelete: "CASCADE" })
  @JoinColumn()
  user: User;
}
