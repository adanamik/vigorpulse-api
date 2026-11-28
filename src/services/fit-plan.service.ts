import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Between, Repository } from "typeorm";
import { UpdateFitPlanDailyLogDto } from "../dtos/fit-plan.dto";
import { FitPlanDailyLog } from "../entities/fit-plan-daily-log.entity";
import { User } from "../entities/user.entity";

@Injectable()
export class FitPlanService {
  constructor(
    @InjectRepository(FitPlanDailyLog) private readonly logRepo: Repository<FitPlanDailyLog>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
  ) {}

  list(userId: number, from: string, to: string) {
    return this.logRepo.find({
      where: { userId, date: Between(from, to) },
      order: { date: "ASC" },
    });
  }

  async upsert(userId: number, date: string, dto: Omit<UpdateFitPlanDailyLogDto, "date">) {
    if (!(await this.userRepo.exist({ where: { id: userId } }))) {
      throw new NotFoundException("User not found");
    }

    const existing = await this.logRepo.findOneBy({ userId, date });
    const log = existing ?? this.logRepo.create({ userId, date });
    Object.assign(log, dto);
    return this.logRepo.save(log);
  }
}
