import { Entity, PrimaryGeneratedColumn, Column, Index } from "typeorm"

@Entity({ name: "dim_actor" })
export class dim_actor {
    @PrimaryGeneratedColumn()
    actor_key: number

    @Index({ unique: true })
    @Column()
    actor_id: number

    @Column()
    first_name: string

    @Column()
    last_name: string

    @Column()
    last_update: Date
}