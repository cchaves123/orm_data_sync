import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from "typeorm"
import { city } from "./city"

@Entity()
export class address {
    @PrimaryColumn()
    address_id: number

    @Column()
    city_id: number

    @ManyToOne(() => city)
    @JoinColumn({ name: "city_id" })
    city: city
}