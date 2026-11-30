import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import {
  addSuburbToWatchlist,
  listUserWatchlist,
} from "@/lib/db/queries/watchlist";
import { enforceRateLimit } from "@/lib/rate-limit";
import { parseJsonBody, watchlistCreateSchema } from "@/lib/validators/auth";
import { formatZodValidationError } from "@/lib/validators/market-explorer";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { headers: rateHeaders, blockedResponse } = enforceRateLimit(request);
  if (blockedResponse) return blockedResponse;

  try {
    const auth = await requireAuth(request, rateHeaders);
    if (auth.errorResponse) return auth.errorResponse;

    const items = await listUserWatchlist(auth.user.id);

    return NextResponse.json(
      { data: items },
      {
        status: 200,
        headers: {
          ...rateHeaders,
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("Error on GET /api/watchlist endpoint:", error);
    return NextResponse.json(
      { error: "Failed to retrieve watchlist." },
      { status: 500, headers: rateHeaders },
    );
  }
}

export async function POST(request: NextRequest) {
  const { headers: rateHeaders, blockedResponse } = enforceRateLimit(request);
  if (blockedResponse) return blockedResponse;

  try {
    const auth = await requireAuth(request, rateHeaders);
    if (auth.errorResponse) return auth.errorResponse;

    const rawBody = await parseJsonBody(request);
    if (!rawBody.ok) {
      return NextResponse.json(
        { error: "Invalid JSON request body." },
        { status: 400, headers: rateHeaders },
      );
    }

    const parsed = watchlistCreateSchema.safeParse(rawBody.data);
    if (!parsed.success) {
      return NextResponse.json(formatZodValidationError(parsed.error), {
        status: 400,
        headers: rateHeaders,
      });
    }

    const outcome = await addSuburbToWatchlist(
      auth.user.id,
      parsed.data.salCode2021,
      parsed.data.notes ?? null,
    );

    if (outcome.status === "suburb_not_found") {
      return NextResponse.json(
        { error: `Suburb with code ${parsed.data.salCode2021} was not found.` },
        { status: 404, headers: rateHeaders },
      );
    }

    if (outcome.status === "already_exists") {
      return NextResponse.json(
        { error: "Suburb is already in your watchlist." },
        { status: 409, headers: rateHeaders },
      );
    }

    return NextResponse.json(
      {
        data: {
          id: outcome.id,
          salCode2021: parsed.data.salCode2021,
          notes: parsed.data.notes ?? null,
        },
      },
      {
        status: 201,
        headers: {
          ...rateHeaders,
          "Cache-Control": "no-store",
        },
      },
    );
  } catch (error) {
    console.error("Error on POST /api/watchlist endpoint:", error);
    return NextResponse.json(
      { error: "Failed to add suburb to watchlist." },
      { status: 500, headers: rateHeaders },
    );
  }
}
