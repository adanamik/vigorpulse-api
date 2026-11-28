import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Between, Repository } from "typeorm";
import { UpsertStepGoalDto, CreateWalkSessionDto } from "../dtos/step.dto";
import { StepGoal, StepGoalPeriod } from "../entities/step-goal.entity";
import { WalkSession } from "../entities/walk-session.entity";
import { User } from "../entities/user.entity";

export interface StepSummary {
  goals: {
    daily: number;
    weekly: number;
    monthly: number;
  };
  totals: {
    weekly: number;
    monthly: number;
  };
  walks: WalkSession[];
}

@Injectable()
export class StepService {
  constructor(
    @InjectRepository(StepGoal) private readonly stepGoalRepo: Repository<StepGoal>,
    @InjectRepository(WalkSession) private readonly walkSessionRepo: Repository<WalkSession>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
  ) {}

  async getSummary(userId: number): Promise<StepSummary> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    const dailyTarget = user?.dailyStepTarget || 10000;
    const goals = await this.stepGoalRepo.find({ where: { user: { id: userId } } });
    const range = this.getCurrentRanges();
    const walks = await this.walkSessionRepo.find({
      where: { user: { id: userId } },
      order: { startedAt: "DESC" },
      take: 20,
    });
    const weeklyWalks = await this.walkSessionRepo.find({
      where: { user: { id: userId }, startedAt: Between(range.weekStart, range.now) },
    });
    const monthlyWalks = await this.walkSessionRepo.find({
      where: { user: { id: userId }, startedAt: Between(range.monthStart, range.now) },
    });

    return {
      goals: {
        daily: dailyTarget,
        weekly: this.findGoal(goals, StepGoalPeriod.WEEKLY, dailyTarget * 7),
        monthly: this.findGoal(goals, StepGoalPeriod.MONTHLY, dailyTarget * 30),
      },
      totals: {
        weekly: this.sumSteps(weeklyWalks),
        monthly: this.sumSteps(monthlyWalks),
      },
      walks,
    };
  }

  async upsertGoal(userId: number, dto: UpsertStepGoalDto): Promise<StepGoal> {
    const existing = await this.stepGoalRepo.findOne({
      where: { user: { id: userId }, period: dto.period },
    });

    if (existing) {
      existing.targetSteps = dto.targetSteps;
      return this.stepGoalRepo.save(existing);
    }

    return this.stepGoalRepo.save(this.stepGoalRepo.create({
      period: dto.period,
      targetSteps: dto.targetSteps,
      user: { id: userId },
    }));
  }

  async createWalk(userId: number, dto: CreateWalkSessionDto): Promise<WalkSession> {
    const walk = this.walkSessionRepo.create({
      steps: Math.round(dto.steps),
      distanceMeters: dto.distanceMeters,
      caloriesBurned: dto.caloriesBurned,
      durationSeconds: Math.round(dto.durationSeconds),
      route: dto.route,
      startedAt: new Date(dto.startedAt),
      endedAt: new Date(dto.endedAt),
      user: { id: userId },
    });

    return this.walkSessionRepo.save(walk);
  }

  private findGoal(goals: StepGoal[], period: StepGoalPeriod, fallback: number): number {
    return goals.find(goal => goal.period === period)?.targetSteps || fallback;
  }

  private sumSteps(walks: WalkSession[]): number {
    return walks.reduce((total, walk) => total + walk.steps, 0);
  }

  private getCurrentRanges() {
    const now = new Date();
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1);
    const weekStart = new Date(now);
    weekStart.setDate(diff);
    weekStart.setHours(0, 0, 0, 0);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    return { now, weekStart, monthStart };
  }
}
