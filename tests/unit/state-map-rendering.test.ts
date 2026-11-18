import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CapitalBubbleLayer } from "@/components/map/CapitalBubbleLayer";
import { StateSuburbMap } from "@/components/map/StateSuburbMap";
import type { MapSuburbFeature } from "@/lib/geo/topojsonLoader";
import type { MapStateCode, StateSuburbMapProps } from "@/components/map/StateSuburbMapProps";
import type { SuburbLeaderboardItem } from "@/types/market";

const STATE_CODES: MapStateCode[] = [
  "NSW",
  "VIC",
  "QLD",
  "WA",
  "SA",
  "TAS",
  "ACT",
  "NT",
];

const features: MapSuburbFeature[] = STATE_CODES.map((stateCode) => ({
  id: `${stateCode}-suburb`,
  name: `${stateCode} suburb`,
  state: stateCode,
  stateCode,
  path: "M0,0L1,1Z",
  centroid: [0, 0],
  bounds: [
    [0, 0],
    [1, 1],
  ],
}));

const mapProps: StateSuburbMapProps = {
  features,
  colors: new Map(),
  selectedId: null,
};

function makeSuburb(state: MapStateCode, volume: number): SuburbLeaderboardItem {
  return {
    id: `${state}-suburb`,
    rank: 1,
    suburb: `${state} suburb`,
    state,
    medianPrice: 1_000_000,
    yoyChange: 0,
    volume,
    seifaDecile: 5,
    colorHex: "#F46523",
    coordinates: { x: 0, y: 0 },
  };
}

describe("state-specific suburb map components", () => {
  it.each(STATE_CODES)("renders only %s boundaries", (stateCode: MapStateCode) => {
    const markup = renderToStaticMarkup(
      React.createElement(
        "svg",
        null,
        React.createElement(StateSuburbMap, { ...mapProps, stateCode }),
      ),
    );

    expect(markup).toContain(`data-state-map="${stateCode}"`);
    expect(markup).toContain(`data-sal-id="${stateCode}-suburb"`);
    expect(markup).toContain('stroke="var(--color-primary-900)"');
    for (const otherState of STATE_CODES.filter((code) => code !== stateCode)) {
      expect(markup).not.toContain(`data-sal-id="${otherState}-suburb"`);
    }
  });
});

describe("national capital sales-volume markers", () => {
  it("renders a measurable bubble for each capital, sized by available sales volume", () => {
    const markup = renderToStaticMarkup(
      React.createElement(CapitalBubbleLayer, {
        capitals: [
          { stateCode: "NSW", name: "Sydney", coordinates: [10, 10] },
          { stateCode: "VIC", name: "Melbourne", coordinates: [20, 20] },
          { stateCode: "NT", name: "Darwin", coordinates: [30, 30] },
        ],
        suburbs: [makeSuburb("NSW", 100), makeSuburb("VIC", 25)],
        hoveredStateCode: null,
      }),
    );

    expect(markup.match(/<circle\b/g)).toHaveLength(3);
    expect(markup).toContain('r="11"');
    expect(markup).toContain('r="7.5"');
    expect(markup).toContain("no published sales");
  });
});
