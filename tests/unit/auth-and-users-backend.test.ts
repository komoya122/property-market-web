import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { hashSessionToken } from "@/lib/auth/session";
import {
  adminUserPatchSchema,
  loginSchema,
  preferencesUpdateSchema,
  signupSchema,
  watchlistCreateSchema,
} from "@/lib/validators/auth";
import { resetRateLimitStore } from "@/lib/rate-limit";

const mockAuthQueries = vi.hoisted(() => ({
  checkUserConflict: vi.fn(),
  createUserAccount: vi.fn(),
  findUserByEmailOrUsername: vi.fn(),
  getUserPreferences: vi.fn(),
  upsertUserPreferences: vi.fn(),
}));

const mockSessionFns = vi.hoisted(() => ({
  createSession: vi.fn(),
  revokeSession: vi.fn(),
  extractSessionToken: vi.fn(),
  requireAuth: vi.fn(),
  requireAdmin: vi.fn(),
}));

const mockWatchlistQueries = vi.hoisted(() => ({
  listUserWatchlist: vi.fn(),
  addSuburbToWatchlist: vi.fn(),
  updateWatchlistNote: vi.fn(),
  removeWatchlistItem: vi.fn(),
}));

const mockAdminQueries = vi.hoisted(() => ({
  getAdminOverview: vi.fn(),
  listAdminUsers: vi.fn(),
  updateAdminUser: vi.fn(),
}));

const mockAnalyticsQueries = vi.hoisted(() => ({
  getSuburbPreview: vi.fn(),
}));

vi.mock("@/lib/db/queries/auth", () => mockAuthQueries);
vi.mock("@/lib/db/queries/watchlist", () => mockWatchlistQueries);
vi.mock("@/lib/db/queries/admin", () => mockAdminQueries);

vi.mock("@/lib/auth/session", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/auth/session")>();
  return {
    ...actual,
    createSession: mockSessionFns.createSession,
    revokeSession: mockSessionFns.revokeSession,
    extractSessionToken: mockSessionFns.extractSessionToken,
    requireAuth: mockSessionFns.requireAuth,
    requireAdmin: mockSessionFns.requireAdmin,
  };
});

vi.mock("@/lib/db/queries/analytics", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/db/queries/analytics")>();
  return {
    ...actual,
    getSuburbPreview: mockAnalyticsQueries.getSuburbPreview,
  };
});

describe("Auth Password Hashing & Session Token", () => {
  it("hashes password with random salt and verifies securely", async () => {
    const hash1 = await hashPassword("SuperSecret123!");
    const hash2 = await hashPassword("SuperSecret123!");

    expect(hash1).toMatch(/^scrypt:[0-9a-f]+:[0-9a-f]+$/);
    expect(hash1).not.toBe(hash2);
    expect(await verifyPassword("SuperSecret123!", hash1)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash1)).toBe(false);
    expect(await verifyPassword("SuperSecret123!", "invalid-format")).toBe(false);
  });

  it("produces deterministic 64-char SHA/HMAC hex for session tokens", () => {
    const digest = hashSessionToken("sample-token");
    expect(digest).toMatch(/^[0-9a-f]{64}$/);
    expect(digest).toBe(hashSessionToken("sample-token"));
    expect(digest).not.toBe(hashSessionToken("different-token"));
  });
});

describe("Auth, Watchlist & Admin Validators (Zod)", () => {
  it("normalizes username and email in signupSchema and rejects invalid usernames", () => {
    const valid = signupSchema.parse({
      username: "  Komoya_122 ",
      email: "  User@Example.COM ",
      name: "  Komoya  ",
      password: "Password123!",
    });

    expect(valid).toEqual({
      username: "komoya_122",
      email: "user@example.com",
      name: "Komoya",
      password: "Password123!",
    });

    expect(
      signupSchema.safeParse({
        username: "ab",
        email: "user@example.com",
        name: "A",
        password: "Password123!",
      }).success,
    ).toBe(false);

    expect(
      signupSchema.safeParse({
        username: "bad user!",
        email: "user@example.com",
        name: "A",
        password: "Password123!",
      }).success,
    ).toBe(false);
  });

  it("validates login, watchlist, preferences, and admin user patch schemas", () => {
    expect(
      loginSchema.parse({ identifier: "  Komoya_122 ", password: "secret" }),
    ).toEqual({ identifier: "komoya_122", password: "secret" });
    expect(
      loginSchema.parse({ identifier: "  @Komoya_122 ", password: "secret" }),
    ).toEqual({ identifier: "komoya_122", password: "secret" });
    expect(
      loginSchema.parse({ username: "Komoya_122", password: "secret" }),
    ).toEqual({ identifier: "komoya_122", password: "secret" });
    expect(
      loginSchema.parse({ email: "User@Example.com", password: "secret" }),
    ).toEqual({ identifier: "user@example.com", password: "secret" });

    expect(
      watchlistCreateSchema.safeParse({ salCode2021: "13156", notes: "Watch" })
        .success,
    ).toBe(true);
    expect(
      watchlistCreateSchema.safeParse({ salCode2021: "abc" }).success,
    ).toBe(false);

    expect(
      preferencesUpdateSchema.parse({
        defaultState: "",
        defaultPropertyType: "units",
        theme: "dark",
      }),
    ).toEqual({
      defaultState: null,
      defaultPropertyType: "units",
      theme: "dark",
    });

    expect(adminUserPatchSchema.safeParse({}).success).toBe(false);
    expect(adminUserPatchSchema.safeParse({ role: "admin" }).success).toBe(true);
  });
});

describe("Auth, Preview, Watchlist & Admin Route Handlers", () => {
  beforeEach(() => {
    resetRateLimitStore();
    vi.clearAllMocks();
  });

  it("handles POST /api/auth/signup conflict (409) and success (201 with httpOnly cookie)", async () => {
    const { POST: signupPost } = await import("@/app/api/auth/signup/route");

    mockAuthQueries.checkUserConflict.mockResolvedValueOnce("username");
    const conflictRes = await signupPost(
      new NextRequest("http://localhost:3000/api/auth/signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          username: "komoya_122",
          email: "komoya@example.com",
          name: "Komoya",
          password: "Password123!",
        }),
      }),
    );
    expect(conflictRes.status).toBe(409);

    mockAuthQueries.checkUserConflict.mockResolvedValueOnce(null);
    mockAuthQueries.createUserAccount.mockResolvedValueOnce({
      id: "11111111-1111-4111-8111-111111111111",
      username: "komoya_122",
      email: "komoya@example.com",
      name: "Komoya",
      role: "user",
      isActive: true,
      createdAt: new Date("2026-11-30T00:00:00Z"),
    });
    mockSessionFns.createSession.mockResolvedValueOnce({
      rawToken: "raw-session-token",
      expiresAt: new Date("2026-12-07T00:00:00Z"),
    });

    const createdRes = await signupPost(
      new NextRequest("http://localhost:3000/api/auth/signup", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          username: "komoya_122",
          email: "komoya@example.com",
          name: "Komoya",
          password: "Password123!",
        }),
      }),
    );
    expect(createdRes.status).toBe(201);
    const body = await createdRes.json();
    expect(body.user.username).toBe("komoya_122");
    expect(body.user.role).toBe("user");
    expect(createdRes.headers.get("set-cookie")).toContain("pm_session=raw-session-token");
    expect(createdRes.headers.get("set-cookie")).toContain("HttpOnly");
  });

  it("handles POST /api/auth/login with username/email and rejects disabled accounts (403)", async () => {
    const { POST: loginPost } = await import("@/app/api/auth/login/route");
    const validHash = await hashPassword("Password123!");

    mockAuthQueries.findUserByEmailOrUsername.mockResolvedValueOnce({
      id: "11111111-1111-4111-8111-111111111111",
      username: "komoya_122",
      email: "komoya@example.com",
      name: "Komoya",
      passwordHash: validHash,
      role: "user",
      isActive: false,
      createdAt: new Date("2026-11-30T00:00:00Z"),
    });

    const disabledRes = await loginPost(
      new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          identifier: "komoya_122",
          password: "Password123!",
        }),
      }),
    );
    expect(disabledRes.status).toBe(403);

    mockAuthQueries.findUserByEmailOrUsername.mockResolvedValueOnce({
      id: "11111111-1111-4111-8111-111111111111",
      username: "komoya_122",
      email: "komoya@example.com",
      name: "Komoya",
      passwordHash: validHash,
      role: "user",
      isActive: true,
      createdAt: new Date("2026-11-30T00:00:00Z"),
    });
    mockSessionFns.createSession.mockResolvedValueOnce({
      rawToken: "login-token",
      expiresAt: new Date("2026-12-07T00:00:00Z"),
    });

    const okRes = await loginPost(
      new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          identifier: "komoya_122",
          password: "Password123!",
        }),
      }),
    );
    expect(okRes.status).toBe(200);
    const okBody = await okRes.json();
    expect(okBody.user.passwordHash).toBeUndefined();
    expect(okRes.headers.get("set-cookie")).toContain("pm_session=login-token");
  });

  it("protects /api/watchlist and scopes operations to session user", async () => {
    const { GET: watchlistGet, POST: watchlistPost } = await import(
      "@/app/api/watchlist/route"
    );

    mockSessionFns.requireAuth.mockResolvedValueOnce({
      user: null,
      errorResponse: new Response(JSON.stringify({ error: "Authentication required." }), {
        status: 401,
      }),
    });
    const unauthRes = await watchlistGet(
      new NextRequest("http://localhost:3000/api/watchlist"),
    );
    expect(unauthRes.status).toBe(401);

    mockSessionFns.requireAuth.mockResolvedValueOnce({
      user: {
        id: "11111111-1111-4111-8111-111111111111",
        username: "komoya_122",
        email: "komoya@example.com",
        name: "Komoya",
        role: "user",
        isActive: true,
        createdAt: new Date(),
      },
      errorResponse: null,
    });
    mockWatchlistQueries.addSuburbToWatchlist.mockResolvedValueOnce({
      status: "created",
      id: 42,
    });

    const createRes = await watchlistPost(
      new NextRequest("http://localhost:3000/api/watchlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          salCode2021: "13156",
          notes: "Strong growth corridor",
          userId: "99999999-9999-4999-8999-999999999999",
        }),
      }),
    );
    expect(createRes.status).toBe(201);
    expect(mockWatchlistQueries.addSuburbToWatchlist).toHaveBeenCalledWith(
      "11111111-1111-4111-8111-111111111111",
      "13156",
      "Strong growth corridor",
    );
  });

  it("enforces admin role on /api/admin/overview and /api/admin/users/[id]", async () => {
    const { GET: adminOverviewGet } = await import(
      "@/app/api/admin/overview/route"
    );
    const { PATCH: adminUserPatch } = await import(
      "@/app/api/admin/users/[id]/route"
    );

    mockSessionFns.requireAdmin.mockResolvedValueOnce({
      user: null,
      errorResponse: new Response(
        JSON.stringify({ error: "Administrator access required." }),
        { status: 403 },
      ),
    });
    const forbiddenRes = await adminOverviewGet(
      new NextRequest("http://localhost:3000/api/admin/overview"),
    );
    expect(forbiddenRes.status).toBe(403);

    mockSessionFns.requireAdmin.mockResolvedValueOnce({
      user: {
        id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        username: "admin",
        email: "admin@example.com",
        name: "Admin",
        role: "admin",
        isActive: true,
        createdAt: new Date(),
      },
      errorResponse: null,
    });
    mockAdminQueries.updateAdminUser.mockResolvedValueOnce({
      status: "self_lockout_forbidden",
    });

    const selfDemoteRes = await adminUserPatch(
      new NextRequest(
        "http://localhost:3000/api/admin/users/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        {
          method: "PATCH",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ role: "user" }),
        },
      ),
      {
        params: Promise.resolve({
          id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        }),
      },
    );
    expect(selfDemoteRes.status).toBe(400);
  });

  it("serves lightweight public suburb preview at GET /api/suburbs/[code]/preview", async () => {
    const { GET: previewGet } = await import(
      "@/app/api/suburbs/[code]/preview/route"
    );

    mockAnalyticsQueries.getSuburbPreview.mockResolvedValueOnce({
      identity: {
        salCode2021: "13156",
        suburbName: "Parramatta",
        stateCode: "NSW",
        stateName: "New South Wales",
        postcode: "2150",
      },
      marketPreview: {
        propertyType: "Houses",
        medianPrice: 1185000,
        priceChange12mPct: 5.4,
        dataStatus: "published",
      },
      seifaPreview: { irsadDecile: 8 },
      dataQuality: {
        level: "complete",
        label: "Lengkap",
        availableInputs: 5,
        totalInputs: 5,
      },
      requiresAuthForFullDetails: true,
      disclaimer: "Indicative market overview, not a statutory property valuation.",
    });

    const res = await previewGet(
      new NextRequest(
        "http://localhost:3000/api/suburbs/13156/preview?property_type=houses",
      ),
      { params: Promise.resolve({ code: "13156" }) },
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.identity.salCode2021).toBe("13156");
    expect(body.data.requiresAuthForFullDetails).toBe(true);
    expect(body.data.schools).toBeUndefined();
    expect(body.data.crime).toBeUndefined();
  });
});
