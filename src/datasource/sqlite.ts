import "reflect-metadata"
import { DataSource } from "typeorm"
import { dim_actor } from "../entity/sqlite/dim_actor"
import { sync_state } from "../entity/sqlite/sync_state"
import { dim_category } from "../entity/sqlite/dim_category"
import { dim_film } from "../entity/sqlite/dim_film"
import { dim_store } from "../entity/sqlite/dim_store"
import { dim_customer } from "../entity/sqlite/dim_customer"
import { bridge_film_actor } from "../entity/sqlite/bridge_film_actor"
import { bridge_film_category } from "../entity/sqlite/bridge_film_category"
import { dim_date } from "../entity/sqlite/dim_date"
import { fact_rental } from "../entity/sqlite/fact_rental"
import { fact_payment } from "../entity/sqlite/fact_payment"

export const SQLiteDataSource = new DataSource({
    type: "sqlite",
    database: "analytics.sqlite",
    synchronize: true,
    logging: false,
    entities: [dim_actor, dim_category, dim_film, dim_store, sync_state, dim_customer,
        bridge_film_actor, bridge_film_category, dim_date, fact_rental, fact_payment
    ]
})