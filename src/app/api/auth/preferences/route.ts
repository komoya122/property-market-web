import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { upsertUserPreferences } from "@/lib/db/queries/auth";
import { enforceRateLimit } from "@/lib/rate-limit";
import { parseJsonBody, preferencesUpdateSchema } from "@/lib/validators/auth";
import { formatZodValidationError } from "@/lib/validators/market-explorer";

export const dynamic = "force-dynamic";

export async function PATCH(request: NextRequest) {
  const { headers: rateHeaders, blockedResponse } = enforceRateLimit(request);
  if (blockedResponse) return blockedResponse;

  try {
    const auth = await requireAuth(request, rateHeaders);
    if (auth.errorResponse) return auth.errorResponse;

    const rawBody = await parseJsonBody(request);
    if (!rawBody.ok) {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400, headers: rateHeaders },
      );
    }

    const parsed = preferencesUpdateSchema.safeParse(rawBody.data);
    if (!parsed.success) {
      return NextResponse.json(formatZodValidationError(parsed.error), {
        status: 400,
        headers: rateHeaders,
      });
    }

    const preferences = await upsertUserPreferences(auth.user.id, parsed.data);

    return NextResponse.json(
      { preferences },
      {
        status: 200,
        headers: {
          ...rateHeaders,
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("Error on /api/auth/preferences endpoint:", error);
    return NextResponse.json(
      { error: "Failed to update user preferences." },
      { status: 500, headers: rateHeaders },
    );
  }
}
