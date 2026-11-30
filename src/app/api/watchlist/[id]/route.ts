import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import {
  removeWatchlistItem,
  updateWatchlistNote,
} from "@/lib/db/queries/watchlist";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  parseJsonBody,
  watchlistIdParamSchema,
  watchlistUpdateSchema,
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
    const auth = await requireAuth(request, rateHeaders);
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await params;
    const parsedId = watchlistIdParamSchema.safeParse(id);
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

    const parsedBody = watchlistUpdateSchema.safeParse(rawBody.data);
    if (!parsedBody.success) {
      return NextResponse.json(formatZodValidationError(parsedBody.error), {
        status: 400,
        headers: rateHeaders,
      });
    }

    const updated = await updateWatchlistNote(
      auth.user.id,
      parsedId.data,
      parsedBody.data.notes,
    );

    if (!updated) {
      return NextResponse.json(
        { error: "Watchlist item was not found." },
        { status: 404, headers: rateHeaders },
      );
    }

    return NextResponse.json(
      { data: { id: parsedId.data, notes: parsedBody.data.notes } },
      {
        status: 200,
        headers: {
          ...rateHeaders,
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("Error on PATCH /api/watchlist/[id] endpoint:", error);
    return NextResponse.json(
      { error: "Failed to update watchlist item." },
      { status: 500, headers: rateHeaders },
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { headers: rateHeaders, blockedResponse } = enforceRateLimit(request);
  if (blockedResponse) return blockedResponse;

  try {
    const auth = await requireAuth(request, rateHeaders);
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await params;
    const parsedId = watchlistIdParamSchema.safeParse(id);
    if (!parsedId.success) {
      return NextResponse.json(formatZodValidationError(parsedId.error), {
        status: 400,
        headers: rateHeaders,
      });
    }

    const removed = await removeWatchlistItem(auth.user.id, parsedId.data);
    if (!removed) {
      return NextResponse.json(
        { error: "Watchlist item was not found." },
        { status: 404, headers: rateHeaders },
      );
    }

    return NextResponse.json(
      { success: true },
      {
        status: 200,
        headers: {
          ...rateHeaders,
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("Error on DELETE /api/watchlist/[id] endpoint:", error);
    return NextResponse.json(
      { error: "Failed to remove watchlist item." },
      { status: 500, headers: rateHeaders },
    );
  }
}
