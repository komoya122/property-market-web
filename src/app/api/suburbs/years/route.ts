import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { getAvailableYears } from "@/lib/db/queries/analytics";
import { enforceRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { headers: rateHeaders, blockedResponse } = enforceRateLimit(request);
  if (blockedResponse) return blockedResponse;

  try {
    const auth = await requireAuth(request, rateHeaders);
    if (auth.errorResponse) return auth.errorResponse;

    const years = await getAvailableYears();
    return NextResponse.json(
      { data: years },
      {
        status: 200,
        headers: {
          ...rateHeaders,
          "Cache-Control": "private, no-store",
        },
      },
    );
  } catch (error) {
    console.error("Error on /api/suburbs/years endpoint:", error);
    return NextResponse.json(
      { data: [2026, 2025, 2024, 2023, 2022, 2021] },
      { status: 200, headers: rateHeaders },
    );
  }
}
