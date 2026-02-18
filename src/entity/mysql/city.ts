import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from "typeorm"
import { country } from "./country"

@Entity()
export class city {
    @PrimaryColumn()
    city_id: number

    @Column()
    city: string

    @Column()
    country_id: number

    @ManyToOne(() => country)
    @JoinColumn({ name: "country_id" })
    country: country
}
