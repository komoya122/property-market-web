import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MapTrendChartView } from "@/components/map/MapTrendChartView";
import type { AustralianStateStat } from "@/lib/geo/stateStats";

const SAMPLE_STATE_STATS: AustralianStateStat[] = [
  {
    code: "NSW",
    name: "New South Wales",
    medianPrice: 1280000,
    yoyChange: 6.4,
    irsadDecile: 7,
    suburbCount: 1200,
    rank: 1,
  },
  {
    code: "VIC",
    name: "Victoria",
    medianPrice: 910000,
    yoyChange: 3.1,
    irsadDecile: 6,
    suburbCount: 950,
    rank: 2,
  },
  {
    code: "QLD",
    name: "Queensland",
    medianPrice: 1020000,
    yoyChange: 11.5,
    irsadDecile: 6,
    suburbCount: 800,
    rank: 3,
  },
];

describe("MapTrendChartView Component [FE 08]", () => {
  it("renders timeframe tabs and toolbar controls", () => {
    const markup = renderToStaticMarkup(
      React.createElement(MapTrendChartView, {
        propertyType: "houses",
        selectedYear: "2026",
        stateStats: SAMPLE_STATE_STATS,
      }),
    );

    expect(markup).toContain('data-testid="map-trend-chart-view"');
    expect(markup).toContain("1Y");
    expect(markup).toContain("3Y");
    expect(markup).toContain("5Y");
    expect(markup).toContain("10Y");
    expect(markup).toContain('aria-selected="true"');
  });

  it("renders all state series including Australia national benchmark", () => {
    const markup = renderToStaticMarkup(
      React.createElement(MapTrendChartView, {
        propertyType: "houses",
        selectedYear: "2026",
        stateStats: SAMPLE_STATE_STATS,
      }),
    );

    expect(markup).toContain("NSW");
    expect(markup).toContain("Australia");
    expect(markup).toContain("VIC");
    expect(markup).toContain("QLD");
    expect(markup).toContain("WA");
    expect(markup).toContain("SA");
    expect(markup).toContain("TAS");
    expect(markup).toContain("ACT");
    expect(markup).toContain("NT");
  });

  it("displays live prices and YoY changes from stateStats props", () => {
    const markup = renderToStaticMarkup(
      React.createElement(MapTrendChartView, {
        propertyType: "houses",
        selectedYear: "2026",
        stateStats: SAMPLE_STATE_STATS,
      }),
    );

    expect(markup).toContain("$1.28m");
    expect(markup).toContain("+6.4%");
    expect(markup).toContain("$910k");
    expect(markup).toContain("+3.1%");
    expect(markup).toContain("$1.02m");
    expect(markup).toContain("+11.5%");
  });

  it("uses CSS design tokens without hardcoded hex colors", () => {
    const markup = renderToStaticMarkup(
      React.createElement(MapTrendChartView, {
        propertyType: "houses",
        selectedYear: "2026",
        stateStats: SAMPLE_STATE_STATS,
      }),
    );

    expect(markup).toContain("var(--color-primary-900)");
    expect(markup).toContain("var(--color-neutral-900)");
    expect(markup).toContain("var(--color-secondary-900)");
    expect(markup).not.toMatch(/#[0-9a-fA-F]{6}/);
  });
});
