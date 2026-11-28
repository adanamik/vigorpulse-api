import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { RecipeCategory } from "./recipe-category.entity";

@Entity("recipes")
export class Recipe {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ unique: true, nullable: true })
    originalName: string;

    @Column({ type: "json" })
    title: Record<string, string>;

    @Column({ nullable: true })
    imageUrl: string;

    @Column({ type: "json" })
    instructions: Record<string, string>;

    @Column({ type: "int", default: 30 })
    prepTime: number;

    @Column("float")
    calories: number;

    @Column("float")
    protein: number;

    @Column("float")
    carbs: number;

    @Column("float")
    fat: number;

    @Column({ type: "varchar", default: "Intermediate" })
    difficulty: string;

    @Column({ default: false })
    isLocal: boolean;

    @Column({ type: "varchar", default: "CLASSIC" })
    dietType: string;

    @Column("simple-array", { nullable: true })
    countries: string[];

    @ManyToOne(() => RecipeCategory, (cat) => cat.recipes, { onDelete: "SET NULL" })
    @JoinColumn({ name: "category_id" })
    category: RecipeCategory;

    @CreateDateColumn()
    createdAt: Date;
}
