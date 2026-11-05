import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  schemaFilter: ["public", "app"],
  dbCredentials: {
    url:
      process.env.DATABASE_MIGRATOR_URL ??
      process.env.DATABASE_URL ??
      "postgresql://postgres:local_dev_password@localhost:5432/property_market",
  },
  strict: true,
  verbose: true,
});
