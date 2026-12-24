// Creates, migrates and empties the end-to-end test database.
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const url = new URL(process.env.DATABASE_URL ?? "");
const name = url.pathname.slice(1);
// This script deletes rows, so it must never touch a real database.
if (url.hostname !== "127.0.0.1" || name !== "scholar_test") {
  throw new Error("Refusing to reset anything except the local scholar_test database.");
}

const adminUrl = new URL(url);
adminUrl.pathname = "/postgres";
const admin = postgres(adminUrl.href, { max: 1 });
const found = await admin`select 1 from pg_database where datname = ${name}`;
if (found.length === 0) await admin`create database ${admin(name)}`;
await admin.end();

const client = postgres(url.href, { max: 1, onnotice: () => {} });
await migrate(drizzle(client), { migrationsFolder: "src/server/db/migrations" });
await client`truncate application, opportunity restart identity`;
await client.end();
