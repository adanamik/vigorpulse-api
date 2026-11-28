import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import { Translation } from "./translation.entity";

@Entity("languages")
export class Language {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ unique: true })
    code: string;

    @Column()
    name: string;

    @Column({ charset: "utf8mb4", collation: "utf8mb4_unicode_ci" })
    flag: string;

    @OneToMany(() => Translation, (t) => t.language)
    translations: Translation[];
}