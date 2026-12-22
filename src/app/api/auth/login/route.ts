import { NextRequest, NextResponse } from "next/server";
import { verifyPassword } from "@/lib/auth/password";
import { attachSessionCookie, createSession } from "@/lib/auth/session";
import { findUserByEmailOrUsername } from "@/lib/db/queries/auth";
import {
  enforceKeyRateLimit,
  enforceRateLimit,
  getClientIdentifier,
} from "@/lib/rate-limit";
import { loginSchema, parseJsonBody } from "@/lib/validators/auth";
import { formatZodValidationError } from "@/lib/validators/market-explorer";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const { headers: rateHeaders, blockedResponse } = enforceRateLimit(request, {
    limit: 20,
    windowMs: 60_000,
  });
  if (blockedResponse) return blockedResponse;

  try {
    const rawBody = await parseJsonBody(request);
    if (!rawBody.ok) {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400, headers: rateHeaders },
      );
    }

    const parsed = loginSchema.safeParse(rawBody.data);
    if (!parsed.success) {
      return NextResponse.json(formatZodValidationError(parsed.error), {
        status: 400,
        headers: rateHeaders,
      });
    }

    const { blockedResponse: accountBlocked } = enforceKeyRateLimit(
      `login-id:${parsed.data.identifier}`,
      { limit: 10, windowMs: 60_000 },
    );
    if (accountBlocked) return accountBlocked;

    const record = await findUserByEmailOrUsername(parsed.data.identifier);
    if (!record) {
      return NextResponse.json(
        { error: "Invalid credentials." },
        { status: 401, headers: rateHeaders },
      );
    }

    const passwordValid = await verifyPassword(
      parsed.data.password,
      record.passwordHash,
    );
    if (!passwordValid) {
      return NextResponse.json(
        { error: "Invalid credentials." },
        { status: 401, headers: rateHeaders },
      );
    }

    if (!record.isActive) {
      return NextResponse.json(
        { error: "Account is disabled. Please contact an administrator." },
        { status: 403, headers: rateHeaders },
      );
    }

    const session = await createSession({
      userId: record.id,
      userAgent: request.headers.get("user-agent"),
      ipAddress: getClientIdentifier(request),
    });

    const user = {
      id: record.id,
      username: record.username,
      email: record.email,
      name: record.name,
      role: record.role,
      isActive: record.isActive,
      createdAt: record.createdAt,
    };

    const response = NextResponse.json(
      { user },
      {
        status: 200,
        headers: {
          ...rateHeaders,
          "Cache-Control": "no-store",
        },
      },
    );
    attachSessionCookie(response, session.rawToken, session.expiresAt);
    return response;
  } catch (error) {
    console.error("Error on /api/auth/login endpoint:", error);
    return NextResponse.json(
      { error: "Failed to authenticate user." },
      { status: 500, headers: rateHeaders },
    );
  }
}
