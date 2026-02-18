import { Entity, PrimaryColumn, Column } from "typeorm"

@Entity()
export class dim_date {
    @PrimaryColumn()
    date_key: number

    @Column({ type: "date" })
    date: string

    @Column()
    year: number

    @Column()
    quarter: number

    @Column()
    month: number

    @Column()
    day_of_month: number

    @Column()
    day_of_week: number

    @Column()
    is_weekend: number
}