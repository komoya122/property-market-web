import { describe, it, expect } from "vitest";
import { getAvailableYears, getLeaderboard } from "@/lib/db/queries/analytics";

describe("Analytics Engine - Leaderboard", () => {
  it("harus mengembalikan data leaderboard dengan nilai default (Houses, sorted by median_price desc)", async () => {
    const res = await getLeaderboard();

    expect(res).toBeDefined();
    expect(res.data).toBeInstanceOf(Array);
    expect(res.data.length).toBeGreaterThan(0);
    expect(res.pagination).toBeDefined();
    expect(res.pagination.currentPage).toBe(1);

    // Cek urutan median price (descending)
    for (let i = 0; i < res.data.length - 1; i++) {
      const current = res.data[i]?.medianPrice ?? 0;
      const next = res.data[i + 1]?.medianPrice ?? 0;
      expect(current).toBeGreaterThanOrEqual(next);
    }
  });

  it("harus memfilter berdasarkan State (misal: NSW)", async () => {
    const res = await getLeaderboard({ state: "NSW" });

    expect(res.data.length).toBeGreaterThan(0);
    for (const item of res.data) {
      expect(item.state).toBe("NSW");
    }
  });

  it("harus mendukung filter tipe properti (Units)", async () => {
    const res = await getLeaderboard({ propertyType: "units" });

    expect(res.data.length).toBeGreaterThan(0);
    for (const item of res.data) {
      expect(item.propertyType.toLowerCase()).toBe("units");
    }
  });

  it("harus mendukung pengurutan berdasarkan YoY Change %", async () => {
    const res = await getLeaderboard({
      sortBy: "yoy_change",
      sortOrder: "desc",
    });

    expect(res.data.length).toBeGreaterThan(0);
    for (let i = 0; i < res.data.length - 1; i++) {
      const current = res.data[i]?.yoyChange ?? -999;
      const next = res.data[i + 1]?.yoyChange ?? -999;
      expect(current).toBeGreaterThanOrEqual(next);
    }
  });

  it("harus menerapkan paginasi dengan batas limit yang ditentukan", async () => {
    const limit = 5;
    const res = await getLeaderboard({ page: 1, limit });

    expect(res.data.length).toBeLessThanOrEqual(limit);
    expect(res.pagination.limit).toBe(limit);
    expect(res.pagination.currentPage).toBe(1);
  });

  it("mengembalikan satu record periode terbaru per suburb", async () => {
    const res = await getLeaderboard({ limit: 10_000 });
    const suburbCodes = res.data.map((item) => item.salCode2021);

    expect(res.pagination.totalItems).toBeLessThanOrEqual(10_381);
    expect(new Set(suburbCodes).size).toBe(suburbCodes.length);
  });

  it("harus mengembalikan daftar tahun yang tersedia di database secara dinamis", async () => {
    const years = await getAvailableYears();
    expect(Array.isArray(years)).toBe(true);
    expect(years.length).toBeGreaterThan(0);
    expect(years[0]).toBeGreaterThanOrEqual(2021);
    expect(years[years.length - 1]).toBeGreaterThanOrEqual(2021);
    // Verifikasi urutan menurun (descending)
    for (let i = 0; i < years.length - 1; i++) {
      expect(years[i]).toBeGreaterThanOrEqual(years[i + 1] ?? Number.NEGATIVE_INFINITY);
    }
  });

  it("harus mendukung filter berdasarkan tahun tertentu (misal: 2024)", async () => {
    const res = await getLeaderboard({ year: 2024, limit: 20 });
    expect(res.data.length).toBeGreaterThan(0);
  });
});
