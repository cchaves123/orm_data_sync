import { Entity, PrimaryColumn, Column } from "typeorm"

@Entity()
export class staff {
  @PrimaryColumn()
  staff_id: number;

  @Column()
  store_id: number;

  @Column()
  last_update: Date;
}
