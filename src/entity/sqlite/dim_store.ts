import { Entity, PrimaryGeneratedColumn, Column } from "typeorm"

@Entity()
export class dim_store {
    @PrimaryGeneratedColumn()
    store_key: number

    @Column()
    store_id: number

    @Column()
    city: string

    @Column()
    country: string

    @Column()
    last_update: Date
}