import { Body, Controller, Get, Param, ParseIntPipe, Post, Req, UseGuards } from "@nestjs/common";
import { WorkoutService } from "../services/workout.service";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RequestWithUser } from "../auth/interfaces/request-with-user.interface";

@Controller("workouts")
@UseGuards(JwtAuthGuard)
export class WorkoutController {
  constructor(private readonly workoutService: WorkoutService) {
  }

  @Post("start")
  async start(@Req() req: RequestWithUser, @Body() body: { name: string; sets: number; reps: number }) {
    return this.workoutService.start(req.user.userId, body.name, body.sets, body.reps);
  }

  @Post("end/:id")
  async end(
    @Req() req: RequestWithUser,
    @Param("id", ParseIntPipe) id: number,
    @Body() body: { heartRate: number; completedSets: { setIndex: number; reps: number; weight: number }[]; duration: number; calories: number }
  ) {
    return this.workoutService.end(id, req.user.userId, body);
  }

  @Get("history")
  async history(@Req() req: RequestWithUser) {
    return this.workoutService.getHistory(req.user.userId);
  }
}
