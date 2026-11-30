import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  appWatchlistSuburbs,
  dimSuburb,
  factPropertySales,
  factSeifaIndexes,
} from "@/lib/db/schema";

export interface WatchlistItemDto {
  id: number;
  salCode2021: string;
  suburbName: string;
  stateCode: string;
  stateName: string;
  postcode: string | null;
  notes: string | null;
  createdAt: Date;
  marketSummary: {
    housesMedianPrice: number | null;
    unitsMedianPrice: number | null;
    yoyChange: number | null;
    irsadDecile: number | null;
    dataStatus: string;
  };
}

export async function listUserWatchlist(
  userId: string,
): Promise<WatchlistItemDto[]> {
  const rows = await db
    .select({
      id: appWatchlistSuburbs.id,
      salCode2021: dimSuburb.salCode2021,
      suburbName: dimSuburb.suburbName,
      stateCode: dimSuburb.stateCode,
      stateName: dimSuburb.stateName,
      postcode: dimSuburb.postcode,
      notes: appWatchlistSuburbs.notes,
      createdAt: appWatchlistSuburbs.createdAt,
      irsadDecile: factSeifaIndexes.irsadDecile,
    })
    .from(appWatchlistSuburbs)
    .innerJoin(
      dimSuburb,
      eq(appWatchlistSuburbs.salCode2021, dimSuburb.salCode2021),
    )
    .leftJoin(
      factSeifaIndexes,
      eq(dimSuburb.salCode2021, factSeifaIndexes.salCode2021),
    )
    .where(eq(appWatchlistSuburbs.userId, userId))
    .orderBy(desc(appWatchlistSuburbs.createdAt));

  if (rows.length === 0) return [];

  const salCodes = rows.map((row) => row.salCode2021);
  const salesRows = await db
    .select({
      salCode2021: factPropertySales.salCode2021,
      propertyType: factPropertySales.propertyType,
      periodYear: factPropertySales.periodYear,
      medianPrice: factPropertySales.medianPrice,
      priceChange12mPct: factPropertySales.priceChange12mPct,
      dataStatus: factPropertySales.dataStatus,
    })
    .from(factPropertySales)
    .where(inArray(factPropertySales.salCode2021, salCodes))
    .orderBy(desc(factPropertySales.periodYear));

  const latestBySalAndType = new Map<
    string,
    {
      medianPrice: number | null;
      yoyChange: number | null;
      dataStatus: string;
    }
  >();

  for (const sale of salesRows) {
    const typeKey = sale.propertyType.toLowerCase();
    const mapKey = `${sale.salCode2021}:${typeKey}`;
    if (latestBySalAndType.has(mapKey)) continue;

    const isPublished = sale.dataStatus !== "not_published";
    latestBySalAndType.set(mapKey, {
      medianPrice:
        isPublished && sale.medianPrice != null
          ? Number(sale.medianPrice)
          : null,
      yoyChange:
        isPublished && sale.priceChange12mPct != null
          ? Number(sale.priceChange12mPct)
          : null,
      dataStatus: sale.dataStatus,
    });
  }

  return rows.map((row) => {
    const houses = latestBySalAndType.get(`${row.salCode2021}:houses`);
    const units = latestBySalAndType.get(`${row.salCode2021}:units`);
    return {
      id: row.id,
      salCode2021: row.salCode2021,
      suburbName: row.suburbName,
      stateCode: row.stateCode,
      stateName: row.stateName,
      postcode: row.postcode ?? null,
      notes: row.notes ?? null,
      createdAt: row.createdAt,
      marketSummary: {
        housesMedianPrice: houses?.medianPrice ?? null,
        unitsMedianPrice: units?.medianPrice ?? null,
        yoyChange: houses?.yoyChange ?? units?.yoyChange ?? null,
        irsadDecile: row.irsadDecile ?? null,
        dataStatus: houses?.dataStatus ?? units?.dataStatus ?? "not_published",
      },
    };
  });
}

export async function addSuburbToWatchlist(
  userId: string,
  salCode2021: string,
  notes?: string | null,
): Promise<
  | { status: "suburb_not_found" }
  | { status: "already_exists" }
  | { status: "created"; id: number }
> {
  const suburbRows = await db
    .select({ salCode2021: dimSuburb.salCode2021 })
    .from(dimSuburb)
    .where(eq(dimSuburb.salCode2021, salCode2021))
    .limit(1);

  if (!suburbRows[0]) {
    return { status: "suburb_not_found" };
  }

  const inserted = await db
    .insert(appWatchlistSuburbs)
    .values({
      userId,
      salCode2021,
      notes: notes ?? null,
    })
    .onConflictDoNothing({
      target: [appWatchlistSuburbs.userId, appWatchlistSuburbs.salCode2021],
    })
    .returning({ id: appWatchlistSuburbs.id });

  const row = inserted[0];
  if (!row) {
    return { status: "already_exists" };
  }

  return { status: "created", id: row.id };
}

export async function updateWatchlistNote(
  userId: string,
  watchlistId: number,
  notes: string | null,
): Promise<boolean> {
  const updated = await db
    .update(appWatchlistSuburbs)
    .set({ notes })
    .where(
      and(
        eq(appWatchlistSuburbs.id, watchlistId),
        eq(appWatchlistSuburbs.userId, userId),
      ),
    )
    .returning({ id: appWatchlistSuburbs.id });

  return updated.length > 0;
}

export async function removeWatchlistItem(
  userId: string,
  watchlistId: number,
): Promise<boolean> {
  const deleted = await db
    .delete(appWatchlistSuburbs)
    .where(
      and(
        eq(appWatchlistSuburbs.id, watchlistId),
        eq(appWatchlistSuburbs.userId, userId),
      ),
    )
    .returning({ id: appWatchlistSuburbs.id });

  return deleted.length > 0;
}

export async function countUserWatchlist(userId: string): Promise<number> {
  const result = await db
    .select({ count: sql<number>`count(*)` })
    .from(appWatchlistSuburbs)
    .where(eq(appWatchlistSuburbs.userId, userId));
  return Number(result[0]?.count ?? 0);
}
