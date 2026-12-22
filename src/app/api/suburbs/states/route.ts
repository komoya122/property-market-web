import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { getStateMarketSummaries } from "@/lib/db/queries/analytics";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  formatZodValidationError,
  searchParamsToObject,
  statesMarketQuerySchema,
} from "@/lib/validators/market-explorer";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { headers: rateHeaders, blockedResponse } = enforceRateLimit(request);
  if (blockedResponse) return blockedResponse;

  try {
    const auth = await requireAuth(request, rateHeaders);
    if (auth.errorResponse) return auth.errorResponse;

    const { searchParams } = new URL(request.url);
    const parsed = statesMarketQuerySchema.safeParse(
      searchParamsToObject(searchParams),
    );

    if (!parsed.success) {
      return NextResponse.json(formatZodValidationError(parsed.error), {
        status: 400,
        headers: rateHeaders,
      });
    }

    const result = await getStateMarketSummaries({
      propertyType: parsed.data.propertyType,
      year: parsed.data.year,
    });

    return NextResponse.json(result, {
      status: 200,
      headers: {
        ...rateHeaders,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Error on /api/suburbs/states endpoint:", error);
    return NextResponse.json(
      { error: "Failed to retrieve state market summaries." },
      { status: 500, headers: rateHeaders },
    );
  }
}
