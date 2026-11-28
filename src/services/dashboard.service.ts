import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Between, Repository } from "typeorm";
import { NutritionLog } from "../entities/nutrition-log.entity";
import { WaterLog } from "../entities/water-log.entity";
import { Workout } from "../entities/workout.entity";
import { User } from "../entities/user.entity";

export interface DashboardTodaySummary {
  nutrition: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  water: {
    amountMl: number;
    logs: WaterLog[];
  };
  workout: {
    caloriesBurned: number;
    durationSeconds: number;
    completedCount: number;
  };
  targets: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    waterMl: number;
    steps: number;
  };
}

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(NutritionLog) private readonly nutritionRepo: Repository<NutritionLog>,
    @InjectRepository(WaterLog) private readonly waterRepo: Repository<WaterLog>,
    @InjectRepository(Workout) private readonly workoutRepo: Repository<Workout>,
    @InjectRepository(User) private readonly userRepo: Repository<User>
  ) {}

  async getTodaySummary(userId: number, date: string): Promise<DashboardTodaySummary> {
    const user = await this.userRepo.findOneOrFail({ where: { id: userId } });
    const { start, end } = this.getDateRange(date);

    const [nutritionLogs, waterLog, workouts] = await Promise.all([
      this.nutritionRepo.find({
        where: {
          user: { id: userId },
          createdAt: Between(start, end),
        },
      }),
      this.waterRepo.findOne({
        where: {
          user: { id: userId },
          date,
        },
      }),
      this.workoutRepo.find({
        where: {
          user: { id: userId },
          endTime: Between(start, end),
        },
      }),
    ]);

    const nutrition = nutritionLogs.reduce((total, log) => ({
      calories: total.calories + (Number(log.calories) || 0),
      protein: total.protein + (Number(log.protein) || 0),
      carbs: total.carbs + (Number(log.carbs) || 0),
      fat: total.fat + (Number(log.fat) || 0),
    }), { calories: 0, protein: 0, carbs: 0, fat: 0 });

    const workout = workouts.reduce((total, item) => ({
      caloriesBurned: total.caloriesBurned + (Number(item.caloriesBurned) || 0),
      durationSeconds: total.durationSeconds + (Number(item.durationSeconds) || 0),
      completedCount: total.completedCount + 1,
    }), { caloriesBurned: 0, durationSeconds: 0, completedCount: 0 });

    return {
      nutrition,
      water: {
        amountMl: waterLog?.amountMl || 0,
        logs: waterLog ? [waterLog] : [],
      },
      workout,
      targets: {
        calories: user.dailyCalorieTarget || 2000,
        protein: user.dailyProteinTarget || 150,
        carbs: user.dailyCarbsTarget || 250,
        fat: user.dailyFatTarget || 70,
        waterMl: user.dailyWaterTarget || 3000,
        steps: user.dailyStepTarget || 8000,
      },
    };
  }

  private getDateRange(date: string): { start: Date; end: Date } {
    const start = new Date(`${date}T00:00:00.000`);
    const end = new Date(`${date}T23:59:59.999`);
    return { start, end };
  }
}
