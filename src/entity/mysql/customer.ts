import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from "typeorm"
import { address } from "./address"

@Entity()
export class customer {

    @PrimaryColumn()
    customer_id: number

    @Column()
    first_name: string

    @Column()
    last_name: string

    @Column()
    active: number

    @Column()
    address_id: number

    @Column()
    last_update: Date

    @ManyToOne(() => address)
    @JoinColumn({ name: "address_id" })
    address: address
}
