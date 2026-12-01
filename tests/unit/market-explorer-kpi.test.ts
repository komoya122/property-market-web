import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MarketSummaryCards } from "@/components/home/MarketSummaryCards";
import { SuburbLeaderboard } from "@/components/home/SuburbLeaderboard";
import { DEFAULT_QUALITY_FILTERS } from "@/components/filters/FilterQualityRisk";
import type { SuburbLeaderboardItem } from "@/types/market";

const SAMPLE_SUBURBS: SuburbLeaderboardItem[] = [
  {
    id: "30101",
    rank: 1,
    suburb: "Bahrs Scrub",
    state: "QLD",
    medianPrice: 662000,
    medianRent: 570,
    grossYield: 4.5,
    yoyChange: 0.7,
    volume: 120,
    seifaDecile: 7,
    colorHex: "#F6844F",
    dataStatus: "published",
    coordinates: { x: 153.1, y: -27.7 },
  },
  {
    id: "10202",
    rank: 2,
    suburb: "Coogee",
    state: "NSW",
    medianPrice: 1498000,
    medianRent: 1050,
    grossYield: 3.1,
    yoyChange: 4.2,
    volume: 80,
    seifaDecile: 10,
    colorHex: "#F46523",
    dataStatus: "published",
    coordinates: { x: 151.25, y: -33.92 },
  },
  {
    id: "20303",
    rank: 3,
    suburb: "Unpublished Suburb",
    state: "VIC",
    medianPrice: null,
    medianRent: null,
    grossYield: null,
    yoyChange: null,
    volume: null,
    seifaDecile: 5,
    colorHex: "#BCBCBC",
    dataStatus: "not_published",
    coordinates: { x: 144.96, y: -37.81 },
  },
];

describe("MarketSummaryCards & Top Suburbs Leaderboard [Market Explorer]", () => {
  it("computes average median price, total sales volume, avg gross yield, and suburb coverage across All Australia", () => {
    const markup = renderToStaticMarkup(
      React.createElement(MarketSummaryCards, {
        propertyType: "houses",
        selectedState: "All Australia",
        suburbs: SAMPLE_SUBURBS,
        allSuburbs: SAMPLE_SUBURBS,
        sortBy: "rank",
        onSortChange: () => {},
        qualityFilters: DEFAULT_QUALITY_FILTERS,
        onQualityFiltersChange: () => {},
        onReset: () => {},
      }),
    );

    expect(markup).toContain("Market Explorer");
    // Avg of 662,000 and 1,498,000 = 1,080,000 -> $1.08m
    expect(markup).toContain("$1.08m");
    // Total sales volume = 120 + 80 = 200
    expect(markup).toContain("200");
    // Avg yield = (4.5 + 3.1) / 2 = 3.80%
    expect(markup).toContain("3.80%");
    // Coverage = 2 of 3 (66.7%)
    expect(markup).toContain("of 3");
    expect(markup).toContain("66.7%");
  });

  it("renders Top states when All Australia is selected and Top suburbs when a state is selected", () => {
    const nationalMarkup = renderToStaticMarkup(
      React.createElement(SuburbLeaderboard, {
        propertyType: "houses",
        selectedState: "All Australia",
        suburbs: SAMPLE_SUBURBS,
        allSuburbs: SAMPLE_SUBURBS,
        selectedSuburb: null,
        onSuburbSelect: () => {},
        onHoverStateChange: () => {},
        scaleType: "log",
        selectedYear: "2026",
        viewVariant: "top-suburbs",
      }),
    );

    expect(nationalMarkup).toContain("Top states");
    expect(nationalMarkup).toContain("2026");
    expect(nationalMarkup).toContain("Rank");
    expect(nationalMarkup).toContain("State");
    expect(nationalMarkup).toContain("Median");
    expect(nationalMarkup).toContain("YoY");
    expect(nationalMarkup).toContain("IRSAD");
    expect(nationalMarkup).toContain("NSW");
    expect(nationalMarkup).toContain("QLD");

    const stateMarkup = renderToStaticMarkup(
      React.createElement(SuburbLeaderboard, {
        propertyType: "houses",
        selectedState: "QLD",
        suburbs: SAMPLE_SUBURBS,
        allSuburbs: SAMPLE_SUBURBS,
        selectedSuburb: null,
        onSuburbSelect: () => {},
        onHoverStateChange: () => {},
        scaleType: "log",
        selectedYear: "2026",
        viewVariant: "top-suburbs",
      }),
    );

    expect(stateMarkup).toContain("Top suburbs · QLD");
    expect(stateMarkup).toContain("Rank");
    expect(stateMarkup).toContain("Suburb");
    expect(stateMarkup).toContain("State");
    expect(stateMarkup).toContain("Median");
    expect(stateMarkup).toContain("YoY");
    expect(stateMarkup).toContain("IRSAD");
    expect(stateMarkup).toContain("Bahrs Scrub");
    expect(stateMarkup).toContain("$662,000");
    expect(stateMarkup).toContain("+0.7%");
  });
});
