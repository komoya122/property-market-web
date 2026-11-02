import { pgSchema } from "drizzle-orm/pg-core";

/**
 * Schema `app` dimiliki oleh `property-market-web`.
 * Tambahkan definisi tabel aplikasi (users, preferences, watchlist) di sini.
 */
export const appSchema = pgSchema("app");
