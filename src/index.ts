import "reflect-metadata"
import { MoreThan } from "typeorm"

import { MySQLDataSource } from "./datasource/mysql"
import { SQLiteDataSource } from "./datasource/sqlite"

import { actor } from "./entity/mysql/actor"
import { dim_actor } from "./entity/sqlite/dim_actor"
import { sync_state } from "./entity/sqlite/sync_state"
import { category } from "./entity/mysql/category"
import { dim_category } from "./entity/sqlite/dim_category"
import { film } from "./entity/mysql/film"
import { dim_film } from "./entity/sqlite/dim_film"
import { dim_date } from "./entity/sqlite/dim_date"
import { store } from "./entity/mysql/store"
import { dim_store } from "./entity/sqlite/dim_store"
import { customer } from "./entity/mysql/customer"
import { dim_customer } from "./entity/sqlite/dim_customer"
import { film_actor } from "./entity/mysql/film_actor"
import { bridge_film_actor } from "./entity/sqlite/bridge_film_actor"
import { film_category } from "./entity/mysql/film_category"
import { bridge_film_category } from "./entity/sqlite/bridge_film_category"
import { rental } from "./entity/mysql/rental"
import { payment } from "./entity/mysql/payment"
import { inventory } from "./entity/mysql/inventory"
import { fact_rental } from "./entity/sqlite/fact_rental"
import { fact_payment } from "./entity/sqlite/fact_payment"
import { staff } from "./entity/mysql/staff"


function buildDateKey(date: Date): number {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, "0")
    const day = String(date.getDate()).padStart(2, "0")
    return Number(`${year}${month}${day}`)
}



async function getLastSync(tableName: string): Promise<Date | null> {
    const repo = SQLiteDataSource.getRepository(sync_state)
    const record = await repo.findOneBy({ table_name: tableName })

    if (!record) {
        return null
    }
    return record.last_synced_at
}

async function updateLastSync(tableName: string, timestamp: Date) {
    const repo = SQLiteDataSource.getRepository(sync_state)

    let record = await repo.findOneBy({ table_name: tableName })

    if (!record) {
        record = repo.create({
            table_name: tableName,
            last_synced_at: timestamp
        })
    } else {
        record.last_synced_at = timestamp
    }

    await repo.save(record)
}


async function syncActors() {

    const sourceRepo = MySQLDataSource.getRepository(actor)
    const targetRepo = SQLiteDataSource.getRepository(dim_actor)

    const lastSync = await getLastSync("actor")

    let actors: actor[]

    if (!lastSync) {
        console.log("No previous sync found. Performing initial load.")
        actors = await sourceRepo.find()
    } else {
        console.log("Performing incremental sync.")
        actors = await sourceRepo
            .createQueryBuilder("actor")
            .where("actor.last_update > :lastSync", { lastSync })
            .getMany()
    }

    if (actors.length === 0) {
        console.log("No new or updated actors found.")
        return
    }

    for (const actor of actors) {

        const existing = await targetRepo.findOneBy({
            actor_id: actor.actor_id
        })

        if (!existing) {
            const dim = targetRepo.create({
                actor_id: actor.actor_id,
                first_name: actor.first_name,
                last_name: actor.last_name,
                last_update: actor.last_update
            })
            await targetRepo.save(dim)
        } else {
            existing.first_name = actor.first_name
            existing.last_name = actor.last_name
            existing.last_update = actor.last_update
            await targetRepo.save(existing)
        }
    }

    // find newest last_update processed
    const newestTimestamp = actors
        .map(a => a.last_update)
        .reduce((a, b) => a > b ? a : b)

    await updateLastSync("actor", newestTimestamp)

    console.log(`Processed ${actors.length} actor changes.`)
}

async function syncCategories() {

    const sourceRepo = MySQLDataSource.getRepository(category)
    const targetRepo = SQLiteDataSource.getRepository(dim_category)

    const lastSync = await getLastSync("category")

    let categories

    if (!lastSync) {
        console.log("No previous category sync. Full load.")
        categories = await sourceRepo.find()
    } else {
        console.log("Incremental category sync.")
        categories = await sourceRepo.find({
            where: { last_update: MoreThan(lastSync) }
        })
    }

    for (const cat of categories) {

        await targetRepo.upsert({
            category_id: cat.category_id,
            name: cat.name,
            last_update: cat.last_update
        }, ["category_id"])
    }

    if (categories.length > 0) {
        const maxDate = categories.reduce((max, c) =>
            c.last_update > max ? c.last_update : max,
            categories[0].last_update
        )

        await updateLastSync("category", maxDate)
    }

    console.log(`Processed ${categories.length} category changes.`)

}

async function syncDimFilm() {

    const filmRepo = MySQLDataSource.getRepository(film)
    const dimFilmRepo = SQLiteDataSource.getRepository(dim_film)

    const lastSync = await getLastSync("film")

    let films

    if (!lastSync) {
        console.log("No previous film sync. Full load.")
        films = await filmRepo.find({
            relations: ["language"]
        })
    } else {
        console.log("Performing incremental film sync.")
        films = await filmRepo.find({
            where: {
                last_update: MoreThan(lastSync)
            },
            relations: ["language"]
        })
    }

    if (films.length === 0) {
        console.log("No new or updated films found.")
        return
    }

    for (const film of films) {

        const existing = await dimFilmRepo.findOne({
            where: { film_id: film.film_id }
        })

        if (existing) {
            existing.title = film.title
            existing.rating = film.rating
            existing.length = film.length
            existing.language = film.language.name
            existing.release_year = film.release_year
            existing.last_update = film.last_update

            await dimFilmRepo.save(existing)
        } else {
            const newFilm = dimFilmRepo.create({
                film_id: film.film_id,
                title: film.title,
                rating: film.rating,
                length: film.length,
                language: film.language.name,
                release_year: film.release_year,
                last_update: film.last_update
            })

            await dimFilmRepo.save(newFilm)
        }
    }

    const newestTimestamp = films
        .map(f => f.last_update)
        .reduce((a, b) => a > b ? a : b)

    await updateLastSync("film", newestTimestamp)

    console.log(`Processed ${films.length} film changes.`)
}

async function syncStores() {

    const sourceRepo = MySQLDataSource.getRepository(store)
    const targetRepo = SQLiteDataSource.getRepository(dim_store)

    const lastSync = await getLastSync("store")

    let stores

    if (!lastSync) {
        console.log("No previous store sync. Full load.")
        stores = await sourceRepo.find({
            relations: ["address", "address.city", "address.city.country"]
        })
    } else {
        console.log("Incremental store sync.")
        stores = await sourceRepo.find({
            where: { last_update: MoreThan(lastSync) },
            relations: ["address", "address.city", "address.city.country"]
        })
    }

    for (const store of stores) {

        const existing = await targetRepo.findOneBy({
            store_id: store.store_id
        })

        if (existing) {
            existing.city = store.address.city.city
            existing.country = store.address.city.country.country
            existing.last_update = store.last_update
            await targetRepo.save(existing)
        } else {
            const dimStore = targetRepo.create({
                store_id: store.store_id,
                city: store.address.city.city,
                country: store.address.city.country.country,
                last_update: store.last_update
            })
            await targetRepo.save(dimStore)
        }
    }

    if (stores.length > 0) {
        const maxDate = stores.reduce((max, s) =>
            s.last_update > max ? s.last_update : max,
            stores[0].last_update
        )
        await updateLastSync("store", maxDate)
    }

    console.log(`Processed ${stores.length} store changes.`)
}


async function syncCustomers() {

    const sourceRepo = MySQLDataSource.getRepository(customer)
    const targetRepo = SQLiteDataSource.getRepository(dim_customer)

    const lastSync = await getLastSync("customer")

    let customers

    if (!lastSync) {
        console.log("No previous customer sync. Full load.")
        customers = await sourceRepo.find({
            relations: ["address", "address.city", "address.city.country"]
        })
    } else {
        console.log("Incremental customer sync.")
        customers = await sourceRepo.find({
            where: { last_update: MoreThan(lastSync) },
            relations: ["address", "address.city", "address.city.country"]
        })
    }

    for (const customer of customers) {

        const existing = await targetRepo.findOneBy({
            customer_id: customer.customer_id
        })

        if (existing) {
            existing.first_name = customer.first_name
            existing.last_name = customer.last_name
            existing.active = customer.active
            existing.city = customer.address.city.city
            existing.country = customer.address.city.country.country
            existing.last_update = customer.last_update

            await targetRepo.save(existing)
        } else {
            const dimCustomer = targetRepo.create({
                customer_id: customer.customer_id,
                first_name: customer.first_name,
                last_name: customer.last_name,
                active: customer.active,
                city: customer.address.city.city,
                country: customer.address.city.country.country,
                last_update: customer.last_update
            })

            await targetRepo.save(dimCustomer)
        }
    }

    if (customers.length > 0) {
        const maxDate = customers.reduce((max, c) =>
            c.last_update > max ? c.last_update : max,
            customers[0].last_update
        )
        await updateLastSync("customer", maxDate)
    }

    console.log(`Processed ${customers.length} customer changes.`)
}

async function syncBridgeFilmActor() {

  const sourceRepo = MySQLDataSource.getRepository(film_actor)
  const targetRepo = SQLiteDataSource.getRepository(bridge_film_actor)
  const filmRepo   = SQLiteDataSource.getRepository(dim_film)
  const actorRepo  = SQLiteDataSource.getRepository(dim_actor)
  const syncRepo   = SQLiteDataSource.getRepository(sync_state)

  const state = await syncRepo.findOneBy({ table_name: 'bridge_film_actor' })

  let rows: film_actor[]

  if (!state) {
    console.log('No previous bridge_film_actor sync. Full load.')
    rows = await sourceRepo.find();
  } else {
    console.log('Incremental bridge_film_actor sync.');
    rows = await sourceRepo.find({
      where: { last_update: MoreThan(state.last_synced_at) }
    });
  }

  if (rows.length === 0) {
    console.log('No new or updated bridge rows found.');
    return;
  }

  //build lookup maps from natural_id to surrogate_key

  const films = await filmRepo.find()
  const actors = await actorRepo.find()

  const filmMap = new Map<number, number>()
  films.forEach(f => filmMap.set(f.film_id, f.film_key))

  const actorMap = new Map<number, number>()
  actors.forEach(a => actorMap.set(a.actor_id, a.actor_key))

  let latestUpdate = state?.last_synced_at ?? new Date(0)

  for (const row of rows) {

    const filmKey = filmMap.get(row.film_id)
    const actorKey = actorMap.get(row.actor_id)

    if (!filmKey || !actorKey) continue; // safety guard

    await targetRepo.save({
      film_key: filmKey,
      actor_key: actorKey
    });

    if (row.last_update > latestUpdate) {
      latestUpdate = row.last_update
    }
  }

  await syncRepo.save({
    table_name: 'bridge_film_actor',
    last_synced_at: latestUpdate
  });

  console.log(`Processed ${rows.length} bridge_film_actor changes.`)
}


async function syncBridgeFilmCategory() {
  const sourceRepo = MySQLDataSource.getRepository(film_category)
  const targetRepo = SQLiteDataSource.getRepository(bridge_film_category)
  const filmRepo = SQLiteDataSource.getRepository(dim_film)
  const categoryRepo = SQLiteDataSource.getRepository(dim_category)
  const syncRepo = SQLiteDataSource.getRepository(sync_state)

  const lastSync = await getLastSync("bridge_film_category")

  let rows;

  if (!lastSync) {
    console.log("No previous bridge_film_category sync. Full load.")
    rows = await sourceRepo.find()
  } else {
    console.log("Incremental bridge_film_category sync.")
    rows = await sourceRepo.find({
      where: { last_update: MoreThan(lastSync) },
    });
  }

  if (rows.length === 0) {
    console.log("No new or updated bridge rows found.");
    return;
  }


  let latestUpdate = lastSync ?? new Date(0)

  for (const row of rows) {
    const film = await filmRepo.findOne({
      where: { film_id: row.film_id },
    });

    const category = await categoryRepo.findOne({
      where: { category_id: row.category_id },
    });

    if (!film || !category) continue;

    const existing = await targetRepo.findOne({
      where: {
        film_key: film.film_key,
        category_key: category.category_key,
      },
    });

    if (!existing) {
      const bridge = targetRepo.create({
        film_key: film.film_key,
        category_key: category.category_key,
      });

      await targetRepo.save(bridge)
    }

    if (row.last_update > latestUpdate) {
      latestUpdate = row.last_update;
    }
  }


  await syncRepo.save({
    table_name: 'bridge_film_category',
    last_synced_at: latestUpdate
    });

  console.log(`Processed ${rows.length} bridge_film_category changes.`)
}

async function syncDimDate() {
  const rentalRepo = MySQLDataSource.getRepository(rental)
  const paymentRepo = MySQLDataSource.getRepository(payment)
  const dateRepo = SQLiteDataSource.getRepository(dim_date)

  console.log("Syncing dim_date...")

  const rentals = await rentalRepo.find()
  const payments = await paymentRepo.find()

  const allDates = new Set<number>()

  // collect rental dates
  for (const r of rentals) {
    if (r.rental_date) {
      allDates.add(buildDateKey(new Date(r.rental_date)))
    }

    if (r.return_date) {
      allDates.add(buildDateKey(new Date(r.return_date)))
    }
  }

  // collect payment dates
  for (const p of payments) {
    if (p.payment_date) {
      allDates.add(buildDateKey(new Date(p.payment_date)))
    }
  }

  for (const dateKey of allDates) {
    const existing = await dateRepo.findOne({
      where: { date_key: dateKey },
    });

    if (existing) continue;

    const d = new Date(
      `${String(dateKey).slice(0, 4)}-${String(dateKey).slice(4, 6)}-${String(dateKey).slice(6, 8)}`
    );

    const newDate = dateRepo.create({
      date_key: dateKey,
      date: d.toISOString().split("T")[0],
      year: d.getFullYear(),
      quarter: Math.floor(d.getMonth() / 3) + 1,
      month: d.getMonth() + 1,
      day_of_month: d.getDate(),
      day_of_week: d.getDay(),
      is_weekend: d.getDay() === 0 || d.getDay() === 6 ? 1 : 0,
    });

    await dateRepo.save(newDate);
  }

  console.log(`Inserted ${allDates.size} dates into dim_date.`)
}

async function syncFactRental() {
  console.log("Syncing fact_rental...")

  const rentalRepo = MySQLDataSource.getRepository(rental)
  const paymentRepo = MySQLDataSource.getRepository(payment)
  const inventoryRepo = MySQLDataSource.getRepository(inventory)

  const factRepo = SQLiteDataSource.getRepository(fact_rental)
  const filmRepo = SQLiteDataSource.getRepository(dim_film)
  const storeRepo = SQLiteDataSource.getRepository(dim_store)
  const customerRepo = SQLiteDataSource.getRepository(dim_customer)
  const dateRepo = SQLiteDataSource.getRepository(dim_date)

  const rentals = await rentalRepo.find()
  let inserted = 0;

  for (const r of rentals) {
    const existing = await factRepo.findOne({
      where: { rental_id: r.rental_id },
    });

    if (existing) continue;

    const inv = await inventoryRepo.findOne({
      where: { inventory_id: r.inventory_id },
    });
    if (!inv) continue;

    const film = await filmRepo.findOne({
      where: { film_id: inv.film_id },
    });
    const store = await storeRepo.findOne({
      where: { store_id: inv.store_id },
    });
    const customer = await customerRepo.findOne({
      where: { customer_id: r.customer_id },
    });

    const dateKey = parseInt(
      r.rental_date.toISOString().slice(0, 10).replace(/-/g, "")
    );

    const date = await dateRepo.findOne({
      where: { date_key: dateKey },
    });

    if (!film || !store || !customer || !date) continue;

    const payments = await paymentRepo.find({
      where: { rental_id: r.rental_id },
    });

    const totalAmount = payments.reduce(
      (sum, p) => sum + Number(p.amount),
      0
    );

    const fact = factRepo.create({
      rental_id: r.rental_id,
      date_key: date.date_key,
      film_key: film.film_key,
      store_key: store.store_key,
      customer_key: customer.customer_key,
      rental_amount: totalAmount,
    });

    await factRepo.save(fact)
    inserted++;
  }

  console.log(`Inserted ${inserted} rows into fact_rental.`)
}

async function syncFactPayment() {
  console.log("Syncing fact_payment...")

  const sourceRepo = MySQLDataSource.getRepository(payment)
  const targetRepo = SQLiteDataSource.getRepository(fact_payment)
  const customerRepo = SQLiteDataSource.getRepository(dim_customer)
  const storeRepo = SQLiteDataSource.getRepository(dim_store)
  const syncRepo = SQLiteDataSource.getRepository(sync_state)

  const lastSync = await getLastSync("fact_payment")

  let rows;

  if (!lastSync) {
    console.log("Full load for fact_payment.")
    rows = await sourceRepo.find()
  } else {
    console.log("Incremental fact_payment sync.")
    rows = await sourceRepo.find({
      where: { last_update: MoreThan(lastSync) },
    });
  }

  if (rows.length === 0) {
    console.log("No payment changes found.")
    return;
  }

  let latestUpdate = lastSync ?? new Date(0)

  for (const row of rows) {
    const paymentDate = new Date(row.payment_date)

    const dateKey =
      paymentDate.getFullYear() * 10000 +
      (paymentDate.getMonth() + 1) * 100 +
      paymentDate.getDate();

    const customer = await customerRepo.findOne({
      where: { customer_id: row.customer_id },
    });

    if (!customer) continue;

    // get store from dim_store via staff_id
    const staffRecord = await MySQLDataSource
      .getRepository(staff)
      .findOne({ where: { staff_id: row.staff_id } })

    if (!staffRecord) continue;

    const store = await storeRepo.findOne({
      where: { store_id: staffRecord.store_id },
    });

    if (!store) continue;

    const existing = await targetRepo.findOne({
      where: { payment_id: row.payment_id },
    });

    if (existing) {
      // overwrite 
      existing.date_key_paid = dateKey
      existing.customer_key = customer.customer_key
      existing.store_key = store.store_key
      existing.staff_id = row.staff_id
      existing.amount = row.amount

      await targetRepo.save(existing);
    } else {
      const fact = targetRepo.create({
        payment_id: row.payment_id,
        date_key_paid: dateKey,
        customer_key: customer.customer_key,
        store_key: store.store_key,
        staff_id: row.staff_id,
        amount: row.amount,
      });

      await targetRepo.save(fact);
    }

    if (row.last_update > latestUpdate) {
      latestUpdate = row.last_update
    }
  }

  await syncRepo.save({
    table_name: "fact_payment",
    last_synced_at: latestUpdate,
  });

  console.log(`Processed ${rows.length} payments.`)
}

async function initConnections() {
  if (!MySQLDataSource.isInitialized) {
    await MySQLDataSource.initialize()
  }

  if (!SQLiteDataSource.isInitialized) {
    await SQLiteDataSource.initialize()
  }

  console.log("Databases connected")
}

async function runInit() {
  console.log("Running INIT...")

  await initConnections()

  console.log("SQLite schema ready")
}


async function runFullLoad() {
  console.log("Running FULL LOAD...")

  await initConnections()

  await syncActors()
  await syncCategories()
  await syncDimFilm()
  await syncStores()
  await syncCustomers()
  await syncBridgeFilmActor()
  await syncBridgeFilmCategory()
  await syncDimDate()
  await syncFactRental()
  await syncFactPayment()

  console.log("Full load completed.")
}


async function runIncremental() {
  console.log("Running INCREMENTAL sync...")

  await initConnections()

  await syncActors()
  await syncCategories()
  await syncDimFilm()
  await syncStores()
  await syncCustomers()
  await syncBridgeFilmActor()
  await syncBridgeFilmCategory()
  await syncDimDate()
  await syncFactRental()
  await syncFactPayment()

  console.log("Incremental sync completed")
}


async function validate() {
  console.log("Running validation...");

  await initConnections();

  // mysql
  const actorSrc = MySQLDataSource.getRepository(actor)
  const categorySrc = MySQLDataSource.getRepository(category)
  const filmSrc = MySQLDataSource.getRepository(film)
  const storeSrc = MySQLDataSource.getRepository(store)
  const customerSrc = MySQLDataSource.getRepository(customer)
  const filmActorSrc = MySQLDataSource.getRepository(film_actor)
  const filmCategorySrc = MySQLDataSource.getRepository(film_category)
  const rentalSrc = MySQLDataSource.getRepository(rental)
  const paymentSrc = MySQLDataSource.getRepository(payment)

  // sqlite
  const actorTgt = SQLiteDataSource.getRepository(dim_actor)
  const categoryTgt = SQLiteDataSource.getRepository(dim_category)
  const filmTgt = SQLiteDataSource.getRepository(dim_film)
  const storeTgt = SQLiteDataSource.getRepository(dim_store)
  const customerTgt = SQLiteDataSource.getRepository(dim_customer)
  const filmActorTgt = SQLiteDataSource.getRepository(bridge_film_actor)
  const filmCategoryTgt = SQLiteDataSource.getRepository(bridge_film_category)
  const rentalTgt = SQLiteDataSource.getRepository(fact_rental)
  const paymentTgt = SQLiteDataSource.getRepository(fact_payment)

  // count validation helper
  async function checkCount(name: string, srcRepo: any, tgtRepo: any) {
    const srcCount = await srcRepo.count()
    const tgtCount = await tgtRepo.count()

    if (srcCount !== tgtCount) {
      throw new Error(
        `Check failed for ${name}: MySQL=${srcCount}, SQLite=${tgtCount}`
      );
    }

    console.log(`check passed: ${name} count matches (${srcCount})`);
  }

  // dims
  await checkCount("dim_actor", actorSrc, actorTgt)
  await checkCount("dim_category", categorySrc, categoryTgt)
  await checkCount("dim_film", filmSrc, filmTgt)
  await checkCount("dim_store", storeSrc, storeTgt)
  await checkCount("dim_customer", customerSrc, customerTgt)

  // bridges
  await checkCount("bridge_film_actor", filmActorSrc, filmActorTgt)
  await checkCount("bridge_film_category", filmCategorySrc, filmCategoryTgt)

  // facts
  await checkCount("fact_rental", rentalSrc, rentalTgt)
  await checkCount("fact_payment", paymentSrc, paymentTgt)

  // key metric - revenue
  const sourcePayments = await paymentSrc.find()
  const targetPayments = await paymentTgt.find()

  const sourceTotal = sourcePayments.reduce(
    (sum, p) => sum + Number(p.amount),
    0
  );

  const targetTotal = targetPayments.reduce(
    (sum, p) => sum + Number(p.amount),
    0
  );

  if (Number(sourceTotal.toFixed(2)) !== Number(targetTotal.toFixed(2))) {
    throw new Error(
      `Revenue mismatch: Source=${sourceTotal}, Target=${targetTotal}`
    );
  }

  console.log(`Revenue totals match (${sourceTotal.toFixed(2)})`)

  console.log("Validation passed successfully.")
}


const command = process.argv[2]

async function main() {
  switch (command) {
    case "init":
      await runInit()
      break

    case "full-load":
      await runFullLoad()
      break

    case "incremental":
      await runIncremental()
      break

    case "validate":
      await validate()
      break

    default:
      console.log(`
        Usage:
        npm start init
        npm start full-load
        npm start incremental
        npm start validate
            `)
  }
}

main().catch(err => {
  console.error("error:", err)
})


