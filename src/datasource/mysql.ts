import "reflect-metadata"
import { DataSource } from "typeorm"
import { actor } from "../entity/mysql/actor"
import { category } from "../entity/mysql/category"
import { film } from "../entity/mysql/film"
import { language } from "../entity/mysql/language"
import { store } from "../entity/mysql/store"
import { address } from "../entity/mysql/address"
import { city } from "../entity/mysql/city"
import { country } from "../entity/mysql/country"
import { customer } from "../entity/mysql/customer"
import { film_actor } from "../entity/mysql/film_actor"
import { film_category } from "../entity/mysql/film_category"
import { rental } from "../entity/mysql/rental"
import { payment } from "../entity/mysql/payment"
import { inventory } from "../entity/mysql/inventory"
import { staff } from "../entity/mysql/staff"


export const MySQLDataSource = new DataSource({
    type: "mysql",
    host: "127.0.0.1", 
    port: 3306,
    username: "root",
    password: "", // input your password
    database: "sakila",
    synchronize: false,
    logging: true,
    entities: [actor, category, film, language, store, address, city, country, customer,
        film_actor, film_category, rental, payment, inventory, staff
    ]
})