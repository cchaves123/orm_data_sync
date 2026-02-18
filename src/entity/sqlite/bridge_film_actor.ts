import { Entity, PrimaryColumn } from "typeorm";

@Entity()
export class bridge_film_actor {

  @PrimaryColumn()
  film_key: number;

  @PrimaryColumn()
  actor_key: number;
}