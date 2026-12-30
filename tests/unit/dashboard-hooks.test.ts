import { describe, expect, it } from "vitest";
import {
  filterQualitySuburbs,
  rankSuburbsByState,
} from "@/components/home/hooks/useDashboardData";
import { DEFAULT_QUALITY_FILTERS } from "@/components/filters/FilterQualityRisk";
import type { SuburbLeaderboardItem } from "@/types/market";

function makeItem(
  id: string,
  suburb: string,
  state: SuburbLeaderboardItem["state"],
  overrides: Partial<SuburbLeaderboardItem> = {},
): SuburbLeaderboardItem {
  return {
    id,
    rank: 99,
    suburb,
    state,
    medianPrice: 1_200_000,
    medianRent: 700,
    grossYield: 3.1,
    volume: 45,
    yoyChange: 5.5,
    seifaDecile: 8,
    colorHex: "#EA580C",
    dataStatus: "published",
    coordinates: { x: 151.0, y: -33.8 },
    ...overrides,
  };
}

describe("useDashboardData pure helpers", () => {
  it("filters suburbs by observedOnly, maximumMedianPrice, and minimumSeifaDecile", () => {
    const suburbs = [
      makeItem("1", "Coogee", "NSW", { medianPrice: 3_400_000, seifaDecile: 10 }),
      makeItem("2", "Parramatta", "NSW", { medianPrice: 1_100_000, seifaDecile: 7 }),
      makeItem("3", "Mt Druitt", "NSW", { medianPrice: 900_000, seifaDecile: 2 }),
      makeItem("4", "Unpublished", "NSW", { dataStatus: "not_published", medianPrice: null }),
    ];

    const filtered = filterQualitySuburbs(suburbs, {
      ...DEFAULT_QUALITY_FILTERS,
      observedOnly: true,
      maximumMedianPrice: 2.0,
      minimumSeifaDecile: 5,
    });

    expect(filtered.map((item) => item.id)).toEqual(["2"]);
  });

  it("excludes unpublished/null-price suburbs when strict Max Median Price or IRSAD filter is active (BUG-06)", () => {
    const suburbs = [
      makeItem("1", "Bondi Beach", "NSW", { medianPrice: 4_500_000, seifaDecile: 10 }),
      makeItem("2", "Unpublished Elite", "NSW", {
        dataStatus: "not_published",
        medianPrice: null,
        seifaDecile: 10,
      }),
      makeItem("3", "Missing SEIFA", "NSW", { medianPrice: 450_000, seifaDecile: null }),
    ];

    const strictFiltered = filterQualitySuburbs(suburbs, {
      ...DEFAULT_QUALITY_FILTERS,
      state: "NSW",
      maximumMedianPrice: 0.5,
      minimumSeifaDecile: 10,
    });

    expect(strictFiltered).toEqual([]);
  });

  it("ranks suburbs independently within each state", () => {
    const suburbs = [
      makeItem("nsw-1", "Bondi", "NSW", { medianPrice: 3_800_000, yoyChange: 8.2 }),
      makeItem("nsw-2", "Auburn", "NSW", { medianPrice: 1_100_000, yoyChange: 3.0 }),
      makeItem("vic-1", "Toorak", "VIC", { medianPrice: 4_500_000, yoyChange: 7.4 }),
    ];

    const ranked = rankSuburbsByState(suburbs);
    const byId = new Map(ranked.map((item) => [item.id, item.rank]));

    expect(byId.get("nsw-1")).toBe(1);
    expect(byId.get("nsw-2")).toBe(2);
    expect(byId.get("vic-1")).toBe(1);
  });
});
