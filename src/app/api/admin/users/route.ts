import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { listAdminUsers } from "@/lib/db/queries/admin";
import { enforceRateLimit } from "@/lib/rate-limit";
import { adminUsersQuerySchema } from "@/lib/validators/auth";
import {
  formatZodValidationError,
  searchParamsToObject,
} from "@/lib/validators/market-explorer";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { headers: rateHeaders, blockedResponse } = enforceRateLimit(request);
  if (blockedResponse) return blockedResponse;

  try {
    const auth = await requireAdmin(request, rateHeaders);
    if (auth.errorResponse) return auth.errorResponse;

    const { searchParams } = new URL(request.url);
    const parsed = adminUsersQuerySchema.safeParse(
      searchParamsToObject(searchParams),
    );

    if (!parsed.success) {
      return NextResponse.json(formatZodValidationError(parsed.error), {
        status: 400,
        headers: rateHeaders,
      });
    }

    const result = await listAdminUsers(parsed.data);

    return NextResponse.json(result, {
      status: 200,
      headers: {
        ...rateHeaders,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Error on GET /api/admin/users endpoint:", error);
    return NextResponse.json(
      { error: "Failed to retrieve user list." },
      { status: 500, headers: rateHeaders },
    );
  }
}
