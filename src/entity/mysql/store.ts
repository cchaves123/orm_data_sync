import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from "typeorm"
import { address } from "./address"

@Entity()
export class store {
    @PrimaryColumn()
    store_id: number

    @Column()
    address_id: number

    @Column()
    last_update: Date

    @ManyToOne(() => address)
    @JoinColumn({ name: "address_id" })
    address: address
}