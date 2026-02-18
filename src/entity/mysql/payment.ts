import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

@Entity()
export class payment {

  @PrimaryGeneratedColumn()
  payment_id: number;

  @Column()
  customer_id: number;

  @Column()
  staff_id: number;

  @Column()
  rental_id: number;

  @Column({ type: "decimal" })
  amount: number;

  @Column({ type: "datetime" })
  payment_date: Date;

  @Column({ type: "datetime" })
  last_update: Date;
}
