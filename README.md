# ORM Data Sync: MySQL Sakila to SQLite

## Overview

This project implements data synchronization, reading from MySQL Sakila and loading into a SQLite analytics database in typescript with typeORM.

Per the assignment specs, the code supports the following:

- Initial full load
- Incremental updates
- Validation checks
- CLI commands

Important code is located in the following places:
- src/index.ts: individual syncing scripts for all tables and CLI implementation
- datasource/: connections to mysql and sqlite databases
- entity/: entity definitions for mysql and sqlite tables

## Setup Instructions

### 1. Install dependencies

npm install

### 2. Configure password

Update your MySQL connection password in src/datasource/mysql.ts

## CLI Usage

All commands are run using npm start <command>

- npm start init: creates sqlite database and creates all tables
- npm start full-load: loads all sakila data into SQLite
- npm start incremental: loads only the rows added or updated since the last sync
- npm start validate: compares row counts between MySQL and SQLite

The results of manually testing these are included in the word document.

## Design Notes

### Schema Design

Each dimension uses:

- Natural key (*_id): original Sakila identifier
- Surrogate key (*_key): auto-generated primary key in SQLite

Surrogate keys are used in all fact and bridge tables.

### Sync Strategy

Each table HAS ITS OWN SYNC FUNCTION for clarity and maintainability.

This was necessary because dimensions, bridges, and facts require (slightly) different sync logic. Also, fact tables require foreign key lookups and some tables require joins.

The date and time of last update is stored in the sqlite table sync_state. Whenever the rows in an sqlite table are updated, the corresponding row in this table is updated too.


### Full Load vs Incremental

Full Load:
- Loads all rows from MySQL into SQLite.

Incremental:
- Uses `last_update` from Sakila
- Reads only rows modified since last sync
- Overwrites changed dimension rows
- Inserts new fact rows
- Updates `sync_state` table with latest processed timestamp

The `sync_state` table stores:
- `table_name`
- `last_synced_at`

So, the full load and incremental process are ran by calling THE SAME SET OF SYNC FUNCTIONS.

### Date Dimension Handling

`dim_date` is built dynamically from:
- rental_date
- return_date
- payment_date