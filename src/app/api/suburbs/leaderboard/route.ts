import { NextRequest, NextResponse } from "next/server";
import { getLeaderboard, LeaderboardParams } from "@/lib/db/queries/analytics";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const state = searchParams.get("state") || undefined;
    const propertyType = (searchParams.get("property_type") as LeaderboardParams["propertyType"]) || "houses";
    const yearParam = searchParams.get("year");
    const year = yearParam && !isNaN(parseInt(yearParam, 10)) ? parseInt(yearParam, 10) : undefined;
    const sortBy = (searchParams.get("sort_by") as LeaderboardParams["sortBy"]) || "median_price";
    const sortOrder = (searchParams.get("sort_order") as LeaderboardParams["sortOrder"]) || "desc";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(10_000, Math.max(1, parseInt(searchParams.get("limit") || "50", 10)));

    const result = await getLeaderboard({
      state,
      propertyType,
      year,
      sortBy,
      sortOrder,
      page,
      limit,
    });

    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    console.error("Error pada endpoint /api/suburbs/leaderboard:", error);
    return NextResponse.json(
      { error: "Gagal memproses data leaderboard." },
      { status: 500 },
    );
  }
}
