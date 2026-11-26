import { NextRequest, NextResponse } from "next/server";
import { getAvailableYears } from "@/lib/db/queries/analytics";
import { enforceRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { headers: rateHeaders, blockedResponse } = enforceRateLimit(request);
  if (blockedResponse) return blockedResponse;

  try {
    const years = await getAvailableYears();
    return NextResponse.json(
      { data: years },
      {
        status: 200,
        headers: {
          ...rateHeaders,
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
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
