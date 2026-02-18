import { Entity, Column, PrimaryColumn } from "typeorm"

@Entity({ name: "actor" })
export class actor {
    @PrimaryColumn()
    actor_id: number

    @Column()
    first_name: string

    @Column()
    last_name: string

    @Column()
    last_update: Date
}