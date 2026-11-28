import { Column, CreateDateColumn, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { User } from "./user.entity";

@Entity("user_devices")
export class UserDevice {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  deviceId: string;

  @Column()
  brand: string;

  @Column()
  model: string;

  @Column()
  os: string;

  @Column({ nullable: true })
  osVersion: string;

  @Column({ nullable: true })
  fcmToken: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  lastUsedAt: Date;

  @OneToOne(() => User, (user) => user.device, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;
}