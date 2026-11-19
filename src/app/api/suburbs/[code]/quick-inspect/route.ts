import { NextRequest, NextResponse } from "next/server";
import { getQuickInspect } from "@/lib/db/queries/analytics";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    const { code } = await params;

    if (!code || code.trim().length === 0) {
      return NextResponse.json(
        { error: "Suburb code (sal_code_2021) parameter is required." },
        { status: 400 },
      );
    }

    const { searchParams } = new URL(request.url);
    const propertyType = searchParams.get("property_type") || undefined;
    const yearParam = searchParams.get("year");
    const year = yearParam ? parseInt(yearParam, 10) : undefined;

    const data = await getQuickInspect(code.trim(), { propertyType, year });

    if (!data) {
      return NextResponse.json(
        { error: `Suburb data with code ${code} was not found.` },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { data },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600",
        },
      },
    );
  } catch (error) {
    console.error("Error on quick-inspect endpoint:", error);
    return NextResponse.json(
      { error: "Failed to retrieve suburb market profile." },
      { status: 500 },
    );
  }
}

