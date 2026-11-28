import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Exercise } from "../entities/exercise.entity";
import { ExerciseCategory } from "../entities/exercise-category.entity";
import axios from "axios";

export interface PaginatedExercises {
    items: Exercise[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

@Injectable()
export class ExerciseService {

    constructor(
        @InjectRepository(Exercise) private exerciseRepo: Repository<Exercise>,
        @InjectRepository(ExerciseCategory) private categoryRepo: Repository<ExerciseCategory>,
    ) {
    }

    async create(data: any): Promise<Exercise> {
        const category = await this.categoryRepo.findOne({ where: { id: data.categoryId } });
        if (!category) throw new NotFoundException("Category not found");

        const ex = new Exercise();
        ex.name = data.name;
        ex.searchKey = data.searchKey;
        ex.description = data.description;
        ex.imageUrl = data.imageUrl;
        ex.videoUrl = data.videoUrl;
        ex.suggestedSets = data.suggestedSets;
        ex.suggestedReps = data.suggestedReps;
        ex.benefit = data.benefit;
        ex.category = category;

        return this.exerciseRepo.save(ex);
    }

    async findAll(): Promise<Exercise[]> {
        return this.exerciseRepo.find({
            relations: ["category"],
            order: { id: "DESC" },
        });
    }

    async findPaginated(page: number, limit: number, search = ""): Promise<PaginatedExercises> {
        const safePage = Number.isFinite(page) && page > 0 ? page : 1;
        const safeLimit = Number.isFinite(limit) && limit > 0 ? Math.min(limit, 100) : 20;
        const query = this.exerciseRepo
            .createQueryBuilder("exercise")
            .leftJoinAndSelect("exercise.category", "category")
            .orderBy("exercise.id", "DESC")
            .skip((safePage - 1) * safeLimit)
            .take(safeLimit);

        const term = search.trim().toLowerCase();
        if (term) {
            query.andWhere(
                `(
                    LOWER(JSON_UNQUOTE(JSON_EXTRACT(exercise.name, '$.tr'))) LIKE :term OR
                    LOWER(JSON_UNQUOTE(JSON_EXTRACT(exercise.name, '$.en'))) LIKE :term OR
                    LOWER(JSON_UNQUOTE(JSON_EXTRACT(exercise.name, '$.az'))) LIKE :term OR
                    LOWER(JSON_UNQUOTE(JSON_EXTRACT(exercise.name, '$.ru'))) LIKE :term OR
                    LOWER(category.name) LIKE :term
                )`,
                { term: `%${term}%` },
            );
        }

        const [items, total] = await query.getManyAndCount();

        return {
            items,
            total,
            page: safePage,
            limit: safeLimit,
            totalPages: Math.max(1, Math.ceil(total / safeLimit)),
        };
    }

    async findOne(id: number): Promise<Exercise | null> {
        return this.exerciseRepo.findOne({
            where: { id },
            relations: ["category"],
        });
    }

    async findAllCategories(): Promise<ExerciseCategory[]> {
        return this.categoryRepo.find();
    }
}
