import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";

@Entity("subscription_plans")
export class SubscriptionPlan {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "json" })
  name: Record<string, string>;

  @Column({ type: "json", nullable: true })
  description: Record<string, string>;

  @Column({ type: "json", nullable: true })
  features: Record<string, string[]>;

  @Column({ nullable: true })
  appleProductId: string;

  @Column({ nullable: true })
  googleProductId: string;

  @Column({ type: "int" })
  level: number;

  @Column({ type: "decimal", precision: 10, scale: 2, nullable: true })
  displayPrice: number;

  @Column({ default: "USD" })
  currency: string;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn({ type: "timestamp" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamp", nullable: true })
  updatedAt: Date;
}
