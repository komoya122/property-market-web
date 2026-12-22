import { createHash, createHmac, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { appSessions, appUsers } from "@/lib/db/schema";
import { env } from "@/lib/env";

export const SESSION_COOKIE_NAME = "pm_session";
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export type UserRole = "user" | "admin";

export interface AuthenticatedUser {
  id: string;
  username: string;
  email: string;
  name: string;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
}

export function hashSessionToken(rawToken: string): string {
  if (env.AUTH_SECRET) {
    return createHmac("sha256", env.AUTH_SECRET).update(rawToken).digest("hex");
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET is required in production.");
  }
  return createHash("sha256").update(rawToken).digest("hex");
}

function parseCookieHeader(
  cookieHeader: string | null,
  cookieName: string,
): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const eqIdx = pair.indexOf("=");
    if (eqIdx === -1) continue;
    const name = pair.slice(0, eqIdx).trim();
    if (name === cookieName) {
      const value = pair.slice(eqIdx + 1).trim();
      return value ? decodeURIComponent(value) : null;
    }
  }
  return null;
}

export async function extractSessionToken(
  request?: Request,
): Promise<string | null> {
  if (request) {
    const fromHeader = parseCookieHeader(
      request.headers.get("cookie"),
      SESSION_COOKIE_NAME,
    );
    if (fromHeader) return fromHeader;
  }

  try {
    const cookieStore = await cookies();
    return cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
  } catch {
    return null;
  }
}

export async function createSession(params: {
  userId: string;
  userAgent?: string | null;
  ipAddress?: string | null;
}): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = randomBytes(32).toString("hex");
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.insert(appSessions).values({
    userId: params.userId,
    tokenHash,
    userAgent: params.userAgent?.slice(0, 255) ?? null,
    ipAddress: params.ipAddress?.slice(0, 45) ?? null,
    expiresAt,
  });

  return { rawToken, expiresAt };
}

export async function revokeSession(rawToken: string): Promise<void> {
  const tokenHash = hashSessionToken(rawToken);
  await db.delete(appSessions).where(eq(appSessions.tokenHash, tokenHash));
}

export async function revokeAllUserSessions(userId: string): Promise<void> {
  await db.delete(appSessions).where(eq(appSessions.userId, userId));
}

export async function getSessionUser(
  request?: Request,
): Promise<AuthenticatedUser | null> {
  const rawToken = await extractSessionToken(request);
  if (!rawToken) return null;

  const tokenHash = hashSessionToken(rawToken);
  const now = new Date();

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
    .from(appSessions)
    .innerJoin(appUsers, eq(appSessions.userId, appUsers.id))
    .where(
      and(
        eq(appSessions.tokenHash, tokenHash),
        gt(appSessions.expiresAt, now),
        eq(appUsers.isActive, true),
      ),
    )
    .limit(1);

  const row = rows[0];
  if (!row) return null;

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

export async function requireAuth(
  request?: Request,
  extraHeaders?: Record<string, string>,
): Promise<
  | { user: AuthenticatedUser; errorResponse: null }
  | { user: null; errorResponse: NextResponse }
> {
  const user = await getSessionUser(request);
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Authentication required." },
        { status: 401, headers: extraHeaders },
      ),
    };
  }
  return { user, errorResponse: null };
}

export async function requireAdmin(
  request?: Request,
  extraHeaders?: Record<string, string>,
): Promise<
  | { user: AuthenticatedUser; errorResponse: null }
  | { user: null; errorResponse: NextResponse }
> {
  const auth = await requireAuth(request, extraHeaders);
  if (auth.errorResponse) return auth;

  if (auth.user.role !== "admin") {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Administrator access required." },
        { status: 403, headers: extraHeaders },
      ),
    };
  }

  return auth;
}

export function attachSessionCookie(
  response: NextResponse,
  rawToken: string,
  expiresAt: Date,
): void {
  response.cookies.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}
