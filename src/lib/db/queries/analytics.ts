import {
  eq,
  and,
  sql,
  desc,
  or,
  ilike,
  gte,
  lte,
  isNull,
  isNotNull,
  asc,
  type SQL,
} from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  dimSuburb,
  factPropertySales,
  factSeifaIndexes,
  factCensusDemographics,
  factSchoolsAcara,
  factCrimeStats,
  factMacroCashRate,
  geoSuburbPolygon,
} from "@/lib/db/schema";
import { calculateCompositeScores } from "@/lib/geo/compositeScore";
import { computeAustralianStateStats } from "@/lib/geo/stateStats";
import type { AustraliaState, SuburbLeaderboardItem } from "@/types/market";

export type DataQualityLevel = "complete" | "partial" | "limited";
export type DataQualityLabel = "Lengkap" | "Sebagian" | "Terbatas";

export interface DataQualityInfo {
  level: DataQualityLevel;
  label: DataQualityLabel;
  availableInputs: number;
  totalInputs: number;
}

export interface LeaderboardParams {
  state?: string;
  propertyType?: "houses" | "units" | "Houses" | "Units";
  year?: number;
  sortBy?:
    | "median_price"
    | "yoy_change"
    | "sales_volume"
    | "seifa_decile"
    | "gross_yield"
    | "composite_score";
  sortOrder?: "asc" | "desc";
  page?: number;
  limit?: number;
  query?: string;
  suburbs?: string[];
  maxMedianPrice?: number;
  minSeifaDecile?: number;
  observedOnly?: boolean;
  minInputs?: number;
}

export interface LeaderboardItemDto {
  rank: number;
  salCode2021: string;
  suburb: string;
  state: string;
  postcode?: string | null;
  propertyType: string;
  medianPrice: number | null;
  medianRent: number | null;
  grossYield: number | null;
  yoyChange: number | null;
  salesVolume: number | null;
  seifaDecile: number | null;
  compositeScore?: number | null;
  dataStatus: string;
  dataQuality?: DataQualityInfo;
  colorHex: string;
  coordinates: {
    lat: number | null;
    lon: number | null;
  };
}

export interface LeaderboardResponse {
  data: LeaderboardItemDto[];
  pagination: {
    currentPage: number;
    limit: number;
    totalItems: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export interface QuickInspectDto {
  identity: {
    salCode2021: string;
    suburbName: string;
    stateCode: string;
    stateName: string;
    postcode: string | null;
    areaSqkm: number | null;
    coordinates: {
      lat: number | null;
      lon: number | null;
    };
    boundingBox: string | null;
  };
  marketProfile: {
    propertyType: string;
    medianPrice: number | null;
    secondaryMedianPrice?: number | null;
    medianRent: number | null;
    grossYield: number | null;
    salesVolume: number | null;
    priceChange12mPct: number | null;
    vacancyRate: number | null;
    dataSource: string | null;
    dataStatus: string;
  };
  seifa: {
    irsadScore: number | null;
    irsadDecile: number | null;
    irsdScore: number | null;
    irsdDecile: number | null;
    ierScore: number | null;
    ierDecile: number | null;
    ieoScore: number | null;
    ieoDecile: number | null;
  } | null;
  demographics: {
    usualResidentPop: number | null;
    medianAge: number | null;
    medianTotHhdIncWeekly: number | null;
    medianMortgageRepayMonthly: number | null;
    medianRentWeekly: number | null;
    avgHouseholdSize: number | null;
    composition: {
      pctSeparateHouse: number | null;
      pctTownhouse: number | null;
      pctApartment: number | null;
    };
    tenure: {
      pctOwnedOutright: number | null;
      pctMortgaged: number | null;
      pctRented: number | null;
    };
  } | null;
  schools: {
    totalSchools: number;
    averageIcseaScore: number | null;
    nearestEliteSchool: string | null;
    items: Array<{
      schoolId: string;
      schoolName: string;
      schoolSector: string | null;
      schoolType: string | null;
      icseaScore: number | null;
      totalEnrolments: number | null;
      distanceKm?: number | null;
    }>;
  };
  crime: {
    financialYear: string | null;
    incidentCount: number | null;
    ratePer1kPop: number | null;
    ratePer100kPop: number | null;
    policeAgency: string | null;
    offenceGroup: string | null;
    isStateFallback?: boolean;
    stateAvgTotal?: number | null;
    categories?: Array<{
      label: string;
      value: number;
      stateAvg: number;
    }>;
  } | null;
  salesHistory?: Array<{
    year: number;
    medianPrice: number;
    grossYield: number | null;
  }>;
  stateBenchmarkHistory?: Array<{
    year: number;
    medianPrice: number;
  }>;
  dataQuality?: DataQualityInfo;
  disclaimer: string;
}

export interface AutocompleteItemDto {
  salCode2021: string;
  suburbName: string;
  stateCode: string;
  stateName: string;
  postcode: string | null;
  centroidLat: number | null;
  centroidLon: number | null;
}

export interface MacroCashRateDto {
  yearMonth: string;
  cashRateTarget: number | null;
  mortgageOwnerVariableNew: number | null;
  mortgageOwnerFixedNew: number | null;
  mortgageInvestorVariableNew: number | null;
  bankLendingSpread: number | null;
}

export interface StateMarketSummaryDto {
  code: Exclude<AustraliaState, "All Australia">;
  name: string;
  rank: number;
  compositeScore: number;
  medianPrice: number;
  yoyChange: number | null;
  irsadDecile: number;
  suburbCount: number;
  totalSuburbs: number;
  notPublishedCount: number;
  dataQuality: DataQualityLevel;
  featuredSuburb: {
    salCode2021: string;
    suburb: string;
    medianPrice: number | null;
    yoyChange: number | null;
    seifaDecile: number | null;
    rank: number;
  } | null;
}

export interface StateMarketSummariesResponse {
  data: StateMarketSummaryDto[];
  macro: MacroCashRateDto | null;
  meta: {
    propertyType: "houses" | "units";
    year: number | null;
  };
}

const STATUTORY_DISCLAIMER =
  "Sample data · indicative only, not a valuation · sources per card (i)";

interface StateCrimeBenchmark {
  financialYear: string;
  policeAgency: string;
  byGroup: Record<string, number>;
}

/**
 * Official state-level recorded crime rates per 1,000 usual resident population
 * derived from `data/crime/by_state/crime_*_normalized.csv` and ABS 2021 census.
 * Used as a transparent state benchmark when a police agency does not publish
 * suburb-level statistics (e.g. WA, TAS, NT, and regional QLD divisions).
 */
const STATE_CRIME_BENCHMARKS: Record<string, StateCrimeBenchmark> = {
  ACT: {
    financialYear: "2024-25",
    policeAgency: "ACT Policing",
    byGroup: {
      "Assault and Violent Acts": 8.2,
      "Burglary / Break and Enter": 3.8,
      "Motor Vehicle Theft": 2.0,
      "Property Damage and Arson": 6.9,
      "Drug Offences": 0.0,
      "Theft and Related Offences": 14.8,
    },
  },
  NSW: {
    financialYear: "2024-25",
    policeAgency: "NSW BOCSAR",
    byGroup: {
      "Assault and Violent Acts": 10.7,
      "Burglary / Break and Enter": 3.3,
      "Motor Vehicle Theft": 5.0,
      "Property Damage and Arson": 6.4,
      "Drug Offences": 4.7,
      "Theft and Related Offences": 14.4,
    },
  },
  NT: {
    financialYear: "2024-25",
    policeAgency: "NT Police",
    byGroup: {
      "Assault and Violent Acts": 17.7,
      "Burglary / Break and Enter": 21.7,
      "Motor Vehicle Theft": 3.5,
      "Property Damage and Arson": 44.1,
      "Drug Offences": 0.0,
      "Theft and Related Offences": 39.2,
    },
  },
  QLD: {
    financialYear: "2024-25",
    policeAgency: "Queensland Police Service",
    byGroup: {
      "Assault and Violent Acts": 12.7,
      "Burglary / Break and Enter": 13.3,
      "Motor Vehicle Theft": 3.8,
      "Property Damage and Arson": 8.8,
      "Drug Offences": 14.9,
      "Theft and Related Offences": 22.1,
    },
  },
  SA: {
    financialYear: "2024-25",
    policeAgency: "SA Police (SAPOL)",
    byGroup: {
      "Assault and Violent Acts": 15.0,
      "Burglary / Break and Enter": 6.9,
      "Motor Vehicle Theft": 0.0,
      "Property Damage and Arson": 12.3,
      "Drug Offences": 0.0,
      "Theft and Related Offences": 28.5,
    },
  },
  TAS: {
    financialYear: "2023-24",
    policeAgency: "Tasmania Police (DPFEM)",
    byGroup: {
      "Assault and Violent Acts": 6.9,
      "Burglary / Break and Enter": 4.6,
      "Motor Vehicle Theft": 2.2,
      "Property Damage and Arson": 6.4,
      "Drug Offences": 3.1,
      "Theft and Related Offences": 16.0,
    },
  },
  VIC: {
    financialYear: "2024-25",
    policeAgency: "CSA Victoria",
    byGroup: {
      "Assault and Violent Acts": 8.2,
      "Burglary / Break and Enter": 7.7,
      "Motor Vehicle Theft": 18.4,
      "Property Damage and Arson": 0.0,
      "Drug Offences": 5.0,
      "Theft and Related Offences": 32.1,
    },
  },
  WA: {
    financialYear: "2024-25",
    policeAgency: "WA Police Force",
    byGroup: {
      "Assault and Violent Acts": 30.2,
      "Burglary / Break and Enter": 5.7,
      "Motor Vehicle Theft": 1.9,
      "Property Damage and Arson": 11.8,
      "Drug Offences": 11.7,
      "Theft and Related Offences": 30.5,
    },
  },
};

const TOTAL_QUALITY_INPUTS = 5;

export function evaluateSuburbDataQuality(input: {
  dataStatus: string;
  medianPrice: number | null;
  grossYield: number | null;
  yoyChange: number | null;
  salesVolume: number | null;
  seifaDecile: number | null;
}): DataQualityInfo {
  const availableInputs = [
    input.medianPrice,
    input.grossYield,
    input.yoyChange,
    input.salesVolume,
    input.seifaDecile,
  ].filter((value) => value != null).length;

  if (input.dataStatus === "not_published" || availableInputs <= 1) {
    return {
      level: "limited",
      label: "Terbatas",
      availableInputs,
      totalInputs: TOTAL_QUALITY_INPUTS,
    };
  }

  if (availableInputs >= 4) {
    return {
      level: "complete",
      label: "Lengkap",
      availableInputs,
      totalInputs: TOTAL_QUALITY_INPUTS,
    };
  }

  return {
    level: "partial",
    label: "Sebagian",
    availableInputs,
    totalInputs: TOTAL_QUALITY_INPUTS,
  };
}

function getChoroplethColor(
  medianPrice: number | null,
  propertyType: "houses" | "units" = "houses",
): string {
  if (!medianPrice || medianPrice <= 0) return "#9CA3AF";
  if (propertyType === "units") {
    if (medianPrice >= 3_000_000) return "#01684B";
    if (medianPrice >= 2_500_000) return "#1A775D";
    if (medianPrice >= 2_000_000) return "#34866F";
    if (medianPrice >= 1_500_000) return "#4D9581";
    if (medianPrice >= 1_000_000) return "#67A493";
    return "#CCE1DB";
  }

  if (medianPrice >= 3_000_000) return "#9E2A0A";
  if (medianPrice >= 2_500_000) return "#EA580C";
  if (medianPrice >= 2_000_000) return "#F97316";
  if (medianPrice >= 1_500_000) return "#FB923C";
  if (medianPrice >= 1_000_000) return "#FDBA74";
  return "#FED7AA";
}

function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return earthRadiusKm * c;
}

/**
 * -----------------------------------------------------------------------------
 * 0. Endpoint Available Years: List of property sales transaction years in DB
 * -----------------------------------------------------------------------------
 */
export async function getAvailableYears(): Promise<number[]> {
  try {
    const rows = await db
      .select({ year: factPropertySales.periodYear })
      .from(factPropertySales)
      .where(
        and(
          gte(factPropertySales.periodYear, 2021),
          lte(factPropertySales.periodYear, 2026),
        ),
      )
      .groupBy(factPropertySales.periodYear)
      .orderBy(desc(factPropertySales.periodYear));
    const years = rows
      .map((r) => r.year)
      .filter((y): y is number => typeof y === "number" && y >= 2021 && y <= 2026);
    if (years.length > 0) {
      return years;
    }
  } catch (err) {
    console.warn("⚠️ DB query for available years failed, falling back to default years:", err);
  }
  return [2026, 2025, 2024, 2023, 2022, 2021];
}

/**
 * -----------------------------------------------------------------------------
 * 1. Endpoint Leaderboard: Query data suburb terurut + filter state/tipe/kualitas + paginasi
 * -----------------------------------------------------------------------------
 */
export async function getLeaderboard(
  params: LeaderboardParams = {},
): Promise<LeaderboardResponse> {
  const {
    state,
    propertyType = "houses",
    year,
    sortBy = "median_price",
    sortOrder = "desc",
    page = 1,
    limit = 50,
    query,
    suburbs,
    maxMedianPrice,
    minSeifaDecile,
    observedOnly,
    minInputs,
  } = params;

  const normalizedTypeLower =
    propertyType.toLowerCase() === "units" ? "units" : "houses";
  const normalizedPropertyType =
    normalizedTypeLower === "units" ? "Units" : "Houses";
  const isSpecificYear = typeof year === "number" && !isNaN(year) && year > 1900;
  const targetPeriodYear = isSpecificYear ? year : null;

  const latestPeriods = db
    .select({
      salCode2021: factPropertySales.salCode2021,
      periodYear: sql<number>`MAX(${factPropertySales.periodYear})`.as(
        "latest_period_year",
      ),
    })
    .from(factPropertySales)
    .where(
      targetPeriodYear != null
        ? and(
            eq(factPropertySales.propertyType, normalizedPropertyType),
            eq(factPropertySales.periodYear, targetPeriodYear),
          )
        : eq(factPropertySales.propertyType, normalizedPropertyType),
    )
    .groupBy(factPropertySales.salCode2021)
    .as("latest_periods");

  try {
    const conditions: SQL[] = [];

    if (
      state &&
      state.toLowerCase() !== "all" &&
      state.toLowerCase() !== "all australia"
    ) {
      conditions.push(eq(dimSuburb.stateCode, state.toUpperCase()));
    }

    const trimmedQuery = query?.trim();
    if (trimmedQuery) {
      const searchPattern = `%${trimmedQuery}%`;
      const queryCondition = or(
        ilike(dimSuburb.suburbName, searchPattern),
        ilike(dimSuburb.postcode, searchPattern),
        ilike(dimSuburb.salCode2021, searchPattern),
      );
      if (queryCondition) conditions.push(queryCondition);
    }

    if (suburbs && suburbs.length > 0) {
      const suburbConditions = suburbs
        .map((term) => term.trim())
        .filter((term) => term.length > 0)
        .map((term) =>
          or(
            ilike(dimSuburb.suburbName, `%${term}%`),
            eq(dimSuburb.salCode2021, term),
          ),
        )
        .filter((cond): cond is SQL => cond !== undefined);

      if (suburbConditions.length > 0) {
        const anySuburb = or(...suburbConditions);
        if (anySuburb) conditions.push(anySuburb);
      }
    }

    if (observedOnly) {
      conditions.push(eq(factPropertySales.dataStatus, "published"));
    }

    if (maxMedianPrice != null && Number.isFinite(maxMedianPrice)) {
      const maxPriceCondition = and(
        isNotNull(factPropertySales.medianPrice),
        sql`COALESCE(${factPropertySales.dataStatus}, 'not_published') <> 'not_published'`,
        lte(sql`CAST(${factPropertySales.medianPrice} AS numeric)`, maxMedianPrice),
      );
      if (maxPriceCondition) conditions.push(maxPriceCondition);
    }

    if (minSeifaDecile != null && Number.isFinite(minSeifaDecile)) {
      const minSeifaCondition =
        minSeifaDecile > 1
          ? and(
              isNotNull(factSeifaIndexes.irsadDecile),
              gte(factSeifaIndexes.irsadDecile, minSeifaDecile),
            )
          : or(
              isNull(factSeifaIndexes.irsadDecile),
              gte(factSeifaIndexes.irsadDecile, minSeifaDecile),
            );
      if (minSeifaCondition) conditions.push(minSeifaCondition);
    }

    if (minInputs != null && minInputs > 0) {
      const inputCountExpr = sql<number>`(
        CASE WHEN COALESCE(${factPropertySales.dataStatus}, 'not_published') <> 'not_published' AND ${factPropertySales.medianPrice} IS NOT NULL THEN 1 ELSE 0 END +
        CASE WHEN COALESCE(${factPropertySales.dataStatus}, 'not_published') <> 'not_published' AND ${factPropertySales.grossYield} IS NOT NULL THEN 1 ELSE 0 END +
        CASE WHEN COALESCE(${factPropertySales.dataStatus}, 'not_published') <> 'not_published' AND ${factPropertySales.priceChange12mPct} IS NOT NULL THEN 1 ELSE 0 END +
        CASE WHEN COALESCE(${factPropertySales.dataStatus}, 'not_published') <> 'not_published' AND ${factPropertySales.salesVolume} IS NOT NULL THEN 1 ELSE 0 END +
        CASE WHEN ${factSeifaIndexes.irsadDecile} IS NOT NULL THEN 1 ELSE 0 END
      )`;
      conditions.push(gte(inputCountExpr, minInputs));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const countResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(dimSuburb)
      .leftJoin(
        latestPeriods,
        eq(dimSuburb.salCode2021, latestPeriods.salCode2021),
      )
      .leftJoin(
        factPropertySales,
        and(
          eq(dimSuburb.salCode2021, factPropertySales.salCode2021),
          eq(factPropertySales.periodYear, latestPeriods.periodYear),
          eq(factPropertySales.propertyType, normalizedPropertyType),
        ),
      )
      .leftJoin(
        factSeifaIndexes,
        eq(dimSuburb.salCode2021, factSeifaIndexes.salCode2021),
      )
      .where(whereClause);

    const totalDbCount = Number(countResult[0]?.count ?? 0);

    if (totalDbCount > 0) {
      const publishedPriceExpr = sql`CASE WHEN ${factPropertySales.dataStatus} <> 'not_published' THEN ${factPropertySales.medianPrice} ELSE NULL END`;
      const publishedYoyExpr = sql`CASE WHEN ${factPropertySales.dataStatus} <> 'not_published' THEN ${factPropertySales.priceChange12mPct} ELSE NULL END`;
      const publishedVolumeExpr = sql`CASE WHEN ${factPropertySales.dataStatus} <> 'not_published' THEN ${factPropertySales.salesVolume} ELSE NULL END`;
      const publishedYieldExpr = sql`CASE WHEN ${factPropertySales.dataStatus} <> 'not_published' THEN ${factPropertySales.grossYield} ELSE NULL END`;

      let sortExpr: SQL;
      switch (sortBy) {
        case "yoy_change":
          sortExpr =
            sortOrder === "asc"
              ? sql`${publishedYoyExpr} ASC NULLS LAST, ${dimSuburb.suburbName} ASC`
              : sql`${publishedYoyExpr} DESC NULLS LAST, ${dimSuburb.suburbName} ASC`;
          break;
        case "sales_volume":
          sortExpr =
            sortOrder === "asc"
              ? sql`${publishedVolumeExpr} ASC NULLS LAST, ${dimSuburb.suburbName} ASC`
              : sql`${publishedVolumeExpr} DESC NULLS LAST, ${dimSuburb.suburbName} ASC`;
          break;
        case "gross_yield":
          sortExpr =
            sortOrder === "asc"
              ? sql`${publishedYieldExpr} ASC NULLS LAST, ${dimSuburb.suburbName} ASC`
              : sql`${publishedYieldExpr} DESC NULLS LAST, ${dimSuburb.suburbName} ASC`;
          break;
        case "seifa_decile":
          sortExpr =
            sortOrder === "asc"
              ? sql`${factSeifaIndexes.irsadDecile} ASC NULLS LAST, ${dimSuburb.suburbName} ASC`
              : sql`${factSeifaIndexes.irsadDecile} DESC NULLS LAST, ${dimSuburb.suburbName} ASC`;
          break;
        case "median_price":
        default:
          sortExpr =
            sortOrder === "asc"
              ? sql`${publishedPriceExpr} ASC NULLS LAST, ${dimSuburb.suburbName} ASC`
              : sql`${publishedPriceExpr} DESC NULLS LAST, ${dimSuburb.suburbName} ASC`;
          break;
      }

      const offset = (page - 1) * limit;
      const isCompositeSort = sortBy === "composite_score";

      const baseQuery = db
        .select({
          salCode2021: dimSuburb.salCode2021,
          suburbName: dimSuburb.suburbName,
          stateCode: dimSuburb.stateCode,
          stateName: dimSuburb.stateName,
          postcode: dimSuburb.postcode,
          centroidLat: dimSuburb.centroidLat,
          centroidLon: dimSuburb.centroidLon,
          propertyType: sql<string>`COALESCE(${factPropertySales.propertyType}, ${normalizedPropertyType})`,
          medianPrice: factPropertySales.medianPrice,
          medianRent: factPropertySales.medianRent,
          grossYield: factPropertySales.grossYield,
          salesVolume: factPropertySales.salesVolume,
          priceChange12mPct: factPropertySales.priceChange12mPct,
          dataStatus: sql<string>`COALESCE(${factPropertySales.dataStatus}, 'not_published')`,
          seifaDecile: factSeifaIndexes.irsadDecile,
        })
        .from(dimSuburb)
        .leftJoin(
          latestPeriods,
          eq(dimSuburb.salCode2021, latestPeriods.salCode2021),
        )
        .leftJoin(
          factPropertySales,
          and(
            eq(dimSuburb.salCode2021, factPropertySales.salCode2021),
            eq(factPropertySales.periodYear, latestPeriods.periodYear),
            eq(factPropertySales.propertyType, normalizedPropertyType),
          ),
        )
        .leftJoin(
          factSeifaIndexes,
          eq(dimSuburb.salCode2021, factSeifaIndexes.salCode2021),
        )
        .where(whereClause)
        .orderBy(sortExpr);

      const rows = isCompositeSort
        ? await baseQuery
        : await baseQuery.limit(limit).offset(offset);

      const mappedDraft = rows.map((row) => {
        const isPublished = row.dataStatus !== "not_published";
        const price =
          isPublished && row.medianPrice != null ? Number(row.medianPrice) : null;
        const medianRent =
          isPublished && row.medianRent != null ? Number(row.medianRent) : null;
        const grossYield =
          isPublished && row.grossYield != null ? Number(row.grossYield) : null;
        const yoyChange =
          isPublished && row.priceChange12mPct != null
            ? Number(row.priceChange12mPct)
            : null;
        const salesVolume =
          isPublished && row.salesVolume != null ? Number(row.salesVolume) : null;
        const seifaDecile = row.seifaDecile ?? null;

        return {
          salCode2021: row.salCode2021,
          suburb: row.suburbName,
          state: row.stateCode,
          postcode: row.postcode ?? null,
          propertyType: row.propertyType,
          medianPrice: price,
          medianRent,
          grossYield,
          yoyChange,
          salesVolume,
          seifaDecile,
          dataStatus: row.dataStatus,
          dataQuality: evaluateSuburbDataQuality({
            dataStatus: row.dataStatus,
            medianPrice: price,
            grossYield,
            yoyChange,
            salesVolume,
            seifaDecile,
          }),
          colorHex: getChoroplethColor(price, normalizedTypeLower),
          coordinates: {
            lat: row.centroidLat ? Number(row.centroidLat) : null,
            lon: row.centroidLon ? Number(row.centroidLon) : null,
          },
        };
      });

      const scoreMap = calculateCompositeScores(mappedDraft);
      const scoredItems = mappedDraft.map((item) => {
        const rawScore = scoreMap.get(item);
        return {
          ...item,
          compositeScore: rawScore != null && rawScore >= 0 ? rawScore : null,
        };
      });

      let finalSlice = scoredItems;
      if (isCompositeSort) {
        scoredItems.sort((a, b) => {
          const scoreA = a.compositeScore ?? -1;
          const scoreB = b.compositeScore ?? -1;
          if (scoreA !== scoreB) {
            return sortOrder === "asc" ? scoreA - scoreB : scoreB - scoreA;
          }
          const priceA = a.medianPrice ?? 0;
          const priceB = b.medianPrice ?? 0;
          if (priceA !== priceB) {
            return sortOrder === "asc" ? priceA - priceB : priceB - priceA;
          }
          return a.suburb.localeCompare(b.suburb);
        });
        finalSlice = scoredItems.slice(offset, offset + limit);
      }

      const items: LeaderboardItemDto[] = finalSlice.map((item, idx) => ({
        rank: offset + idx + 1,
        ...item,
      }));

      const totalPages = Math.ceil(totalDbCount / limit) || 1;

      return {
        data: items,
        pagination: {
          currentPage: page,
          limit,
          totalItems: totalDbCount,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      };
    }
  } catch (error) {
    console.error("❌ DB Leaderboard query failed:", error);
  }

  return {
    data: [],
    pagination: {
      currentPage: page,
      limit,
      totalItems: 0,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    },
  };
}

/**
 * -----------------------------------------------------------------------------
 * 2. Endpoint Quick-Inspect: Response terpadu seluruh metrik berdasarkan sal_code_2021
 * -----------------------------------------------------------------------------
 */
export interface QuickInspectParams {
  propertyType?: string;
  year?: number;
}

export async function getQuickInspect(
  salCode2021: string,
  params?: QuickInspectParams,
): Promise<QuickInspectDto | null> {
  try {
    const suburbRows = await db
      .select()
      .from(dimSuburb)
      .where(eq(dimSuburb.salCode2021, salCode2021))
      .limit(1);

    const suburb = suburbRows[0];
    if (!suburb) {
      return null;
    }

    const polygonRows = await db
      .select()
      .from(geoSuburbPolygon)
      .where(eq(geoSuburbPolygon.salCode2021, salCode2021))
      .limit(1);

    const primarySalesConditions = [eq(factPropertySales.salCode2021, salCode2021)];
    if (params?.propertyType) {
      primarySalesConditions.push(
        sql`lower(${factPropertySales.propertyType}) = ${params.propertyType.toLowerCase()}`,
      );
    }
    if (params?.year) {
      primarySalesConditions.push(eq(factPropertySales.periodYear, params.year));
    }

    const salesRows = await db
      .select()
      .from(factPropertySales)
      .where(and(...primarySalesConditions))
      .orderBy(desc(factPropertySales.periodYear))
      .limit(1);

    const oppositeType =
      params?.propertyType?.toLowerCase() === "units" ? "houses" : "units";
    const secondarySalesConditions = [
      eq(factPropertySales.salCode2021, salCode2021),
      sql`lower(${factPropertySales.propertyType}) = ${oppositeType}`,
    ];
    if (params?.year) {
      secondarySalesConditions.push(eq(factPropertySales.periodYear, params.year));
    }

    const secondarySalesRows = await db
      .select()
      .from(factPropertySales)
      .where(and(...secondarySalesConditions))
      .orderBy(desc(factPropertySales.periodYear))
      .limit(1);

    const seifaRows = await db
      .select()
      .from(factSeifaIndexes)
      .where(eq(factSeifaIndexes.salCode2021, salCode2021))
      .limit(1);

    const censusRows = await db
      .select()
      .from(factCensusDemographics)
      .where(eq(factCensusDemographics.salCode2021, salCode2021))
      .limit(1);

    const schoolsRows = await db
      .select()
      .from(factSchoolsAcara)
      .where(eq(factSchoolsAcara.salCode2021, salCode2021));

    const crimeRows = await db
      .select()
      .from(factCrimeStats)
      .where(eq(factCrimeStats.salCode2021, salCode2021));

    const targetPropTypeLower = (params?.propertyType || "houses").toLowerCase();
    const suburbHistoryRows = await db
      .select({
        periodYear: factPropertySales.periodYear,
        medianPrice: factPropertySales.medianPrice,
        grossYield: factPropertySales.grossYield,
        dataStatus: factPropertySales.dataStatus,
      })
      .from(factPropertySales)
      .where(
        and(
          eq(factPropertySales.salCode2021, salCode2021),
          sql`lower(${factPropertySales.propertyType}) = ${targetPropTypeLower}`,
        ),
      )
      .orderBy(asc(factPropertySales.periodYear));

    const stateBenchmarkRows = await db
      .select({
        periodYear: factPropertySales.periodYear,
        avgMedianPrice: sql<string | null>`round(avg(${factPropertySales.medianPrice}))`,
      })
      .from(factPropertySales)
      .innerJoin(dimSuburb, eq(factPropertySales.salCode2021, dimSuburb.salCode2021))
      .where(
        and(
          eq(dimSuburb.stateCode, suburb.stateCode),
          sql`lower(${factPropertySales.propertyType}) = ${targetPropTypeLower}`,
          sql`${factPropertySales.dataStatus} != 'not_published'`,
          isNotNull(factPropertySales.medianPrice),
        ),
      )
      .groupBy(factPropertySales.periodYear)
      .orderBy(asc(factPropertySales.periodYear));

    const latestCrimeYear =
      crimeRows
        .map((r) => r.financialYear ?? "")
        .filter((fy) => fy.length > 0)
        .sort()
        .pop() ?? null;

    const stateCrimeAvgRows = await db
      .select({
        offenceGroup: sql<string>`sub.offence_group`,
        avgRate: sql<string | null>`round(avg(sub.suburb_rate), 1)`,
      })
      .from(
        sql`(
          SELECT
            fcs.sal_code_2021,
            fcs.offence_group,
            SUM(
              COALESCE(
                fcs.rate_per_1k_pop::numeric,
                (fcs.incident_count::numeric * 1000.0) / NULLIF(fcd.usual_resident_pop, 0)
              )
            ) AS suburb_rate
          FROM fact_crime_stats fcs
          INNER JOIN dim_suburb ds ON ds.sal_code_2021 = fcs.sal_code_2021
          LEFT JOIN fact_census_demographics fcd ON fcd.sal_code_2021 = fcs.sal_code_2021
          WHERE ds.state_code = ${suburb.stateCode}
            ${latestCrimeYear ? sql`AND fcs.financial_year = ${latestCrimeYear}` : sql``}
            AND (
              fcs.rate_per_1k_pop IS NOT NULL
              OR (fcs.incident_count IS NOT NULL AND fcd.usual_resident_pop > 0)
            )
          GROUP BY fcs.sal_code_2021, fcs.offence_group
        ) AS sub`,
      )
      .groupBy(sql`sub.offence_group`);

    let totalIcsea = 0;
    let validIcseaCount = 0;
    let topLocalSchool: { name: string; icsea: number } | null = null;
    for (const sc of schoolsRows) {
      if (sc.icseaScore != null) {
        totalIcsea += sc.icseaScore;
        validIcseaCount++;
        if (!topLocalSchool || sc.icseaScore > topLocalSchool.icsea) {
          topLocalSchool = { name: sc.schoolName, icsea: sc.icseaScore };
        }
      }
    }

    let nearestEliteSchool: string | null = topLocalSchool?.name ?? null;
    const subLat = suburb.centroidLat ? Number(suburb.centroidLat) : null;
    const subLon = suburb.centroidLon ? Number(suburb.centroidLon) : null;

    const localSchoolIds = new Set(schoolsRows.map((s) => s.schoolId));
    const nearbySchoolsWithDistance = schoolsRows.map((s) => {
      const dist =
        subLat != null && subLon != null && s.latitude != null && s.longitude != null
          ? Number(
              haversineDistanceKm(
                subLat,
                subLon,
                Number(s.latitude),
                Number(s.longitude),
              ).toFixed(1),
            )
          : null;
      return {
        schoolId: s.schoolId,
        schoolName: s.schoolName,
        schoolSector: s.schoolSector ?? null,
        schoolType: s.schoolType ?? null,
        icseaScore: s.icseaScore ?? null,
        totalEnrolments: s.totalEnrolments ?? null,
        distanceKm: dist,
      };
    });

    if (nearbySchoolsWithDistance.length < 4) {
      const stateSchools = await db
        .select({
          schoolId: factSchoolsAcara.schoolId,
          schoolName: factSchoolsAcara.schoolName,
          schoolSector: factSchoolsAcara.schoolSector,
          schoolType: factSchoolsAcara.schoolType,
          icseaScore: factSchoolsAcara.icseaScore,
          totalEnrolments: factSchoolsAcara.totalEnrolments,
          latitude: factSchoolsAcara.latitude,
          longitude: factSchoolsAcara.longitude,
        })
        .from(factSchoolsAcara)
        .innerJoin(
          dimSuburb,
          eq(factSchoolsAcara.salCode2021, dimSuburb.salCode2021),
        )
        .where(
          and(
            eq(dimSuburb.stateCode, suburb.stateCode),
            isNotNull(factSchoolsAcara.icseaScore),
          ),
        )
        .orderBy(
          subLat != null && subLon != null
            ? sql`(POWER((${factSchoolsAcara.latitude}::float - ${subLat}), 2) + POWER((${factSchoolsAcara.longitude}::float - ${subLon}), 2)) ASC`
            : desc(factSchoolsAcara.icseaScore),
        )
        .limit(12);

      const candidates = stateSchools
        .filter((candidate) => !localSchoolIds.has(candidate.schoolId))
        .map((candidate) => {
          const dist =
            subLat != null &&
            subLon != null &&
            candidate.latitude != null &&
            candidate.longitude != null
              ? haversineDistanceKm(
                  subLat,
                  subLon,
                  Number(candidate.latitude),
                  Number(candidate.longitude),
                )
              : Number.POSITIVE_INFINITY;
          return { candidate, dist };
        })
        .sort((a, b) => a.dist - b.dist);

      for (const { candidate, dist } of candidates) {
        if (nearbySchoolsWithDistance.length >= 4) break;
        nearbySchoolsWithDistance.push({
          schoolId: candidate.schoolId,
          schoolName: candidate.schoolName,
          schoolSector: candidate.schoolSector ?? null,
          schoolType: candidate.schoolType ?? null,
          icseaScore: candidate.icseaScore ?? null,
          totalEnrolments: candidate.totalEnrolments ?? null,
          distanceKm: Number.isFinite(dist) ? Number(dist.toFixed(1)) : null,
        });
        if (!nearestEliteSchool && (candidate.icseaScore ?? 0) >= 1000) {
          nearestEliteSchool = candidate.schoolName;
        }
      }
      if (!nearestEliteSchool && candidates[0]) {
        nearestEliteSchool = candidates[0].candidate.schoolName;
      }
    }

    nearbySchoolsWithDistance.sort((a, b) => {
      const da = a.distanceKm ?? Number.POSITIVE_INFINITY;
      const dbDist = b.distanceKm ?? Number.POSITIVE_INFINITY;
      return da - dbDist;
    });

    const avgIcsea =
      validIcseaCount > 0 ? Math.round(totalIcsea / validIcseaCount) : null;
    const sales = salesRows[0];
    const secondarySales = secondarySalesRows[0];
    const isNotPublished = !sales || sales.dataStatus === "not_published";

    const seifa = seifaRows[0];
    const census = censusRows[0];
    const crime = crimeRows[0];

    const medianPrice =
      isNotPublished || sales?.medianPrice == null
        ? null
        : Number(sales.medianPrice);
    const medianRent =
      isNotPublished || sales?.medianRent == null
        ? null
        : Number(sales.medianRent);
    const grossYield =
      isNotPublished || sales?.grossYield == null
        ? null
        : Number(sales.grossYield);
    const salesVolume = isNotPublished ? null : (sales?.salesVolume ?? null);
    const priceChange12mPct =
      isNotPublished || sales?.priceChange12mPct == null
        ? null
        : Number(sales.priceChange12mPct);
    const dataStatus = sales?.dataStatus ?? "not_published";

    const crimeRatePer1k =
      crime?.ratePer1kPop != null ? Number(crime.ratePer1kPop) : null;
    const crimeRatePer100k =
      crimeRatePer1k != null ? Number((crimeRatePer1k * 100).toFixed(1)) : null;

    return {
      identity: {
        salCode2021: suburb.salCode2021,
        suburbName: suburb.suburbName,
        stateCode: suburb.stateCode,
        stateName: suburb.stateName,
        postcode: suburb.postcode ?? null,
        areaSqkm: suburb.areaSqkm ? Number(suburb.areaSqkm) : null,
        coordinates: {
          lat: suburb.centroidLat ? Number(suburb.centroidLat) : null,
          lon: suburb.centroidLon ? Number(suburb.centroidLon) : null,
        },
        boundingBox: polygonRows[0]?.boundingBox ?? null,
      },
      marketProfile: {
        propertyType: sales?.propertyType ?? (params?.propertyType || "Houses"),
        medianPrice,
        secondaryMedianPrice:
          !secondarySales ||
          secondarySales.dataStatus === "not_published" ||
          secondarySales.medianPrice == null
            ? null
            : Number(secondarySales.medianPrice),
        medianRent,
        grossYield,
        salesVolume,
        priceChange12mPct,
        vacancyRate:
          isNotPublished || !sales?.vacancyRate
            ? null
            : Number(sales.vacancyRate),
        dataSource: sales?.dataSource ?? null,
        dataStatus,
      },
      seifa: seifa
        ? {
            irsadScore: seifa.irsadScore,
            irsadDecile: seifa.irsadDecile,
            irsdScore: seifa.irsdScore,
            irsdDecile: seifa.irsdDecile,
            ierScore: seifa.ierScore,
            ierDecile: seifa.ierDecile,
            ieoScore: seifa.ieoScore,
            ieoDecile: seifa.ieoDecile,
          }
        : null,
      demographics: census
        ? {
            usualResidentPop: census.usualResidentPop,
            medianAge: census.medianAge,
            medianTotHhdIncWeekly: census.medianTotHhdIncWeekly
              ? Number(census.medianTotHhdIncWeekly)
              : null,
            medianMortgageRepayMonthly: census.medianMortgageRepayMonthly
              ? Number(census.medianMortgageRepayMonthly)
              : null,
            medianRentWeekly: census.medianRentWeekly
              ? Number(census.medianRentWeekly)
              : null,
            avgHouseholdSize: census.avgHouseholdSize
              ? Number(census.avgHouseholdSize)
              : null,
            composition: {
              pctSeparateHouse: census.pctSeparateHouse
                ? Number(census.pctSeparateHouse)
                : null,
              pctTownhouse: census.pctTownhouse
                ? Number(census.pctTownhouse)
                : null,
              pctApartment: census.pctApartment
                ? Number(census.pctApartment)
                : null,
            },
            tenure: {
              pctOwnedOutright: census.pctOwnedOutright
                ? Number(census.pctOwnedOutright)
                : null,
              pctMortgaged: census.pctMortgaged
                ? Number(census.pctMortgaged)
                : null,
              pctRented: census.pctRented ? Number(census.pctRented) : null,
            },
          }
        : null,
      schools: {
        totalSchools: schoolsRows.length,
        averageIcseaScore: avgIcsea,
        nearestEliteSchool,
        items: nearbySchoolsWithDistance,
      },
      crime: (() => {
        const CRIME_CATEGORY_MAP: Array<{ label: string; offenceGroup: string; fallbackAvg: number }> = [
          { label: "Assault", offenceGroup: "Assault and Violent Acts", fallbackAvg: 9.5 },
          { label: "Break & enter", offenceGroup: "Burglary / Break and Enter", fallbackAvg: 6.0 },
          { label: "Car theft", offenceGroup: "Motor Vehicle Theft", fallbackAvg: 3.0 },
          { label: "Damage", offenceGroup: "Property Damage and Arson", fallbackAvg: 7.5 },
          { label: "Drugs", offenceGroup: "Drug Offences", fallbackAvg: 5.0 },
          { label: "Other theft", offenceGroup: "Theft and Related Offences", fallbackAvg: 17.0 },
        ];
        const stateBenchmark = STATE_CRIME_BENCHMARKS[suburb.stateCode];

        if (!crime) {
          if (!stateBenchmark) return null;
          const categories = CRIME_CATEGORY_MAP.map((cat) => {
            const val = stateBenchmark.byGroup[cat.offenceGroup] ?? cat.fallbackAvg;
            return {
              label: cat.label,
              value: Number(val.toFixed(1)),
              stateAvg: Number(val.toFixed(1)),
            };
          });
          const benchmarkTotal = Number(
            categories.reduce((sum, cat) => sum + cat.value, 0).toFixed(1),
          );
          return {
            financialYear: stateBenchmark.financialYear,
            incidentCount: null,
            ratePer1kPop: benchmarkTotal,
            ratePer100kPop: Number((benchmarkTotal * 100).toFixed(1)),
            policeAgency: stateBenchmark.policeAgency,
            offenceGroup: "State Benchmark",
            isStateFallback: true,
            stateAvgTotal: benchmarkTotal,
            categories,
          };
        }

        const yearCrimeRows = latestCrimeYear
          ? crimeRows.filter((r) => (r.financialYear ?? "") === latestCrimeYear)
          : crimeRows;
        const pop = census?.usualResidentPop ?? null;
        const byGroup = new Map<string, number>();
        let totalRate = 0;
        let totalIncidents = 0;
        let hasIncidents = false;
        for (const r of yearCrimeRows) {
          if (r.incidentCount != null) {
            totalIncidents += r.incidentCount;
            hasIncidents = true;
          }
          const rate =
            r.ratePer1kPop != null
              ? Number(r.ratePer1kPop)
              : r.incidentCount != null && pop != null && pop > 0
                ? (r.incidentCount / pop) * 1000
                : 0;
          if (r.offenceGroup) {
            byGroup.set(r.offenceGroup, (byGroup.get(r.offenceGroup) ?? 0) + rate);
          }
          totalRate += rate;
        }
        const stateAvgByGroup = new Map<string, number>();
        let stateAvgTotal = 0;
        for (const sr of stateCrimeAvgRows) {
          const avgVal = sr.avgRate != null ? Number(sr.avgRate) : 0;
          if (sr.offenceGroup) {
            stateAvgByGroup.set(sr.offenceGroup, avgVal);
          }
          stateAvgTotal += avgVal;
        }
        const categories = CRIME_CATEGORY_MAP.map((cat) => ({
          label: cat.label,
          value: Number((byGroup.get(cat.offenceGroup) ?? 0).toFixed(1)),
          stateAvg: Number(
            (
              stateAvgByGroup.get(cat.offenceGroup) ??
              stateBenchmark?.byGroup[cat.offenceGroup] ??
              cat.fallbackAvg
            ).toFixed(1),
          ),
        }));
        const categoriesTotal = Number(
          categories.reduce((sum, cat) => sum + cat.value, 0).toFixed(1),
        );
        const categoriesStateAvgTotal = Number(
          categories.reduce((sum, cat) => sum + cat.stateAvg, 0).toFixed(1),
        );
        const computedTotal =
          categoriesTotal > 0
            ? categoriesTotal
            : totalRate > 0
              ? Number(totalRate.toFixed(1))
              : crimeRatePer1k;
        const computedStateAvgTotal =
          categoriesStateAvgTotal > 0
            ? categoriesStateAvgTotal
            : stateAvgTotal > 0
              ? Number(stateAvgTotal.toFixed(1))
              : null;
        return {
          financialYear: latestCrimeYear || crime.financialYear || null,
          incidentCount: hasIncidents ? totalIncidents : (crime.incidentCount ?? null),
          ratePer1kPop: computedTotal,
          ratePer100kPop:
            computedTotal != null ? Number((computedTotal * 100).toFixed(1)) : crimeRatePer100k,
          policeAgency: crime.policeAgency ?? null,
          offenceGroup: crime.offenceGroup ?? null,
          isStateFallback: false,
          stateAvgTotal: computedStateAvgTotal,
          categories,
        };
      })(),
      salesHistory: suburbHistoryRows
        .filter((r) => r.dataStatus !== "not_published" && r.medianPrice != null)
        .map((r) => ({
          year: r.periodYear,
          medianPrice: Number(r.medianPrice),
          grossYield: r.grossYield != null ? Number(r.grossYield) : null,
        })),
      stateBenchmarkHistory: stateBenchmarkRows
        .filter((r) => r.avgMedianPrice != null)
        .map((r) => ({
          year: r.periodYear,
          medianPrice: Number(r.avgMedianPrice),
        })),
      dataQuality: evaluateSuburbDataQuality({
        dataStatus,
        medianPrice,
        grossYield,
        yoyChange: priceChange12mPct,
        salesVolume,
        seifaDecile: seifa?.irsadDecile ?? null,
      }),
      disclaimer: STATUTORY_DISCLAIMER,
    };
  } catch (err) {
    console.error("❌ DB Quick-Inspect query failed:", err);
    return null;
  }
}

/**
 * -----------------------------------------------------------------------------
 * 3. Endpoint Autocomplete: Instant search by suburb name, postcode, and state (< 100ms)
 * -----------------------------------------------------------------------------
 */
export async function searchSuburbsAutocomplete(
  query: string,
  limit = 10,
  state?: string,
): Promise<AutocompleteItemDto[]> {
  const trimmed = query.trim();
  if (!trimmed) {
    return [];
  }

  try {
    const searchPattern = `%${trimmed}%`;
    const prefixPattern = `${trimmed}%`;

    const matchCondition = or(
      ilike(dimSuburb.suburbName, searchPattern),
      ilike(dimSuburb.postcode, searchPattern),
      ilike(dimSuburb.salCode2021, searchPattern),
    );

    const conditions: SQL[] = [];
    if (matchCondition) conditions.push(matchCondition);
    if (
      state &&
      state.toLowerCase() !== "all" &&
      state.toLowerCase() !== "all australia"
    ) {
      conditions.push(eq(dimSuburb.stateCode, state.toUpperCase()));
    }

    const relevanceExpr = sql<number>`CASE
      WHEN ${dimSuburb.salCode2021} = ${trimmed} OR ${dimSuburb.postcode} = ${trimmed} THEN 0
      WHEN ${dimSuburb.suburbName} ILIKE ${prefixPattern} THEN 1
      ELSE 2
    END`;

    const results = await db
      .select({
        salCode2021: dimSuburb.salCode2021,
        suburbName: dimSuburb.suburbName,
        stateCode: dimSuburb.stateCode,
        stateName: dimSuburb.stateName,
        postcode: dimSuburb.postcode,
        centroidLat: dimSuburb.centroidLat,
        centroidLon: dimSuburb.centroidLon,
      })
      .from(dimSuburb)
      .where(and(...conditions))
      .orderBy(relevanceExpr, asc(dimSuburb.suburbName))
      .limit(limit);

    if (results.length > 0) {
      return results.map((r) => ({
        salCode2021: r.salCode2021,
        suburbName: r.suburbName,
        stateCode: r.stateCode,
        stateName: r.stateName,
        postcode: r.postcode,
        centroidLat: r.centroidLat ? Number(r.centroidLat) : null,
        centroidLon: r.centroidLon ? Number(r.centroidLon) : null,
      }));
    }
  } catch {
    console.error("❌ DB Autocomplete query failed");
  }

  return [];
}

/**
 * -----------------------------------------------------------------------------
 * 4. Makro RBA & Agregasi State Market Explorer
 * -----------------------------------------------------------------------------
 */
export async function getLatestMacroCashRate(): Promise<MacroCashRateDto | null> {
  try {
    const rows = await db
      .select()
      .from(factMacroCashRate)
      .orderBy(desc(factMacroCashRate.yearMonth))
      .limit(1);

    const row = rows[0];
    if (!row) return null;

    return {
      yearMonth: row.yearMonth,
      cashRateTarget: row.cashRateTarget != null ? Number(row.cashRateTarget) : null,
      mortgageOwnerVariableNew:
        row.mortgageOwnerVariableNew != null
          ? Number(row.mortgageOwnerVariableNew)
          : null,
      mortgageOwnerFixedNew:
        row.mortgageOwnerFixedNew != null
          ? Number(row.mortgageOwnerFixedNew)
          : null,
      mortgageInvestorVariableNew:
        row.mortgageInvestorVariableNew != null
          ? Number(row.mortgageInvestorVariableNew)
          : null,
      bankLendingSpread:
        row.bankLendingSpread != null ? Number(row.bankLendingSpread) : null,
    };
  } catch (err) {
    console.error("❌ DB Latest Macro Cash Rate query failed:", err);
    return null;
  }
}

export interface SuburbPreviewDto {
  identity: {
    salCode2021: string;
    suburbName: string;
    stateCode: string;
    stateName: string;
    postcode: string | null;
  };
  marketPreview: {
    propertyType: string;
    medianPrice: number | null;
    priceChange12mPct: number | null;
    dataStatus: string;
  };
  seifaPreview: {
    irsadDecile: number | null;
  };
  dataQuality: DataQualityInfo;
  requiresAuthForFullDetails: true;
  disclaimer: string;
}

export async function getSuburbPreview(
  salCode2021: string,
  params?: QuickInspectParams,
): Promise<SuburbPreviewDto | null> {
  try {
    const suburbRows = await db
      .select({
        salCode2021: dimSuburb.salCode2021,
        suburbName: dimSuburb.suburbName,
        stateCode: dimSuburb.stateCode,
        stateName: dimSuburb.stateName,
        postcode: dimSuburb.postcode,
      })
      .from(dimSuburb)
      .where(eq(dimSuburb.salCode2021, salCode2021))
      .limit(1);

    const suburb = suburbRows[0];
    if (!suburb) return null;

    const salesConditions = [eq(factPropertySales.salCode2021, salCode2021)];
    if (params?.propertyType) {
      salesConditions.push(
        sql`lower(${factPropertySales.propertyType}) = ${params.propertyType.toLowerCase()}`,
      );
    }
    if (params?.year) {
      salesConditions.push(eq(factPropertySales.periodYear, params.year));
    }

    const [salesRows, seifaRows] = await Promise.all([
      db
        .select({
          propertyType: factPropertySales.propertyType,
          medianPrice: factPropertySales.medianPrice,
          medianRent: factPropertySales.medianRent,
          grossYield: factPropertySales.grossYield,
          salesVolume: factPropertySales.salesVolume,
          priceChange12mPct: factPropertySales.priceChange12mPct,
          dataStatus: factPropertySales.dataStatus,
        })
        .from(factPropertySales)
        .where(and(...salesConditions))
        .orderBy(desc(factPropertySales.periodYear))
        .limit(1),
      db
        .select({ irsadDecile: factSeifaIndexes.irsadDecile })
        .from(factSeifaIndexes)
        .where(eq(factSeifaIndexes.salCode2021, salCode2021))
        .limit(1),
    ]);

    const sales = salesRows[0];
    const dataStatus = sales?.dataStatus ?? "not_published";
    const isNotPublished = !sales || dataStatus === "not_published";

    const medianPrice =
      isNotPublished || sales.medianPrice == null
        ? null
        : Number(sales.medianPrice);
    const priceChange12mPct =
      isNotPublished || sales.priceChange12mPct == null
        ? null
        : Number(sales.priceChange12mPct);
    const grossYield =
      isNotPublished || sales.grossYield == null
        ? null
        : Number(sales.grossYield);
    const salesVolume = isNotPublished ? null : (sales.salesVolume ?? null);
    const irsadDecile = seifaRows[0]?.irsadDecile ?? null;

    return {
      identity: {
        salCode2021: suburb.salCode2021,
        suburbName: suburb.suburbName,
        stateCode: suburb.stateCode,
        stateName: suburb.stateName,
        postcode: suburb.postcode ?? null,
      },
      marketPreview: {
        propertyType: sales?.propertyType ?? (params?.propertyType || "Houses"),
        medianPrice,
        priceChange12mPct,
        dataStatus,
      },
      seifaPreview: {
        irsadDecile,
      },
      dataQuality: evaluateSuburbDataQuality({
        dataStatus,
        medianPrice,
        grossYield,
        yoyChange: priceChange12mPct,
        salesVolume,
        seifaDecile: irsadDecile,
      }),
      requiresAuthForFullDetails: true,
      disclaimer: STATUTORY_DISCLAIMER,
    };
  } catch (err) {
    console.error("❌ DB Suburb Preview query failed:", err);
    return null;
  }
}

export async function getStateMarketSummaries(params?: {
  propertyType?: "houses" | "units";
  year?: number;
}): Promise<StateMarketSummariesResponse> {
  const propertyType = params?.propertyType ?? "houses";
  const year = params?.year ?? null;

  const [leaderboard, macro] = await Promise.all([
    getLeaderboard({
      propertyType,
      year: year ?? undefined,
      limit: 15_000,
      page: 1,
    }),
    getLatestMacroCashRate(),
  ]);

  const mappedSuburbs: SuburbLeaderboardItem[] = leaderboard.data.map((item) => ({
    id: item.salCode2021,
    rank: item.rank,
    suburb: item.suburb,
    state: item.state as SuburbLeaderboardItem["state"],
    medianPrice: item.medianPrice,
    medianRent: item.medianRent,
    grossYield: item.grossYield,
    yoyChange: item.yoyChange,
    volume: item.salesVolume,
    seifaDecile: item.seifaDecile,
    colorHex: item.colorHex,
    dataStatus: item.dataStatus,
    coordinates: {
      x: item.coordinates.lon ?? 0,
      y: item.coordinates.lat ?? 0,
    },
  }));

  const stateStats = computeAustralianStateStats(mappedSuburbs);

  const byState = new Map<string, SuburbLeaderboardItem[]>();
  for (const sub of mappedSuburbs) {
    const existing = byState.get(sub.state) ?? [];
    existing.push(sub);
    byState.set(sub.state, existing);
  }

  const summaries: StateMarketSummaryDto[] = stateStats.map((stat) => {
    const subsInState = byState.get(stat.code) ?? [];
    const totalSuburbs = subsInState.length;
    const notPublishedCount = totalSuburbs - stat.suburbCount;
    const coverageRatio = totalSuburbs > 0 ? stat.suburbCount / totalSuburbs : 0;

    let dataQuality: DataQualityLevel = "limited";
    if (stat.suburbCount > 0 && coverageRatio >= 0.7) {
      dataQuality = "complete";
    } else if (stat.suburbCount > 0) {
      dataQuality = "partial";
    }

    const scoreMap = calculateCompositeScores(subsInState);
    const rankedInState = [...subsInState]
      .filter((s) => s.dataStatus !== "not_published" && s.medianPrice != null)
      .sort((a, b) => {
        const scoreA = scoreMap.get(a) ?? -1;
        const scoreB = scoreMap.get(b) ?? -1;
        if (scoreB !== scoreA) return scoreB - scoreA;
        return (b.medianPrice ?? 0) - (a.medianPrice ?? 0);
      });

    const topSuburb = rankedInState[0];

    return {
      code: stat.code,
      name: stat.name,
      rank: stat.rank,
      compositeScore: stat.compositeScore ?? 0,
      medianPrice: stat.medianPrice,
      yoyChange: stat.yoyChange,
      irsadDecile: stat.irsadDecile,
      suburbCount: stat.suburbCount,
      totalSuburbs,
      notPublishedCount,
      dataQuality,
      featuredSuburb: topSuburb
        ? {
            salCode2021: topSuburb.id,
            suburb: topSuburb.suburb,
            medianPrice: topSuburb.medianPrice,
            yoyChange: topSuburb.yoyChange,
            seifaDecile: topSuburb.seifaDecile,
            rank: 1,
          }
        : null,
    };
  });

  return {
    data: summaries,
    macro,
    meta: {
      propertyType,
      year,
    },
  };
}

export interface StateHistoricalTrendItem {
  periodYear: number;
  label: string;
  states: Record<string, { medianPrice: number; avgPrice: number }>;
  national: { medianPrice: number; avgPrice: number };
}

/**
 * Mengambil tren harga properti historis (2021–2026) per state dan rata-rata nasional
 * dari fact_property_sales untuk tampilan Chart View (Trend).
 */
export async function getStateHistoricalTrends(params?: {
  propertyType?: "houses" | "units";
}): Promise<StateHistoricalTrendItem[]> {
  const normalizedPropertyType =
    params?.propertyType?.toLowerCase() === "units" ? "Units" : "Houses";

  try {
    const [rows, nationalRows] = await Promise.all([
      db
        .select({
          stateCode: dimSuburb.stateCode,
          periodYear: factPropertySales.periodYear,
          medianPrice: sql<number>`ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY CAST(${factPropertySales.medianPrice} AS numeric))::numeric, 0)`,
          avgPrice: sql<number>`ROUND(AVG(CAST(${factPropertySales.medianPrice} AS numeric)), 0)`,
        })
        .from(factPropertySales)
        .innerJoin(
          dimSuburb,
          eq(factPropertySales.salCode2021, dimSuburb.salCode2021),
        )
        .where(
          and(
            eq(factPropertySales.propertyType, normalizedPropertyType),
            eq(factPropertySales.dataStatus, "published"),
            gte(factPropertySales.periodYear, 2021),
            lte(factPropertySales.periodYear, 2026),
          ),
        )
        .groupBy(dimSuburb.stateCode, factPropertySales.periodYear)
        .orderBy(asc(factPropertySales.periodYear)),

      db
        .select({
          periodYear: factPropertySales.periodYear,
          medianPrice: sql<number>`ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY CAST(${factPropertySales.medianPrice} AS numeric))::numeric, 0)`,
          avgPrice: sql<number>`ROUND(AVG(CAST(${factPropertySales.medianPrice} AS numeric)), 0)`,
        })
        .from(factPropertySales)
        .where(
          and(
            eq(factPropertySales.propertyType, normalizedPropertyType),
            eq(factPropertySales.dataStatus, "published"),
            gte(factPropertySales.periodYear, 2021),
            lte(factPropertySales.periodYear, 2026),
          ),
        )
        .groupBy(factPropertySales.periodYear)
        .orderBy(asc(factPropertySales.periodYear)),
    ]);

    const nationalMap = new Map(
      nationalRows.map((n) => [
        Number(n.periodYear),
        { medianPrice: Number(n.medianPrice), avgPrice: Number(n.avgPrice) },
      ]),
    );

    const yearMap = new Map<
      number,
      Record<string, { medianPrice: number; avgPrice: number }>
    >();
    for (const r of rows) {
      const yr = Number(r.periodYear);
      if (!yearMap.has(yr)) yearMap.set(yr, {});
      yearMap.get(yr)![r.stateCode] = {
        medianPrice: Number(r.medianPrice),
        avgPrice: Number(r.avgPrice),
      };
    }

    const years = [2021, 2022, 2023, 2024, 2025, 2026];
    return years.map((yr) => ({
      periodYear: yr,
      label: String(yr),
      states: yearMap.get(yr) ?? {},
      national: nationalMap.get(yr) ?? { medianPrice: 0, avgPrice: 0 },
    }));
  } catch (err) {
    console.error("Error calculating state historical trends:", err);
    return [];
  }
}
