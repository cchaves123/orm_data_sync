import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from "typeorm";
import { film } from "./film";
import { store } from "./store";

@Entity()
export class inventory {
  @PrimaryGeneratedColumn()
  inventory_id: number;

  @Column()
  film_id: number;

  @Column()
  store_id: number;

  @Column()
  last_update: Date;

  @ManyToOne(() => film)
  @JoinColumn({ name: "film_id" })
  film: film;

  @ManyToOne(() => store)
  @JoinColumn({ name: "store_id" })
  store: store;
}
