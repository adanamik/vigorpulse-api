import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { WaterLog } from "../entities/water-log.entity";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RequestWithUser } from "../auth/interfaces/request-with-user.interface";

@Controller("water")
@UseGuards(JwtAuthGuard)
export class WaterController {
    constructor(
        @InjectRepository(WaterLog) private waterRepo: Repository<WaterLog>,
    ) {
    }

    @Get()
    async getHistory(@Req() req: RequestWithUser): Promise<WaterLog[]> {
        return this.waterRepo.find({
            where: { user: { id: req.user.userId } },
            order: { date: "DESC" },
            take: 30,
        });
    }

    @Post()
    async addWater(@Req() req: RequestWithUser, @Body() body: { amount: number }): Promise<WaterLog> {
        const now = new Date();
        const localDate = new Date(now.getTime() - (now.getTimezoneOffset() * 60000)).toISOString().split('T')[0];

        let log = await this.waterRepo.findOne({
            where: {
                user: { id: req.user.userId },
                date: localDate,
            },
        });

        if (log) {
            log.amountMl += body.amount;
        } else {
            log = this.waterRepo.create({
                amountMl: body.amount,
                date: localDate,
                user: { id: req.user.userId },
            });
        }

        return this.waterRepo.save(log);
    }
}