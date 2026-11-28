import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { User } from "./user.entity";

@Entity("body_analyses")
export class BodyAnalysis {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: "json" })
    images: string[];

    @Column({ type: "json" })
    analysisResult: Record<string, any>;

    @CreateDateColumn()
    createdAt: Date;

    @ManyToOne(() => User, (user) => user.bodyAnalyses)
    user: User;
}