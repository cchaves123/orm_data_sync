import { Entity, PrimaryColumn, Column } from "typeorm";

@Entity({ name: "film_category" })
export class film_category {
  @PrimaryColumn()
  film_id!: number;

  @PrimaryColumn()
  category_id!: number;

  @Column()
  last_update!: Date;
}
