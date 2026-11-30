import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { getAdminOverview } from "@/lib/db/queries/admin";
import { enforceRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { headers: rateHeaders, blockedResponse } = enforceRateLimit(request);
  if (blockedResponse) return blockedResponse;

  try {
    const auth = await requireAdmin(request, rateHeaders);
    if (auth.errorResponse) return auth.errorResponse;

    const overview = await getAdminOverview();

    return NextResponse.json(
      { data: overview },
      {
        status: 200,
        headers: {
          ...rateHeaders,
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("Error on GET /api/admin/overview endpoint:", error);
    return NextResponse.json(
      { error: "Failed to retrieve admin overview." },
      { status: 500, headers: rateHeaders },
    );
  }
}
