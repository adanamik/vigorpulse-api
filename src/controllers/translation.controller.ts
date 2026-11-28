import { Body, Controller, Get, Param, Post, SetMetadata, UseGuards } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Translation } from "../entities/translation.entity";
import { Language } from "../entities/language.entity";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard } from "../auth/roles.guard";

@Controller("translations")
export class TranslationController {
    constructor(
        @InjectRepository(Translation) private transRepo: Repository<Translation>,
        @InjectRepository(Language) private langRepo: Repository<Language>,
    ) {
    }

    @Get("bundle/:code")
    async getTranslationBundle(@Param("code") code: string) {
        const data = await this.transRepo.find({
            where: { language: { code } },
            relations: ["language"],
        });

        const bundle = {};
        data.forEach(t => {
            const keys = t.key.split(".");
            let current = bundle;
            keys.forEach((k, i) => {
                if (i === keys.length - 1) {
                    current[k] = t.value;
                } else {
                    current[k] = current[k] || {};
                    current = current[k];
                }
            });
        });
        return bundle;
    }

    @Get("all-bundles")
    async getAllBundles() {
        const translations = await this.transRepo.find({ relations: ["language"] });
        const bundles: Record<string, Record<string, any>> = {};

        translations.forEach(t => {
            const langCode = t.language.code;
            if (!bundles[langCode]) bundles[langCode] = {};

            const keys = t.key.split(".");
            let temp = bundles[langCode];
            keys.forEach((k, i) => {
                if (i === keys.length - 1) {
                    temp[k] = t.value;
                } else {
                    temp[k] = temp[k] || {};
                    temp = temp[k];
                }
            });
        });
        return bundles;
    }

    @Get("all-keys")
    @UseGuards(JwtAuthGuard, RolesGuard)
    @SetMetadata("roles", ["admin"])
    async getAllKeys() {
        const translations = await this.transRepo.find({ relations: ["language"] });
        const grouped: Record<string, Record<string, string>> = {};

        translations.forEach(t => {
            if (!grouped[t.key]) grouped[t.key] = {};
            grouped[t.key][t.language.code] = t.value;
        });

        return Object.keys(grouped).map(key => ({
            key,
            values: grouped[key],
        }));
    }

    @Post("sync")
    @UseGuards(JwtAuthGuard, RolesGuard)
    @SetMetadata("roles", ["admin"])
    async sync(@Body() body: { key: string, translations: Record<string, string> }) {
        for (const [langCode, value] of Object.entries(body.translations)) {
            const lang = await this.langRepo.findOneBy({ code: langCode });
            if (lang) {
                let trans = await this.transRepo.findOne({
                    where: { key: body.key, language: { id: lang.id } },
                });

                if (trans) {
                    trans.value = value;
                } else {
                    trans = this.transRepo.create({ key: body.key, value, language: lang });
                }
                await this.transRepo.save(trans);
            }
        }
        return { success: true };
    }
}