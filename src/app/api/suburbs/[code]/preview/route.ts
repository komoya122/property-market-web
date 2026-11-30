import { NextRequest, NextResponse } from "next/server";
import { getSuburbPreview } from "@/lib/db/queries/analytics";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  formatZodValidationError,
  quickInspectQuerySchema,
  salCodeParamSchema,
  searchParamsToObject,
} from "@/lib/validators/market-explorer";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> },
) {
  const { headers: rateHeaders, blockedResponse } = enforceRateLimit(request, {
    limit: 60,
    windowMs: 60_000,
  });
  if (blockedResponse) return blockedResponse;

  try {
    const { code } = await params;
    const parsedCode = salCodeParamSchema.safeParse(code);

    if (!parsedCode.success) {
      return NextResponse.json(formatZodValidationError(parsedCode.error), {
        status: 400,
        headers: rateHeaders,
      });
    }

    const { searchParams } = new URL(request.url);
    const parsedQuery = quickInspectQuerySchema.safeParse(
      searchParamsToObject(searchParams),
    );

    if (!parsedQuery.success) {
      return NextResponse.json(formatZodValidationError(parsedQuery.error), {
        status: 400,
        headers: rateHeaders,
      });
    }

    const data = await getSuburbPreview(parsedCode.data, {
      propertyType: parsedQuery.data.propertyType,
      year: parsedQuery.data.year,
    });

    if (!data) {
      return NextResponse.json(
        { error: `Suburb data with code ${parsedCode.data} was not found.` },
        { status: 404, headers: rateHeaders },
      );
    }

    return NextResponse.json(
      { data },
      {
        status: 200,
        headers: {
          ...rateHeaders,
          "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600",
        },
      },
    );
  } catch (error) {
    console.error("Error on /api/suburbs/[code]/preview endpoint:", error);
    return NextResponse.json(
      { error: "Failed to retrieve suburb preview." },
      { status: 500, headers: rateHeaders },
    );
  }
}
