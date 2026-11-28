import { Body, Controller, Delete, Get, Param, Post, SetMetadata, UseGuards } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Language } from "../entities/language.entity";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { RolesGuard } from "../auth/roles.guard";

@Controller("languages")
export class LanguageController {
    constructor(
        @InjectRepository(Language) private langRepo: Repository<Language>,
    ) {
    }

    @Get()
    async findAll() {
        return this.langRepo.find();
    }

    @Post()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @SetMetadata("roles", ["admin"])
    async create(@Body() data: Partial<Language>) {
        const lang = this.langRepo.create(data);
        return this.langRepo.save(lang);
    }

    @Delete(":id")
    @UseGuards(JwtAuthGuard, RolesGuard)
    @SetMetadata("roles", ["admin"])
    async remove(@Param("id") id: number) {
        return this.langRepo.delete(id);
    }
}