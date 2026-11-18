import { describe, expect, it } from "vitest";
import {
  CHOROPLETH_COLORS,
  getChoroplethColor,
  NO_DATA_COLOR,
} from "@/lib/geo/choropleth";

describe("choropleth color scale", () => {
  it("uses sequential colors across published price values", () => {
    const values = [400_000, 800_000, 1_200_000, 1_600_000, 2_000_000, 2_400_000, 2_800_000];
    const colors = values.map((value) =>
      getChoroplethColor(value, values, "linear"),
    );

    expect(new Set(colors).size).toBe(CHOROPLETH_COLORS.length);
    expect(colors[0]).toBe(CHOROPLETH_COLORS[0]);
    expect(colors.at(-1)).toBe(CHOROPLETH_COLORS.at(-1));
  });

  it("uses logarithmic ranges by default and handles one-price datasets", () => {
    expect(getChoroplethColor(2_000_000, [100_000, 2_000_000])).toBe(
      CHOROPLETH_COLORS[6],
    );
    expect(getChoroplethColor(2_000_000, [2_000_000])).toBe(
      CHOROPLETH_COLORS[2],
    );
  });

  it("uses a neutral fill for unpublished or invalid prices", () => {
    expect(getChoroplethColor(null, [100_000, 2_000_000])).toBe(NO_DATA_COLOR);
    expect(getChoroplethColor(Number.NaN, [100_000])).toBe(NO_DATA_COLOR);
    expect(getChoroplethColor(0, [100_000])).toBe(NO_DATA_COLOR);
  });
});
