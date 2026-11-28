import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { UserNotificationSetting } from "../entities/user-notification-setting.entity";
import { Translation } from "../entities/translation.entity";
import { FirebaseService } from "./firebase.service";

@Injectable()
export class NotificationService {
    constructor(
        @InjectRepository(UserNotificationSetting) private settingRepo: Repository<UserNotificationSetting>,
        @InjectRepository(Translation) private transRepo: Repository<Translation>,
        private firebaseService: FirebaseService,
    ) {
    }

    async getSettingsByUserId(userId: number): Promise<UserNotificationSetting> {
        let settings = await this.settingRepo.findOne({ where: { user: { id: userId } } });

        if (!settings) {
            settings = await this.settingRepo.save(this.settingRepo.create({ user: { id: userId } }));
        }

        return settings;
    }

    async sendLocalizedNotification(userId: number, token: string, langCode: string, keyTitle: string, keyBody: string, dynamicBody?: string) {
        const translations = await this.transRepo.find({
            where: [
                { key: keyTitle, language: { code: langCode } },
                { key: keyBody, language: { code: langCode } },
            ],
            relations: ["language"],
        });

        const title = translations.find(t => t.key === keyTitle)?.value || "VigorPulse AI";
        const template = translations.find(t => t.key === keyBody)?.value || "";
        const body = dynamicBody ? template.replace("{{name}}", dynamicBody) : template;

        await this.firebaseService.sendPush(token, title, body);
    }

    async updateSettings(userId: number, dto: Partial<UserNotificationSetting>) {
        await this.settingRepo.update({ user: { id: userId } }, dto);
        return this.settingRepo.findOne({ where: { user: { id: userId } } });
    }
}
