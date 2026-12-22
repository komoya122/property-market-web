import { eq } from "drizzle-orm";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema.ts";
import { hashPassword } from "../auth/password.ts";

const connectionString =
  process.env.DATABASE_URL ??
  "postgresql://postgres:local_dev_password@localhost:5432/property_market";

async function main() {
  const isProd = process.env.NODE_ENV === "production";
  const hasExplicitCreds = Boolean(
    process.env.ADMIN_USERNAME &&
      process.env.ADMIN_EMAIL &&
      process.env.ADMIN_PASSWORD,
  );

  if (isProd && !hasExplicitCreds) {
    console.error(
      "Missing ADMIN_USERNAME, ADMIN_EMAIL, or ADMIN_PASSWORD in production.",
    );
    process.exit(1);
  }

  const adminUsername = (process.env.ADMIN_USERNAME ?? "admin").trim().toLowerCase();
  const adminEmail = (process.env.ADMIN_EMAIL ?? "admin@propmark.com.au")
    .trim()
    .toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? "Admin12345!";
  const adminName = (process.env.ADMIN_NAME ?? "Platform Admin").trim();

  if (!hasExplicitCreds) {
    console.warn(
      "ADMIN_* env vars not set; using local dev defaults (admin / admin@propmark.com.au / Admin12345!).",
    );
  }

  if (adminPassword.length < 8) {
    console.error("ADMIN_PASSWORD must be at least 8 characters long.");
    process.exit(1);
  }

  const queryClient = postgres(connectionString, { max: 1 });
  const db = drizzle(queryClient, { schema });

  try {
    const existing = await db
      .select({ id: schema.appUsers.id, role: schema.appUsers.role })
      .from(schema.appUsers)
      .where(eq(schema.appUsers.email, adminEmail))
      .limit(1);

    const passwordHash = await hashPassword(adminPassword);

    if (existing[0]) {
      await db
        .update(schema.appUsers)
        .set({
          username: adminUsername,
          name: adminName,
          passwordHash,
          role: "admin",
          isActive: true,
          updatedAt: new Date(),
        })
        .where(eq(schema.appUsers.id, existing[0].id));
      console.log(`Updated admin account for ${adminUsername} (${adminEmail}).`);
    } else {
      const inserted = await db
        .insert(schema.appUsers)
        .values({
          username: adminUsername,
          email: adminEmail,
          name: adminName,
          passwordHash,
          role: "admin",
          isActive: true,
        })
        .returning({ id: schema.appUsers.id });

      if (inserted[0]) {
        await db
          .insert(schema.appPreferences)
          .values({
            userId: inserted[0].id,
            defaultState: null,
            defaultPropertyType: "houses",
            theme: "light",
          })
          .onConflictDoNothing();
      }
      console.log(`Created admin account for ${adminUsername} (${adminEmail}).`);
    }
  } finally {
    await queryClient.end();
  }
}

main().catch((err) => {
  console.error("Failed to seed admin account:", err);
  process.exit(1);
});
