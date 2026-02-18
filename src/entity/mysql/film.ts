import { Entity, Column, PrimaryColumn, ManyToOne, JoinColumn } from "typeorm"
import { language } from "./language"

@Entity({ name: "film" })
export class film {
    @PrimaryColumn()
    film_id: number

    @Column()
    title: string

    @Column()
    rating: string

    @Column()
    length: number

    @Column()
    release_year: number

    @Column()
    language_id: number

    @Column()
    last_update: Date

    @ManyToOne(() => language)
    @JoinColumn({ name: "language_id" })
    language: language
}