import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { getStateHistoricalTrends } from "@/lib/db/queries/analytics";
import { enforceRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { headers: rateHeaders, blockedResponse } = enforceRateLimit(request);
  if (blockedResponse) return blockedResponse;

  try {
    const auth = await requireAuth(request, rateHeaders);
    if (auth.errorResponse) return auth.errorResponse;

    const { searchParams } = new URL(request.url);
    const rawType = searchParams.get("property_type") ?? "houses";
    const propertyType = rawType.toLowerCase() === "units" ? "units" : "houses";

    const data = await getStateHistoricalTrends({ propertyType });

    return NextResponse.json(
      {
        data,
        meta: {
          propertyType,
          yearsCount: data.length,
        },
      },
      {
        status: 200,
        headers: {
          ...rateHeaders,
          "Cache-Control": "private, no-store",
        },
      },
    );
  } catch (error) {
    console.error("Error on /api/suburbs/states/trends endpoint:", error);
    return NextResponse.json(
      { error: "Failed to retrieve state historical trends." },
      { status: 500, headers: rateHeaders },
    );
  }
}
