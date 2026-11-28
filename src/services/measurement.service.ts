import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Measurement } from "../entities/measurement.entity";

@Injectable()
export class MeasurementService {
  constructor(@InjectRepository(Measurement) private repo: Repository<Measurement>) {
  }

  async create(userId: number, data: Partial<Measurement>): Promise<Measurement> {
    const measurement = this.repo.create({
      weight: parseFloat(Number(data.weight).toFixed(2)),
      height: parseFloat(Number(data.height).toFixed(2)) || 170.00,
      bmi: parseFloat(Number(data.bmi).toFixed(2)),
      fatPercentage: parseFloat(Number(data.fatPercentage).toFixed(2)),
      muscleMass: parseFloat(Number(data.muscleMass).toFixed(2)),
      visceralFat: parseFloat(Number(data.visceralFat).toFixed(2)),
      bodyWater: parseFloat(Number(data.bodyWater).toFixed(2)),
      boneMass: parseFloat(Number(data.boneMass).toFixed(2)),
      bmr: parseFloat(Number(data.bmr).toFixed(2)),
      proteinPercentage: parseFloat(Number(data.proteinPercentage).toFixed(2)),
      bodyAge: parseFloat(Number(data.bodyAge).toFixed(2)),
      arm: parseFloat(Number(data.arm).toFixed(2)),
      user: { id: userId },
      date: new Date()
    });
    return this.repo.save(measurement);
  }

  async getHistory(userId: number): Promise<any[]> {
    const history = await this.repo.find({
      where: { user: { id: userId } },
      order: { date: "DESC" }
    });

    return history.map((curr, index) => {
      const prev = history[index + 1];
      return {
        ...curr,
        weightDelta: prev ? parseFloat((curr.weight - prev.weight).toFixed(2)) : 0.00,
        fatDelta: prev ? parseFloat((curr.fatPercentage - prev.fatPercentage).toFixed(2)) : 0.00
      };
    });
  }

  async getOne(userId: number, id: number): Promise<Measurement> {
    const measurement = await this.repo.findOne({
      where: { id, user: { id: userId } }
    });
    if (!measurement) throw new NotFoundException("Measurement not found");
    return measurement;
  }

  async getLatest(userId: number): Promise<Measurement | null> {
    return this.repo.findOne({
      where: { user: { id: userId } },
      order: { date: "DESC" }
    });
  }
}