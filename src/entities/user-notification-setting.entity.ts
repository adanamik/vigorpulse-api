import { Column, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn } from "typeorm";
import { User } from "./user.entity";

@Entity("user_notification_settings")
export class UserNotificationSetting {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ default: true })
    allEnabled: boolean;

    @Column({ default: true })
    mealReminders: boolean;

    @Column({ default: true })
    waterReminders: boolean;

    @Column({ default: true })
    workoutReminders: boolean;

    @Column({ default: true })
    healthTips: boolean;

    @Column({ nullable: true })
    fcmToken: string;

    @OneToOne(() => User, (user) => user.notificationSetting, { onDelete: "CASCADE" })
    @JoinColumn()
    user: User;
}