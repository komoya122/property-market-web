import { NextResponse } from "next/server";
import { getAvailableYears } from "@/lib/db/queries/analytics";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const years = await getAvailableYears();
    return NextResponse.json(
      { data: years },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        },
      },
    );
  } catch (error) {
    console.error("Error on /api/suburbs/years endpoint:", error);
    return NextResponse.json(
      { data: [2026, 2025, 2024, 2023, 2022, 2021, 2020] },
      { status: 200 },
    );
  }
}
