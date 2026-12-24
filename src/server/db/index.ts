import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

function createDb() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local.");
  }
  return drizzle(postgres(url, { max: 5 }), { schema });
}

// Kept on globalThis so hot reloads in development reuse one connection pool.
const store = globalThis as typeof globalThis & {
  scholarDb?: ReturnType<typeof createDb>;
};

export function getDb() {
  return (store.scholarDb ??= createDb());
}
