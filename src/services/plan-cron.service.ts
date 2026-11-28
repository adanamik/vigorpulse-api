import { Injectable } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { User } from "../entities/user.entity";
import { Story } from "../entities/story.entity";
import { UserService } from "./user.service";
import { SocialService } from "./social.service";

@Injectable()
export class PlanCronService {
    constructor(
        @InjectRepository(User) private userRepo: Repository<User>,
        @InjectRepository(Story) private storyRepo: Repository<Story>,
        private userService: UserService,
        private socialService: SocialService,
    ) {
    }

    @Cron("0 12 * * 0")
    async handleWeeklyPlanUpdate() {
        const users = await this.userRepo.find({ take: 50 });
        for (const user of users) {
            try {
                await this.userService.updateGoalAndRecalculate(user.id, user.goal);
            } catch (e) {
                console.error(`Cron: Weekly plan update failed for user ${ user.id }`, e.message);
            }
        }
    }

    @Cron("0 * * * *")
    async handleStoryArchiving() {
        await this.socialService.archiveExpiredStories();
    }
}