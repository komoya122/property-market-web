import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { getUserPreferences } from "@/lib/db/queries/auth";
import { enforceRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { headers: rateHeaders, blockedResponse } = enforceRateLimit(request);
  if (blockedResponse) return blockedResponse;

  try {
    const auth = await requireAuth(request, rateHeaders);
    if (auth.errorResponse) return auth.errorResponse;

    const preferences = await getUserPreferences(auth.user.id);

    return NextResponse.json(
      {
        user: auth.user,
        preferences,
      },
      {
        status: 200,
        headers: {
          ...rateHeaders,
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("Error on /api/auth/me endpoint:", error);
    return NextResponse.json(
      { error: "Failed to load current user session." },
      { status: 500, headers: rateHeaders },
    );
  }
}
