import { Entity, Column, PrimaryGeneratedColumn } from "typeorm"

@Entity({ name: "dim_film" })
export class dim_film {
    @PrimaryGeneratedColumn()
    film_key: number

    @Column({ unique: true })
    film_id: number

    @Column()
    title!: string

    @Column()
    rating!: string

    @Column()
    length!: number

    @Column()
    language!: string

    @Column()
    release_year!: number

    @Column()
    last_update!: Date
}