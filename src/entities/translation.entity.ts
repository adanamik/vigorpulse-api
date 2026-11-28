import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, Unique } from 'typeorm';
import { Language } from './language.entity';

@Entity('translations')
@Unique(['key', 'language'])
export class Translation {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    key: string;

    @Column('text')
    value: string;

    @ManyToOne(() => Language, (l) => l.translations, { onDelete: 'CASCADE' })
    language: Language;
}