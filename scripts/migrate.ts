// Applies the committed SQL migrations in ./drizzle. Bundled to migrate.mjs and
// shipped in the app image, so a deploy runs it as a one-shot container.
import path from "node:path";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";

const url = process.env.DATABASE_MIGRATOR_URL ?? process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_MIGRATOR_URL or DATABASE_URL must be set.");
  process.exit(1);
}

const migrationsFolder = process.env.MIGRATIONS_DIR ?? path.resolve("drizzle");
const client = postgres(url, { max: 1, onnotice: () => {} });

try {
  await migrate(drizzle(client), { migrationsFolder });
  console.log(`Migrations applied from ${migrationsFolder}.`);
} catch (error) {
  console.error("Migration failed:", error);
  process.exitCode = 1;
} finally {
  await client.end();
}
