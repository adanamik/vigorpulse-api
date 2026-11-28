import { Injectable, OnModuleInit } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { User, UserGoal } from "../entities/user.entity";
import { Language } from "../entities/language.entity";
import * as bcrypt from "bcrypt";
import { ConfigService } from "@nestjs/config";

@Injectable()
export class SeederService implements OnModuleInit {
    constructor(
        @InjectRepository(User) private userRepo: Repository<User>,
        @InjectRepository(Language) private langRepo: Repository<Language>,
        private config: ConfigService,
    ) {
    }

    async onModuleInit() {
        await this.seedLanguages();
        await this.seedAdmin();
    }

    private async seedLanguages() {
        const count = await this.langRepo.count();
        if (count === 0) {
            const langs = [
                { code: "tr", name: "Türkçe", flag: "🇹🇷" },
                { code: "en", name: "English", flag: "🇺🇸" },
                { code: "ru", name: "Русский", flag: "🇷🇺" },
                { code: "az", name: "Azərbaycan", flag: "🇦🇿" },
            ];
            await this.langRepo.save(this.langRepo.create(langs));
        }
    }


    private async seedAdmin() {
        const email = "info@vigorpulse.com";
        const exists = await this.userRepo.findOne({ where: { email } });
        if (!exists) {
            const password =
              this.config.get<string>('ADMIN_PASSWORD') || 'StrongPass0151!';
            const hash = await bcrypt.hash(password, 10);
            await this.userRepo.save(this.userRepo.create({
                email,
                fullName: "VigorPulse Admin",
                password: hash,
                role: "admin",
                language: "az",
                dailyWaterTarget: 3000,
                goal: UserGoal.HEALTHY_LIVING,
            }));
        }
    }
}