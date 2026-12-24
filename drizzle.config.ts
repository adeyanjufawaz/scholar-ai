import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// Variables that are already set win over .env.local, so tests can point elsewhere.
config({ path: ".env.local", quiet: true });

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
