import { eq, or, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { appPreferences, appUsers } from "@/lib/db/schema";
import type { UserRole } from "@/lib/auth/session";

export interface PublicUserDto {
  id: string;
  username: string;
  email: string;
  name: string;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
}

export interface UserRecordWithSecret extends PublicUserDto {
  passwordHash: string;
}

export interface UserPreferencesDto {
  defaultState: string | null;
  defaultPropertyType: "houses" | "units";
  theme: "light" | "dark";
  updatedAt: Date;
}

function toPublicUser(row: {
  id: string;
  username: string;
  email: string;
  name: string;
  role: string;
  isActive: boolean;
  createdAt: Date;
}): PublicUserDto {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    name: row.name,
    role: row.role === "admin" ? "admin" : "user",
    isActive: row.isActive,
    createdAt: row.createdAt,
  };
}

export async function findUserByEmailOrUsername(
  identifier: string,
): Promise<UserRecordWithSecret | null> {
  const normalized = identifier.trim().toLowerCase();
  if (!normalized) return null;

  const usernameCandidate =
    normalized.startsWith("@") && !normalized.slice(1).includes("@")
      ? normalized.slice(1)
      : normalized;

  const rows = await db
    .select({
      id: appUsers.id,
      username: appUsers.username,
      email: appUsers.email,
      name: appUsers.name,
      passwordHash: appUsers.passwordHash,
      role: appUsers.role,
      isActive: appUsers.isActive,
      createdAt: appUsers.createdAt,
    })
    .from(appUsers)
    .where(
      or(
        eq(sql`lower(${appUsers.email})`, normalized),
        eq(sql`lower(${appUsers.username})`, usernameCandidate),
      ),
    )
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  return {
    ...toPublicUser(row),
    passwordHash: row.passwordHash,
  };
}

export async function findPublicUserById(
  userId: string,
): Promise<PublicUserDto | null> {
  const rows = await db
    .select({
      id: appUsers.id,
      username: appUsers.username,
      email: appUsers.email,
      name: appUsers.name,
      role: appUsers.role,
      isActive: appUsers.isActive,
      createdAt: appUsers.createdAt,
    })
    .from(appUsers)
    .where(eq(appUsers.id, userId))
    .limit(1);

  const row = rows[0];
  return row ? toPublicUser(row) : null;
}

export async function checkUserConflict(
  username: string,
  email: string,
): Promise<"username" | "email" | null> {
  const normalizedUsername = username.trim().toLowerCase();
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await db
    .select({
      username: appUsers.username,
      email: appUsers.email,
    })
    .from(appUsers)
    .where(
      or(
        eq(sql`lower(${appUsers.username})`, normalizedUsername),
        eq(sql`lower(${appUsers.email})`, normalizedEmail),
      ),
    )
    .limit(2);

  for (const row of existing) {
    if (row.email.toLowerCase() === normalizedEmail) return "email";
    if (row.username.toLowerCase() === normalizedUsername) return "username";
  }

  return null;
}

export async function createUserAccount(input: {
  username: string;
  email: string;
  name: string;
  passwordHash: string;
  role?: UserRole;
}): Promise<PublicUserDto> {
  const normalizedUsername = input.username.trim().toLowerCase();
  const normalizedEmail = input.email.trim().toLowerCase();
  const normalizedName = input.name.trim();
  const role: UserRole = input.role === "admin" ? "admin" : "user";

  return db.transaction(async (tx) => {
    const inserted = await tx
      .insert(appUsers)
      .values({
        username: normalizedUsername,
        email: normalizedEmail,
        name: normalizedName,
        passwordHash: input.passwordHash,
        role,
      })
      .returning({
        id: appUsers.id,
        username: appUsers.username,
        email: appUsers.email,
        name: appUsers.name,
        role: appUsers.role,
        isActive: appUsers.isActive,
        createdAt: appUsers.createdAt,
      });

    const user = inserted[0];
    if (!user) {
      throw new Error("Failed to create user record.");
    }

    await tx
      .insert(appPreferences)
      .values({
        userId: user.id,
        defaultState: null,
        defaultPropertyType: "houses",
        theme: "light",
      })
      .onConflictDoNothing();

    return toPublicUser(user);
  });
}

export async function getUserPreferences(
  userId: string,
): Promise<UserPreferencesDto> {
  const rows = await db
    .select()
    .from(appPreferences)
    .where(eq(appPreferences.userId, userId))
    .limit(1);

  const row = rows[0];
  if (!row) {
    return {
      defaultState: null,
      defaultPropertyType: "houses",
      theme: "light",
      updatedAt: new Date(),
    };
  }

  return {
    defaultState: row.defaultState ?? null,
    defaultPropertyType:
      row.defaultPropertyType === "units" ? "units" : "houses",
    theme: row.theme === "dark" ? "dark" : "light",
    updatedAt: row.updatedAt,
  };
}

export async function upsertUserPreferences(
  userId: string,
  patch: {
    defaultState?: string | null;
    defaultPropertyType?: "houses" | "units";
    theme?: "light" | "dark";
  },
): Promise<UserPreferencesDto> {
  const current = await getUserPreferences(userId);
  const nextState =
    patch.defaultState !== undefined ? patch.defaultState : current.defaultState;
  const nextPropertyType =
    patch.defaultPropertyType ?? current.defaultPropertyType;
  const nextTheme = patch.theme ?? current.theme;
  const now = new Date();

  const rows = await db
    .insert(appPreferences)
    .values({
      userId,
      defaultState: nextState,
      defaultPropertyType: nextPropertyType,
      theme: nextTheme,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: appPreferences.userId,
      set: {
        defaultState: nextState,
        defaultPropertyType: nextPropertyType,
        theme: nextTheme,
        updatedAt: now,
      },
    })
    .returning();

  const updated = rows[0];
  return {
    defaultState: updated?.defaultState ?? nextState,
    defaultPropertyType:
      updated?.defaultPropertyType === "units" ? "units" : "houses",
    theme: updated?.theme === "dark" ? "dark" : "light",
    updatedAt: updated?.updatedAt ?? now,
  };
}
