import { NextRequest, NextResponse } from "next/server";
import { getLeaderboard } from "@/lib/db/queries/analytics";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  formatZodValidationError,
  leaderboardQuerySchema,
  searchParamsToObject,
} from "@/lib/validators/market-explorer";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { headers: rateHeaders, blockedResponse } = enforceRateLimit(request);
  if (blockedResponse) return blockedResponse;

  try {
    const { searchParams } = new URL(request.url);
    const parsed = leaderboardQuerySchema.safeParse(
      searchParamsToObject(searchParams),
    );

    if (!parsed.success) {
      return NextResponse.json(formatZodValidationError(parsed.error), {
        status: 400,
        headers: rateHeaders,
      });
    }

    const result = await getLeaderboard(parsed.data);

    return NextResponse.json(result, {
      status: 200,
      headers: {
        ...rateHeaders,
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    console.error("Error on /api/suburbs/leaderboard endpoint:", error);
    return NextResponse.json(
      { error: "Failed to process leaderboard data." },
      { status: 500, headers: rateHeaders },
    );
  }
}
