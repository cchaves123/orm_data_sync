import { Entity, PrimaryGeneratedColumn, Column } from "typeorm"

@Entity()
export class bridge_film_category {
  @PrimaryGeneratedColumn()
  bridge_key!: number;

  @Column()
  film_key!: number;

  @Column()
  category_key!: number;
}
