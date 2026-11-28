import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { Recipe } from "./recipe.entity";

@Entity("recipe_categories")
export class RecipeCategory {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ unique: true })
    name: string;

    @Column({ nullable: true })
    imageUrl: string;

    @OneToMany(() => Recipe, (recipe) => recipe.category)
    recipes: Recipe[];
}