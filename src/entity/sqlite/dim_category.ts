import { Entity, PrimaryGeneratedColumn, Column, Index } from "typeorm"

@Entity({ name: "dim_category" })
export class dim_category {
    @PrimaryGeneratedColumn()
    category_key: number
    
    @Index({ unique: true })
    @Column()
    category_id: number

    @Column()
    name: string

    @Column()
    last_update: Date
}