import { Controller, Get, Req, UnauthorizedException, UseGuards } from "@nestjs/common";
import { AiService } from "../services/ai.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RequestWithUser } from "../auth/interfaces/request-with-user.interface";
import { InjectRepository } from "@nestjs/typeorm";
import { User } from "../entities/user.entity";
import { Repository } from "typeorm";
import { UserService } from "../services/user.service";
import { CACHE_MANAGER } from "@nestjs/cache-manager";
import { Cache } from "cache-manager";
import { Inject } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";

@Controller("ai")
@UseGuards(JwtAuthGuard)
export class AiController {
    constructor(
        private readonly aiService: AiService,
        private readonly userService: UserService,
        @InjectRepository(User) private userRepo: Repository<User>,
        @Inject(CACHE_MANAGER) private cacheManager: Cache,
    ) {
    }

    @Get("suggestion")
    @Throttle({ default: { limit: 60, ttl: 60 * 1000, blockDuration: 60 * 1000 } })
    async getSmartSuggestion(@Req() req: RequestWithUser) {
        const user = await this.userRepo.findOne({
            where: { id: req.user.userId },
            relations: ["measurements"],
        });

        if (!user) throw new UnauthorizedException();

        const planSuggestion = await this.userService.getNextMealFromPlan(user.id, user.language);
        if (planSuggestion) return planSuggestion;

        const lastM = user.measurements?.[0];
        const hour = new Date().getHours();

        const cacheKey = `smart_suggestion_${user.id}_${hour}_${user.goal}_${lastM?.bmi || 22.5}`;
        let suggestion = await this.cacheManager.get(cacheKey);
        if (!suggestion) {
          try {
            const raw = await this.aiService.getSmartSuggestion({
                hour,
                goal: user.goal,
                bmi: lastM?.bmi || 22.5,
                name: user.fullName,
            }, user.language);
            suggestion = raw?.[user.language] || raw?.["en"] || raw;
          } catch (e) {
            suggestion = {
              title: user.language === "az" ? "Sağlam Qidalanma" : "Healthy Nutrition",
              description: user.language === "az" ? "Günlük su və zülal ehtiyacınızı qarşılamağı unutmayın." : "Remember to meet your daily water and protein intake.",
              type: "meal",
            };
          }
          await this.cacheManager.set(cacheKey, suggestion, 1800000);
        }

        return suggestion;
    }
}
