import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  schemaFilter: ["app"],
  dbCredentials: {
    url:
      process.env.DATABASE_MIGRATOR_URL ??
      process.env.DATABASE_URL ??
      "postgresql://migrator:change_me@localhost:5432/property_market",
  },
  strict: true,
  verbose: true,
});

