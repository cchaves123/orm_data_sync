import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

@Entity("fact_rental")
export class fact_rental {
  @PrimaryGeneratedColumn()
  rental_key: number;

  @Column()
  rental_id: number;

  @Column()
  date_key: number;

  @Column()
  film_key: number;

  @Column()
  store_key: number;

  @Column()
  customer_key: number;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  rental_amount: number;
}
