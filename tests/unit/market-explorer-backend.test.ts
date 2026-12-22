import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import {
  autocompleteQuerySchema,
  leaderboardQuerySchema,
  quickInspectQuerySchema,
  salCodeParamSchema,
  statesMarketQuerySchema,
} from "@/lib/validators/market-explorer";
import {
  checkRateLimit,
  getRateLimitHeaders,
  resetRateLimitStore,
} from "@/lib/rate-limit";
import { evaluateSuburbDataQuality } from "@/lib/db/queries/analytics";

const mockRequireAuth = vi.fn().mockResolvedValue({
  user: {
    id: "user-1",
    username: "tester",
    email: "tester@example.com",
    name: "Tester",
    role: "user",
    isActive: true,
    createdAt: new Date(),
  },
  errorResponse: null,
});

vi.mock("@/lib/auth/session", () => ({
  requireAuth: (_req: Request, headers?: Record<string, string>) =>
    mockRequireAuth(_req, headers),
}));

vi.mock("@/lib/db/queries/analytics", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/db/queries/analytics")>();
  return {
    ...actual,
    getLeaderboard: vi.fn().mockResolvedValue({
      data: [
        {
          rank: 1,
          salCode2021: "13156",
          suburb: "Parramatta",
          state: "NSW",
          postcode: "2150",
          propertyType: "Houses",
          medianPrice: 1185000,
          medianRent: 750,
          grossYield: 3.45,
          yoyChange: 5.4,
          salesVolume: 642,
          seifaDecile: 8,
          compositeScore: 84.5,
          dataStatus: "published",
          dataQuality: {
            level: "complete",
            label: "Lengkap",
            availableInputs: 5,
            totalInputs: 5,
          },
          colorHex: "#FDBA74",
          coordinates: { lat: -33.815, lon: 151.0011 },
        },
      ],
      pagination: {
        currentPage: 1,
        limit: 50,
        totalItems: 1,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    }),
    getQuickInspect: vi.fn().mockResolvedValue({
      identity: {
        salCode2021: "13156",
        suburbName: "Parramatta",
        stateCode: "NSW",
        stateName: "New South Wales",
        postcode: "2150",
        areaSqkm: 5.3,
        coordinates: { lat: -33.815, lon: 151.0011 },
        boundingBox: "150.98,-33.83,151.02,-33.81",
      },
      marketProfile: {
        propertyType: "Houses",
        medianPrice: 1185000,
        secondaryMedianPrice: 620000,
        medianRent: 750,
        grossYield: 3.45,
        salesVolume: 642,
        priceChange12mPct: 5.4,
        vacancyRate: 1.3,
        dataSource: "NSW_PSI",
        dataStatus: "published",
      },
      seifa: null,
      demographics: null,
      schools: {
        totalSchools: 1,
        averageIcseaScore: 1085,
        nearestEliteSchool: "Parramatta High School",
        items: [],
      },
      crime: {
        financialYear: "2025-26",
        incidentCount: 420,
        ratePer1kPop: 14.7,
        ratePer100kPop: 1470,
        policeAgency: "NSW Police",
        offenceGroup: "Theft and Property",
      },
      dataQuality: {
        level: "complete",
        label: "Lengkap",
        availableInputs: 5,
        totalInputs: 5,
      },
      disclaimer:
        "Transaction data: State Valuer-General & ABS 2021. This data serves as a market indicator and does not constitute an official property valuation (non-statutory valuation).",
    }),
    searchSuburbsAutocomplete: vi.fn().mockResolvedValue([
      {
        salCode2021: "13156",
        suburbName: "Parramatta",
        stateCode: "NSW",
        stateName: "New South Wales",
        postcode: "2150",
        centroidLat: -33.815,
        centroidLon: 151.0011,
      },
    ]),
    getStateMarketSummaries: vi.fn().mockResolvedValue({
      data: [
        {
          code: "NSW",
          name: "New South Wales",
          rank: 1,
          compositeScore: 82.4,
          medianPrice: 1185000,
          yoyChange: 5.4,
          irsadDecile: 8,
          suburbCount: 1,
          totalSuburbs: 1,
          notPublishedCount: 0,
          dataQuality: "complete",
          featuredSuburb: {
            salCode2021: "13156",
            suburb: "Parramatta",
            medianPrice: 1185000,
            yoyChange: 5.4,
            seifaDecile: 8,
            rank: 1,
          },
        },
      ],
      macro: {
        yearMonth: "2026-10",
        cashRateTarget: 4.1,
        mortgageOwnerVariableNew: 6.22,
        mortgageOwnerFixedNew: 5.8,
        mortgageInvestorVariableNew: 6.48,
        bankLendingSpread: 2.12,
      },
      meta: { propertyType: "houses", year: 2026 },
    }),
    getAvailableYears: vi.fn().mockResolvedValue([2026, 2025, 2024]),
  };
});

describe("Market Explorer Validators (Zod)", () => {
  it("normalizes valid leaderboard query parameters and converts million-scale max_price", () => {
    const parsed = leaderboardQuerySchema.parse({
      state: "nsw",
      property_type: "UNITS",
      year: "2025",
      sort_by: "composite_score",
      sort_order: "ASC",
      page: "2",
      limit: "100",
      suburbs: "Parramatta, Coogee",
      max_price: "3.5",
      min_seifa: "7",
      observed_only: "true",
      min_inputs: "4",
    });

    expect(parsed).toEqual({
      state: "NSW",
      propertyType: "units",
      year: 2025,
      sortBy: "composite_score",
      sortOrder: "asc",
      page: 2,
      limit: 100,
      query: undefined,
      suburbs: ["Parramatta", "Coogee"],
      maxMedianPrice: 3_500_000,
      minSeifaDecile: 7,
      observedOnly: true,
      minInputs: 4,
    });
  });

  it("treats 'All Australia' and 'all' as undefined state filter", () => {
    expect(leaderboardQuerySchema.parse({ state: "All Australia" }).state).toBeUndefined();
    expect(leaderboardQuerySchema.parse({ state: "all" }).state).toBeUndefined();
  });

  it("rejects invalid state, year, limit, and min_seifa values", () => {
    expect(leaderboardQuerySchema.safeParse({ state: "XYZ" }).success).toBe(false);
    expect(leaderboardQuerySchema.safeParse({ year: "2019" }).success).toBe(false);
    expect(leaderboardQuerySchema.safeParse({ year: "2024abc" }).success).toBe(false);
    expect(leaderboardQuerySchema.safeParse({ limit: "99999" }).success).toBe(false);
    expect(leaderboardQuerySchema.safeParse({ min_seifa: "11" }).success).toBe(false);
    expect(leaderboardQuerySchema.safeParse({ observed_only: "maybe" }).success).toBe(false);
  });

  it("validates 5-digit SAL code, quick-inspect, autocomplete, and states queries", () => {
    expect(salCodeParamSchema.safeParse("13167").success).toBe(true);
    expect(salCodeParamSchema.safeParse("abc").success).toBe(false);
    expect(salCodeParamSchema.safeParse("1234").success).toBe(false);

    expect(
      quickInspectQuerySchema.parse({ property_type: "Units", year: "2024" }),
    ).toEqual({ propertyType: "units", year: 2024 });

    expect(
      autocompleteQuerySchema.parse({ q: "  Parra ", state: "nsw", limit: "15" }),
    ).toEqual({ query: "Parra", state: "NSW", limit: 15 });
    expect(autocompleteQuerySchema.safeParse({ limit: "50" }).success).toBe(false);

    expect(
      statesMarketQuerySchema.parse({ property_type: "houses", year: "2026" }),
    ).toEqual({ propertyType: "houses", year: 2026 });
    expect(statesMarketQuerySchema.safeParse({ year: "2030" }).success).toBe(false);
  });
});

describe("Sliding-Window Rate Limiter", () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it("allows requests within quota and blocks with remaining=0 once exceeded", () => {
    const first = checkRateLimit("10.0.0.1", { limit: 2, windowMs: 60_000 });
    const second = checkRateLimit("10.0.0.1", { limit: 2, windowMs: 60_000 });
    const third = checkRateLimit("10.0.0.1", { limit: 2, windowMs: 60_000 });

    expect(first.allowed).toBe(true);
    expect(first.remaining).toBe(1);
    expect(second.allowed).toBe(true);
    expect(second.remaining).toBe(0);
    expect(third.allowed).toBe(false);
    expect(third.remaining).toBe(0);

    const headers = getRateLimitHeaders(third);
    expect(headers["X-RateLimit-Limit"]).toBe("2");
    expect(headers["X-RateLimit-Remaining"]).toBe("0");
    expect(Number(headers["X-RateLimit-Reset"])).toBeGreaterThan(0);
  });
});

describe("Suburb Data Quality Evaluator", () => {
  it("classifies complete, partial, and limited suburbs accurately", () => {
    expect(
      evaluateSuburbDataQuality({
        dataStatus: "published",
        medianPrice: 1_200_000,
        grossYield: 3.4,
        yoyChange: 4.5,
        salesVolume: 200,
        seifaDecile: 8,
      }),
    ).toEqual({
      level: "complete",
      label: "Lengkap",
      availableInputs: 5,
      totalInputs: 5,
    });

    expect(
      evaluateSuburbDataQuality({
        dataStatus: "published",
        medianPrice: 900_000,
        grossYield: null,
        yoyChange: 2.1,
        salesVolume: null,
        seifaDecile: 6,
      }),
    ).toEqual({
      level: "partial",
      label: "Sebagian",
      availableInputs: 3,
      totalInputs: 5,
    });

    expect(
      evaluateSuburbDataQuality({
        dataStatus: "not_published",
        medianPrice: null,
        grossYield: null,
        yoyChange: null,
        salesVolume: null,
        seifaDecile: 7,
      }),
    ).toEqual({
      level: "limited",
      label: "Terbatas",
      availableInputs: 1,
      totalInputs: 5,
    });
  });
});

describe("Market Explorer Route Handlers", () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it("returns 400 Bad Request on invalid query/path parameters across endpoints", async () => {
    const { GET: getLeaderboardRoute } = await import(
      "@/app/api/suburbs/leaderboard/route"
    );
    const { GET: getStatesRoute } = await import(
      "@/app/api/suburbs/states/route"
    );
    const { GET: getQuickInspectRoute } = await import(
      "@/app/api/suburbs/[code]/quick-inspect/route"
    );
    const { GET: getAutocompleteRoute } = await import(
      "@/app/api/suburbs/autocomplete/route"
    );

    const badLeaderboard = await getLeaderboardRoute(
      new NextRequest(
        "http://localhost:3000/api/suburbs/leaderboard?state=INVALID&year=1999",
      ),
    );
    expect(badLeaderboard.status).toBe(400);
    const badLeaderboardBody = await badLeaderboard.json();
    expect(badLeaderboardBody.details.length).toBeGreaterThanOrEqual(2);

    const badStates = await getStatesRoute(
      new NextRequest(
        "http://localhost:3000/api/suburbs/states?property_type=land",
      ),
    );
    expect(badStates.status).toBe(400);

    const badQuickInspect = await getQuickInspectRoute(
      new NextRequest(
        "http://localhost:3000/api/suburbs/invalid/quick-inspect",
      ),
      { params: Promise.resolve({ code: "invalid" }) },
    );
    expect(badQuickInspect.status).toBe(400);

    const badAutocomplete = await getAutocompleteRoute(
      new NextRequest(
        "http://localhost:3000/api/suburbs/autocomplete?q=Parra&limit=99",
      ),
    );
    expect(badAutocomplete.status).toBe(400);
  });

  it("returns 200 with rate-limit headers for valid states, leaderboard, and quick-inspect requests", async () => {
    const { GET: getLeaderboardRoute } = await import(
      "@/app/api/suburbs/leaderboard/route"
    );
    const { GET: getStatesRoute } = await import(
      "@/app/api/suburbs/states/route"
    );
    const { GET: getQuickInspectRoute } = await import(
      "@/app/api/suburbs/[code]/quick-inspect/route"
    );

    const statesRes = await getStatesRoute(
      new NextRequest(
        "http://localhost:3000/api/suburbs/states?property_type=houses&year=2026",
      ),
    );
    expect(statesRes.status).toBe(200);
    expect(statesRes.headers.get("X-RateLimit-Limit")).toBe("120");
    const statesBody = await statesRes.json();
    expect(statesBody.data[0].code).toBe("NSW");
    expect(statesBody.macro.cashRateTarget).toBe(4.1);

    const leaderboardRes = await getLeaderboardRoute(
      new NextRequest(
        "http://localhost:3000/api/suburbs/leaderboard?state=NSW&sort_by=composite_score&observed_only=true",
      ),
    );
    expect(leaderboardRes.status).toBe(200);
    const lbBody = await leaderboardRes.json();
    expect(lbBody.data[0].compositeScore).toBe(84.5);

    const inspectRes = await getQuickInspectRoute(
      new NextRequest(
        "http://localhost:3000/api/suburbs/13156/quick-inspect?property_type=houses",
      ),
      { params: Promise.resolve({ code: "13156" }) },
    );
    expect(inspectRes.status).toBe(200);
    const inspectBody = await inspectRes.json();
    expect(inspectBody.data.schools.nearestEliteSchool).toBe(
      "Parramatta High School",
    );
    expect(inspectBody.data.crime.ratePer100kPop).toBe(1470);
  });

  it("returns 401 Unauthorized on protected suburb endpoints when unauthenticated", async () => {
    const { NextResponse } = await import("next/server");
    mockRequireAuth.mockResolvedValueOnce({
      user: null,
      errorResponse: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      ),
    });

    const { GET: getLeaderboardRoute } = await import(
      "@/app/api/suburbs/leaderboard/route"
    );
    const res = await getLeaderboardRoute(
      new NextRequest("http://localhost:3000/api/suburbs/leaderboard"),
    );
    expect(res.status).toBe(401);
  });

  it("returns 429 Too Many Requests when client exceeds rate limit", async () => {
    const { GET: getYearsRoute } = await import(
      "@/app/api/suburbs/years/route"
    );

    const headers = { "x-forwarded-for": "203.0.113.55" };
    for (let i = 0; i < 120; i++) {
      const res = await getYearsRoute(
        new NextRequest("http://localhost:3000/api/suburbs/years", { headers }),
      );
      expect(res.status).toBe(200);
    }

    const blocked = await getYearsRoute(
      new NextRequest("http://localhost:3000/api/suburbs/years", { headers }),
    );
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("X-RateLimit-Remaining")).toBe("0");
    expect(blocked.headers.get("Retry-After")).toBeDefined();
  });
});
