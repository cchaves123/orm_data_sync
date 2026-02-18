import { Entity, Column, PrimaryColumn } from "typeorm"

@Entity({ name: "language" })
export class language {
    @PrimaryColumn()
    language_id: number

    @Column()
    name: string

    @Column()
    last_update: Date
}