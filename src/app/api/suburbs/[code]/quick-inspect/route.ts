import { NextRequest, NextResponse } from "next/server";
import { getQuickInspect } from "@/lib/db/queries/analytics";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ code: string }> },
) {
  try {
    const { code } = await params;

    if (!code || code.trim().length === 0) {
      return NextResponse.json(
        { error: "Parameter kode suburb (sal_code_2021) wajib disertakan." },
        { status: 400 },
      );
    }

    const data = await getQuickInspect(code.trim());

    if (!data) {
      return NextResponse.json(
        { error: `Data suburb dengan kode ${code} tidak ditemukan.` },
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
    console.error("Error pada endpoint quick-inspect:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data profil terpadu suburb." },
      { status: 500 },
    );
  }
}

