import { Entity, PrimaryColumn, Column } from "typeorm";

@Entity()
export class rental {

  @PrimaryColumn()
  rental_id: number;

  @Column({ type: "datetime" })
  rental_date: Date;

  @Column({ type: "datetime", nullable: true })
  return_date: Date;

  @Column()
  inventory_id: number;

  @Column()
  customer_id: number;

  @Column()
  staff_id: number;

  @Column({ type: "datetime" })
  last_update: Date;
}
