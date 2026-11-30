import { and, desc, eq, gt, ilike, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  appSessions,
  appUsers,
  dimSuburb,
  factMacroCashRate,
  factPropertySales,
} from "@/lib/db/schema";
import { revokeAllUserSessions } from "@/lib/auth/session";
import type { PublicUserDto } from "@/lib/db/queries/auth";

export interface AdminStateCoverageItem {
  stateCode: string;
  stateName: string;
  totalSuburbs: number;
  publishedHouses: number;
  publishedUnits: number;
  notPublishedHouses: number;
}

export interface AdminOverviewDto {
  users: {
    totalUsers: number;
    activeUsers: number;
    adminUsers: number;
    activeSessions: number;
  };
  dataCoverage: {
    totalSuburbs: number;
    states: AdminStateCoverageItem[];
  };
  system: {
    database: "connected";
    latestSalesYear: number | null;
    latestMacroMonth: string | null;
  };
}

export async function getAdminOverview(): Promise<AdminOverviewDto> {
  const now = new Date();

  const [
    userCountsRows,
    sessionCountRows,
    stateCoverageRows,
    latestSalesRows,
    latestMacroRows,
  ] = await Promise.all([
    db
      .select({
        totalUsers: sql<number>`count(*)`,
        activeUsers: sql<number>`count(*) filter (where ${appUsers.isActive} = true)`,
        adminUsers: sql<number>`count(*) filter (where ${appUsers.role} = 'admin')`,
      })
      .from(appUsers),
    db
      .select({ count: sql<number>`count(*)` })
      .from(appSessions)
      .where(gt(appSessions.expiresAt, now)),
    db
      .select({
        stateCode: dimSuburb.stateCode,
        stateName: dimSuburb.stateName,
        totalSuburbs: sql<number>`count(distinct ${dimSuburb.salCode2021})`,
        publishedHouses: sql<number>`count(distinct case when lower(${factPropertySales.propertyType}) = 'houses' and ${factPropertySales.dataStatus} <> 'not_published' then ${dimSuburb.salCode2021} end)`,
        publishedUnits: sql<number>`count(distinct case when lower(${factPropertySales.propertyType}) = 'units' and ${factPropertySales.dataStatus} <> 'not_published' then ${dimSuburb.salCode2021} end)`,
      })
      .from(dimSuburb)
      .leftJoin(
        factPropertySales,
        eq(dimSuburb.salCode2021, factPropertySales.salCode2021),
      )
      .groupBy(dimSuburb.stateCode, dimSuburb.stateName)
      .orderBy(dimSuburb.stateCode),
    db
      .select({ maxYear: sql<number | null>`max(${factPropertySales.periodYear})` })
      .from(factPropertySales),
    db
      .select({ yearMonth: factMacroCashRate.yearMonth })
      .from(factMacroCashRate)
      .orderBy(desc(factMacroCashRate.yearMonth))
      .limit(1),
  ]);

  const states: AdminStateCoverageItem[] = stateCoverageRows.map((row) => {
    const totalSuburbs = Number(row.totalSuburbs ?? 0);
    const publishedHouses = Number(row.publishedHouses ?? 0);
    return {
      stateCode: row.stateCode,
      stateName: row.stateName,
      totalSuburbs,
      publishedHouses,
      publishedUnits: Number(row.publishedUnits ?? 0),
      notPublishedHouses: Math.max(0, totalSuburbs - publishedHouses),
    };
  });

  const totalSuburbs = states.reduce((sum, s) => sum + s.totalSuburbs, 0);
  const userCounts = userCountsRows[0];

  return {
    users: {
      totalUsers: Number(userCounts?.totalUsers ?? 0),
      activeUsers: Number(userCounts?.activeUsers ?? 0),
      adminUsers: Number(userCounts?.adminUsers ?? 0),
      activeSessions: Number(sessionCountRows[0]?.count ?? 0),
    },
    dataCoverage: {
      totalSuburbs,
      states,
    },
    system: {
      database: "connected",
      latestSalesYear: latestSalesRows[0]?.maxYear ?? null,
      latestMacroMonth: latestMacroRows[0]?.yearMonth ?? null,
    },
  };
}

export async function listAdminUsers(params: {
  q?: string;
  role?: "user" | "admin";
  page: number;
  limit: number;
}): Promise<{
  data: PublicUserDto[];
  pagination: {
    currentPage: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}> {
  const conditions: SQL[] = [];

  if (params.q) {
    const pattern = `%${params.q}%`;
    const searchCond = or(
      ilike(appUsers.username, pattern),
      ilike(appUsers.email, pattern),
      ilike(appUsers.name, pattern),
    );
    if (searchCond) conditions.push(searchCond);
  }

  if (params.role) {
    conditions.push(eq(appUsers.role, params.role));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  const offset = (params.page - 1) * params.limit;

  const [countRows, userRows] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)` })
      .from(appUsers)
      .where(whereClause),
    db
      .select({
        id: appUsers.id,
        username: appUsers.username,
        email: appUsers.email,
        name: appUsers.name,
        role: appUsers.role,
        isActive: appUsers.isActive,
        createdAt: appUsers.createdAt,
      })
      .from(appUsers)
      .where(whereClause)
      .orderBy(desc(appUsers.createdAt))
      .limit(params.limit)
      .offset(offset),
  ]);

  const totalItems = Number(countRows[0]?.count ?? 0);

  return {
    data: userRows.map((row) => ({
      id: row.id,
      username: row.username,
      email: row.email,
      name: row.name,
      role: row.role === "admin" ? "admin" : "user",
      isActive: row.isActive,
      createdAt: row.createdAt,
    })),
    pagination: {
      currentPage: params.page,
      limit: params.limit,
      totalItems,
      totalPages: Math.ceil(totalItems / params.limit) || 1,
    },
  };
}

export async function updateAdminUser(
  targetUserId: string,
  actingAdminId: string,
  patch: {
    role?: "user" | "admin";
    isActive?: boolean;
  },
): Promise<
  | { status: "self_lockout_forbidden" }
  | { status: "not_found" }
  | { status: "updated"; user: PublicUserDto }
> {
  if (
    targetUserId === actingAdminId &&
    (patch.role === "user" || patch.isActive === false)
  ) {
    return { status: "self_lockout_forbidden" };
  }

  const updateSet: {
    role?: string;
    isActive?: boolean;
    updatedAt: Date;
  } = {
    updatedAt: new Date(),
  };

  if (patch.role !== undefined) updateSet.role = patch.role;
  if (patch.isActive !== undefined) updateSet.isActive = patch.isActive;

  const updated = await db
    .update(appUsers)
    .set(updateSet)
    .where(eq(appUsers.id, targetUserId))
    .returning({
      id: appUsers.id,
      username: appUsers.username,
      email: appUsers.email,
      name: appUsers.name,
      role: appUsers.role,
      isActive: appUsers.isActive,
      createdAt: appUsers.createdAt,
    });

  const row = updated[0];
  if (!row) {
    return { status: "not_found" };
  }

  if (patch.isActive === false || patch.role !== undefined) {
    await revokeAllUserSessions(targetUserId);
  }

  return {
    status: "updated",
    user: {
      id: row.id,
      username: row.username,
      email: row.email,
      name: row.name,
      role: row.role === "admin" ? "admin" : "user",
      isActive: row.isActive,
      createdAt: row.createdAt,
    },
  };
}
