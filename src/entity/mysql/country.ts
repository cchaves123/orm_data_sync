import { Entity, PrimaryColumn, Column } from "typeorm"

@Entity()
export class country {
    @PrimaryColumn()
    country_id: number

    @Column()
    country: string
}
