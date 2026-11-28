import { Column, Entity, ManyToOne, PrimaryGeneratedColumn, Unique } from "typeorm";
import { User } from "./user.entity";

@Entity("water_logs")
@Unique(["user", "date"])
export class WaterLog {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ default: 0 })
    amountMl: number;

    @Column({ type: "date" })
    date: string;

    @ManyToOne(() => User, (user) => user.waterLogs)
    user: User;
}