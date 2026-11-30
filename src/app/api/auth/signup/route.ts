import { NextRequest, NextResponse } from "next/server";
import { hashPassword } from "@/lib/auth/password";
import { attachSessionCookie, createSession } from "@/lib/auth/session";
import {
  checkUserConflict,
  createUserAccount,
} from "@/lib/db/queries/auth";
import { enforceRateLimit, getClientIdentifier } from "@/lib/rate-limit";
import { parseJsonBody, signupSchema } from "@/lib/validators/auth";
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

    const parsed = signupSchema.safeParse(rawBody.data);
    if (!parsed.success) {
      return NextResponse.json(formatZodValidationError(parsed.error), {
        status: 400,
        headers: rateHeaders,
      });
    }

    const conflict = await checkUserConflict(
      parsed.data.username,
      parsed.data.email,
    );
    if (conflict === "email") {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409, headers: rateHeaders },
      );
    }
    if (conflict === "username") {
      return NextResponse.json(
        { error: "This username is already taken." },
        { status: 409, headers: rateHeaders },
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await createUserAccount({
      username: parsed.data.username,
      email: parsed.data.email,
      name: parsed.data.name,
      passwordHash,
      role: "user",
    });

    const session = await createSession({
      userId: user.id,
      userAgent: request.headers.get("user-agent"),
      ipAddress: getClientIdentifier(request),
    });

    const response = NextResponse.json(
      { user },
      {
        status: 201,
        headers: {
          ...rateHeaders,
          "Cache-Control": "no-store",
        },
      },
    );
    attachSessionCookie(response, session.rawToken, session.expiresAt);
    return response;
  } catch (error) {
    console.error("Error on /api/auth/signup endpoint:", error);
    return NextResponse.json(
      { error: "Failed to create user account." },
      { status: 500, headers: rateHeaders },
    );
  }
}
