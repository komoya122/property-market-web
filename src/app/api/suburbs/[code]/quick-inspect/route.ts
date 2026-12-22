import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { getQuickInspect } from "@/lib/db/queries/analytics";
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
  const { headers: rateHeaders, blockedResponse } = enforceRateLimit(request);
  if (blockedResponse) return blockedResponse;

  try {
    const auth = await requireAuth(request, rateHeaders);
    if (auth.errorResponse) return auth.errorResponse;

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

    const data = await getQuickInspect(parsedCode.data, {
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
          "Cache-Control": "private, no-store",
        },
      },
    );
  } catch (error) {
    console.error("Error on quick-inspect endpoint:", error);
    return NextResponse.json(
      { error: "Failed to retrieve suburb market profile." },
      { status: 500, headers: rateHeaders },
    );
  }
}
