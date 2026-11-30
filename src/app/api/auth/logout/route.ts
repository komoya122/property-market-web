import { NextRequest, NextResponse } from "next/server";
import {
  clearSessionCookie,
  extractSessionToken,
  revokeSession,
} from "@/lib/auth/session";
import { enforceRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const { headers: rateHeaders, blockedResponse } = enforceRateLimit(request);
  if (blockedResponse) return blockedResponse;

  try {
    const rawToken = await extractSessionToken(request);
    if (rawToken) {
      await revokeSession(rawToken);
    }

    const response = NextResponse.json(
      { success: true },
      {
        status: 200,
        headers: {
          ...rateHeaders,
          "Cache-Control": "no-store",
        },
      },
    );
    clearSessionCookie(response);
    return response;
  } catch (error) {
    console.error("Error on /api/auth/logout endpoint:", error);
    return NextResponse.json(
      { error: "Failed to sign out." },
      { status: 500, headers: rateHeaders },
    );
  }
}
