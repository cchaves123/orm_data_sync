import { Entity, PrimaryColumn, Column } from "typeorm"

@Entity({ name: "category" })
export class category {
    @PrimaryColumn()
    category_id: number

    @Column()
    name: string

    @Column()
    last_update: Date
}