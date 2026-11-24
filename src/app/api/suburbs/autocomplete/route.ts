import { NextRequest, NextResponse } from "next/server";
import { searchSuburbsAutocomplete } from "@/lib/db/queries/analytics";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  autocompleteQuerySchema,
  formatZodValidationError,
  searchParamsToObject,
} from "@/lib/validators/market-explorer";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { headers: rateHeaders, blockedResponse } = enforceRateLimit(request);
  if (blockedResponse) return blockedResponse;

  try {
    const { searchParams } = new URL(request.url);
    const parsed = autocompleteQuerySchema.safeParse(
      searchParamsToObject(searchParams),
    );

    if (!parsed.success) {
      return NextResponse.json(formatZodValidationError(parsed.error), {
        status: 400,
        headers: rateHeaders,
      });
    }

    const startTime = performance.now();
    const results = await searchSuburbsAutocomplete(
      parsed.data.query,
      parsed.data.limit,
      parsed.data.state,
    );
    const durationMs = Math.round(performance.now() - startTime);

    return NextResponse.json(
      {
        data: results,
        meta: {
          query: parsed.data.query,
          count: results.length,
          durationMs,
        },
      },
      {
        status: 200,
        headers: {
          ...rateHeaders,
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
          "Server-Timing": `search;dur=${durationMs}`,
        },
      },
    );
  } catch (error) {
    console.error("Error on autocomplete endpoint:", error);
    return NextResponse.json(
      { error: "Failed to process autocomplete search." },
      { status: 500, headers: rateHeaders },
    );
  }
}
