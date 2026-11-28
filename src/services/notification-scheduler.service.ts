import { Injectable } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { InjectRepository } from "@nestjs/typeorm";
import { MoreThanOrEqual, Repository } from "typeorm";
import { User } from "../entities/user.entity";
import { MealEntry } from "../entities/meal-entry.entity";
import { NotificationService } from "./notification.service";

@Injectable()
export class NotificationSchedulerService {
    constructor(
        @InjectRepository(User) private userRepo: Repository<User>,
        @InjectRepository(MealEntry) private mealEntryRepo: Repository<MealEntry>,
        private notifyService: NotificationService,
    ) {
    }

    @Cron("*/30 * * * *")
    async handleWaterReminders() {
        const users = await this.userRepo.find({
            where: { notificationSetting: { waterReminders: true, allEnabled: true } },
            relations: ["notificationSetting"],
        });

        for (const user of users) {
            if (user.notificationSetting.fcmToken) {
                try {
                    await this.notifyService.sendLocalizedNotification(
                        user.id, user.notificationSetting.fcmToken, user.language,
                        "NOTIFY.WATER_TITLE", "NOTIFY.WATER_BODY",
                    );
                } catch (e) {
                    console.error(`Water reminder failed for user ${user.id}:`, e.message);
                }
            }
        }
    }

    @Cron("0 9 * * 0")
    async handleSundayScaleReminder() {
        const users = await this.userRepo.find({
            where: { notificationSetting: { allEnabled: true } },
            relations: ["notificationSetting"],
        });

        for (const user of users) {
            if (user.notificationSetting.fcmToken) {
                try {
                    await this.notifyService.sendLocalizedNotification(
                        user.id, user.notificationSetting.fcmToken, user.language,
                        "NOTIFY.SCALE_TITLE", "NOTIFY.SCALE_BODY",
                    );
                } catch (e) {
                    console.error(`Scale reminder failed for user ${user.id}:`, e.message);
                }
            }
        }
    }

    @Cron("0 7 */2 * *")
    async handleWorkoutReminders() {
        const users = await this.userRepo.find({
            where: { notificationSetting: { workoutReminders: true, allEnabled: true } },
            relations: ["notificationSetting"],
        });

        for (const user of users) {
            if (user.notificationSetting.fcmToken) {
                try {
                    await this.notifyService.sendLocalizedNotification(
                        user.id, user.notificationSetting.fcmToken, user.language,
                        "NOTIFY.WORKOUT_TITLE", "NOTIFY.WORKOUT_BODY",
                    );
                } catch (e) {
                    console.error(`Workout reminder failed for user ${user.id}:`, e.message);
                }
            }
        }
    }

    @Cron("*/15 * * * *")
    async handleMealReminders() {
        const now = new Date();
        const reminderTime = new Date(now.getTime() + 30 * 60000);
        const timeString = `${ reminderTime.getHours().toString().padStart(2, "0") }:${ reminderTime.getMinutes().toString().padStart(2, "0") }`;

        const users = await this.userRepo.find({
            where: { notificationSetting: { mealReminders: true, allEnabled: true } },
            relations: ["notificationSetting", "mealPlans"],
        });

        for (const user of users) {
            const activePlan = user.mealPlans[0];
            if (!activePlan || !user.notificationSetting.fcmToken) continue;

            const diffTime = Math.abs(now.getTime() - activePlan.createdAt.getTime());
            const dayNumber = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;

            if (dayNumber > 7) continue;

            const entry = await this.mealEntryRepo.findOne({
                where: { mealPlan: { id: activePlan.id }, dayNumber, time: MoreThanOrEqual(timeString) },
                relations: ["recipe"],
            });

            if (entry && entry.time === timeString) {
                const recipeTitle = entry.recipe.title[user.language] || entry.recipe.title["en"];
                const body = `${ entry.time } - ${ recipeTitle }`;

                try {
                    await this.notifyService.sendLocalizedNotification(
                        user.id, user.notificationSetting.fcmToken, user.language,
                        "NOTIFY.MEAL_REMINDER", "", body,
                    );
                } catch (e) {
                    console.error(`Meal reminder failed for user ${user.id}:`, e.message);
                }
            }
        }
    }
}