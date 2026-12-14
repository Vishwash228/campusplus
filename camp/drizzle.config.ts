import "dotenv/config";
import { defineConfig } from "drizzle-kit";

// Optional connection string for local CLI commands (e.g. `drizzle-kit push`
// against a local PostgreSQL instance). `drizzle-kit generate` does not require
// a live database connection, and Netlify Database automatically applies files
// in `netlify/database/migrations` during deploys — do NOT run `drizzle-kit push`
// or `drizzle-kit migrate` against a hosted Netlify Database.
const databaseUrl =
  process.env.NETLIFY_DATABASE_URL_UNPOOLED?.trim() ||
  process.env.NETLIFY_DB_URL?.trim() ||
  process.env.NETLIFY_DATABASE_URL?.trim() ||
  process.env.DATABASE_URL?.trim();

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "netlify/database/migrations",
  migrations: {
    prefix: "timestamp",
  },
  ...(databaseUrl ? { dbCredentials: { url: databaseUrl } } : {}),
});
