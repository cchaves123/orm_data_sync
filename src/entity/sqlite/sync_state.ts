import { Entity, PrimaryColumn, Column } from "typeorm"

@Entity({ name: "sync_state" })
export class sync_state {
    @PrimaryColumn()
    table_name: string

    @Column()
    last_synced_at: Date
}