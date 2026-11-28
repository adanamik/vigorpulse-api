import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Workout } from "../entities/workout.entity";
import { Measurement } from "../entities/measurement.entity";

@Injectable()
export class WorkoutService {
  constructor(
    @InjectRepository(Workout) private workoutRepo: Repository<Workout>,
    @InjectRepository(Measurement) private measurementRepo: Repository<Measurement>,
  ) {}

  async start(userId: number, exerciseName: string, sets: number, reps: number): Promise<Workout> {
    const workout = this.workoutRepo.create({
      user: { id: userId },
      exerciseName,
      suggestedSets: sets,
      suggestedReps: reps,
      startTime: new Date()
    });
    return this.workoutRepo.save(workout);
  }

  async end(id: number, userId: number, data: { heartRate: number; completedSets: { setIndex: number; reps: number; weight: number }[]; duration: number; calories: number }): Promise<Workout> {
    const workout = await this.workoutRepo.findOne({ where: { id, user: { id: userId } }, relations: ["user"] });
    if (!workout) {
      throw new NotFoundException("WORKOUT.NOT_FOUND");
    }

    workout.endTime = new Date();
    workout.heartRateAvg = data.heartRate;
    workout.completedSets = data.completedSets;
    workout.durationSeconds = data.duration;
    workout.caloriesBurned = data.calories;

    const maxWeight = Math.max(...data.completedSets.map(s => Number(s.weight) || 0));

    if (maxWeight > 0) {
      const latestMeasurement = await this.measurementRepo.findOne({
        where: { user: { id: workout.user.id } },
        order: { date: "DESC" }
      });

      if (latestMeasurement) {
        const name = workout.exerciseName.toLowerCase();
        if (name.includes("bench press") && maxWeight > (latestMeasurement.benchPressPR || 0)) {
          latestMeasurement.benchPressPR = maxWeight;
        } else if (name.includes("squat") && maxWeight > (latestMeasurement.squatPR || 0)) {
          latestMeasurement.squatPR = maxWeight;
        } else if (name.includes("deadlift") && maxWeight > (latestMeasurement.deadliftPR || 0)) {
          latestMeasurement.deadliftPR = maxWeight;
        } else if ((name.includes("pull-up") || name.includes("pullup")) && maxWeight > (latestMeasurement.pullupsPR || 0)) {
          latestMeasurement.pullupsPR = maxWeight;
        }
        await this.measurementRepo.save(latestMeasurement);
      }
    }

    return this.workoutRepo.save(workout);
  }

  async getHistory(userId: number): Promise<Workout[]> {
    return this.workoutRepo.find({
      where: { user: { id: userId } },
      order: { startTime: "DESC" }
    });
  }
}
