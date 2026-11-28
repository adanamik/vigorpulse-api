import { Body, Controller, Get, Param, ParseIntPipe, Put, Query, UseGuards } from "@nestjs/common";
import { Roles } from "../auth/roles.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard } from "../auth/roles.guard";
import { FitPlanLogRangeDto, UpdateFitPlanDailyLogDto } from "../dtos/fit-plan.dto";
import { FitPlanService } from "../services/fit-plan.service";

@Controller("admin/fit-plan")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("admin")
export class FitPlanController {
  constructor(private readonly fitPlanService: FitPlanService) {}

  @Get("users/:userId")
  list(@Param("userId", ParseIntPipe) userId: number, @Query() query: FitPlanLogRangeDto) {
    return this.fitPlanService.list(userId, query.from, query.to);
  }

  @Put("users/:userId")
  save(@Param("userId", ParseIntPipe) userId: number, @Body() dto: UpdateFitPlanDailyLogDto) {
    const { date, ...values } = dto;
    return this.fitPlanService.upsert(userId, date, values);
  }
}
