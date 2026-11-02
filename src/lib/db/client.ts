import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/lib/db/schema";
import { env } from "@/lib/env";

export function createDbClient() {
  if (!env.DATABASE_URL) {
    throw new Error("DATABASE_URL belum diatur.");
  }
  const client = postgres(env.DATABASE_URL);
  return drizzle(client, { schema });
}
