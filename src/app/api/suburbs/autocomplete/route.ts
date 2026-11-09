import { NextRequest, NextResponse } from "next/server";
import { searchSuburbsAutocomplete } from "@/lib/db/queries/analytics";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q") || "";
    const limit = Math.min(20, Math.max(1, parseInt(searchParams.get("limit") || "10", 10)));

    const startTime = performance.now();
    const results = await searchSuburbsAutocomplete(query, limit);
    const durationMs = Math.round(performance.now() - startTime);

    return NextResponse.json(
      {
        data: results,
        meta: {
          query,
          count: results.length,
          durationMs,
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
          "Server-Timing": `search;dur=${durationMs}`,
        },
      },
    );
  } catch (error) {
    console.error("Error pada endpoint autocomplete:", error);
    return NextResponse.json(
      { error: "Gagal memproses pencarian autocomplete." },
      { status: 500 },
    );
  }
}

