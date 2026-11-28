import { Column, CreateDateColumn, Entity, OneToOne, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { User } from "./user.entity";
import { SubscriptionPlan } from "./subscription-plan.entity";

export enum SubscriptionStatus {
  TRIAL = "TRIAL",
  ACTIVE = "ACTIVE",
  CANCELED = "CANCELED",
  EXPIRED = "EXPIRED"
}

@Entity("user_subscriptions")
export class UserSubscription {
  @PrimaryGeneratedColumn()
  id: number;

  @OneToOne(() => User, (user) => user.subscription, { onDelete: "CASCADE" })
  @JoinColumn()
  user: User;

  @ManyToOne(() => SubscriptionPlan, (plan) => plan.id)
  plan: SubscriptionPlan;

  @Column({ type: "enum", enum: SubscriptionStatus, default: SubscriptionStatus.TRIAL })
  status: SubscriptionStatus;

  @Column({ type: "timestamp" })
  startDate: Date;

  @Column({ type: "timestamp", nullable: true })
  endDate: Date;

  @Column({ nullable: true })
  transactionId: string;

  @Column({ nullable: true })
  originalTransactionId: string;

  @Column({ default: false })
  isAutoRenewing: boolean;

  @Column({ nullable: true })
  platform: string;

  @CreateDateColumn({ type: "timestamp" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamp", nullable: true })
  updatedAt: Date;
}
