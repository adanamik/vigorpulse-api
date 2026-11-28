import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { SubscriptionGuard } from "../auth/subscription.guard";
import { RequiredSubscriptionLevel } from "../auth/subscription-level.decorator";
import { RequestWithUser } from "../auth/interfaces/request-with-user.interface";
import { CreateWalkSessionDto, UpsertStepGoalDto } from "../dtos/step.dto";
import { StepService, StepSummary } from "../services/step.service";
import { StepGoal } from "../entities/step-goal.entity";
import { WalkSession } from "../entities/walk-session.entity";

@Controller("steps")
@UseGuards(JwtAuthGuard)
export class StepController {
  constructor(private readonly stepService: StepService) {}

  @Get("summary")
  async getSummary(@Req() req: RequestWithUser): Promise<StepSummary> {
    return this.stepService.getSummary(req.user.userId);
  }

  @Post("goals")
  async upsertGoal(@Req() req: RequestWithUser, @Body() dto: UpsertStepGoalDto): Promise<StepGoal> {
    return this.stepService.upsertGoal(req.user.userId, dto);
  }

  @Post("walks")
  @RequiredSubscriptionLevel(1)
  @UseGuards(JwtAuthGuard, SubscriptionGuard)
  async createWalk(@Req() req: RequestWithUser, @Body() dto: CreateWalkSessionDto): Promise<WalkSession> {
    return this.stepService.createWalk(req.user.userId, dto);
  }
}
