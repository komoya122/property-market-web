import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/lib/db/schema";

export function createDbClient() {
  const connectionString =
    process.env.DATABASE_URL ??
    "postgresql://postgres:local_dev_password@localhost:5432/property_market";

  const client = postgres(connectionString);
  return drizzle(client, { schema });
}
