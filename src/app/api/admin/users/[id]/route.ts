import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { updateAdminUser } from "@/lib/db/queries/admin";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  adminUserIdParamSchema,
  adminUserPatchSchema,
  parseJsonBody,
} from "@/lib/validators/auth";
import { formatZodValidationError } from "@/lib/validators/market-explorer";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { headers: rateHeaders, blockedResponse } = enforceRateLimit(request);
  if (blockedResponse) return blockedResponse;

  try {
    const auth = await requireAdmin(request, rateHeaders);
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await params;
    const parsedId = adminUserIdParamSchema.safeParse(id);
    if (!parsedId.success) {
      return NextResponse.json(formatZodValidationError(parsedId.error), {
        status: 400,
        headers: rateHeaders,
      });
    }

    const rawBody = await parseJsonBody(request);
    if (!rawBody.ok) {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400, headers: rateHeaders },
      );
    }

    const parsedBody = adminUserPatchSchema.safeParse(rawBody.data);
    if (!parsedBody.success) {
      return NextResponse.json(formatZodValidationError(parsedBody.error), {
        status: 400,
        headers: rateHeaders,
      });
    }

    const result = await updateAdminUser(
      parsedId.data,
      auth.user.id,
      parsedBody.data,
    );

    if (result.status === "self_lockout_forbidden") {
      return NextResponse.json(
        {
          error:
            "Administrators cannot demote or deactivate their own account.",
        },
        { status: 400, headers: rateHeaders },
      );
    }

    if (result.status === "not_found") {
      return NextResponse.json(
        { error: "Target user account was not found." },
        { status: 404, headers: rateHeaders },
      );
    }

    return NextResponse.json(
      { user: result.user },
      {
        status: 200,
        headers: {
          ...rateHeaders,
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("Error on PATCH /api/admin/users/[id] endpoint:", error);
    return NextResponse.json(
      { error: "Failed to update user account." },
      { status: 500, headers: rateHeaders },
    );
  }
}
