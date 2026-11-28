import { Body, Controller, Get, NotFoundException, Param, ParseIntPipe, Post, Req, UseGuards } from "@nestjs/common";
import { MeasurementService } from "../services/measurement.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RequestWithUser } from "../auth/interfaces/request-with-user.interface";
import { SubscriptionGuard } from "../auth/subscription.guard";
import { RequiredSubscriptionLevel } from "../auth/subscription-level.decorator";
import { Measurement } from "../entities/measurement.entity";

@Controller("measurements")
@UseGuards(JwtAuthGuard)
export class MeasurementController {
    constructor(private readonly measurementService: MeasurementService) {
    }

    @Post()
    @RequiredSubscriptionLevel(3)
    @UseGuards(JwtAuthGuard, SubscriptionGuard)
    async create(@Req() req: RequestWithUser, @Body() body: Partial<Measurement>) {
        return this.measurementService.create(req.user.userId, body);
    }

    @Get()
    @RequiredSubscriptionLevel(3)
    @UseGuards(JwtAuthGuard, SubscriptionGuard)
    async history(@Req() req: RequestWithUser) {
        return this.measurementService.getHistory(req.user.userId);
    }

    @Get(":id")
    @RequiredSubscriptionLevel(3)
    @UseGuards(JwtAuthGuard, SubscriptionGuard)
    async getOne(@Req() req: RequestWithUser, @Param("id", ParseIntPipe) id: number) {
        const data = await this.measurementService.getOne(req.user.userId, id);
        if (!data) throw new NotFoundException();
        return data;
    }
}
