import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HomeNavbar } from "@/components/home/HomeNavbar";
import { SuburbLeaderboard } from "@/components/home/SuburbLeaderboard";
import { AustraliaMap } from "@/components/map/AustraliaMap";
import { MapLegendBar } from "@/components/map/MapLegendBar";
import { MapSuburbInspectionCard } from "@/components/map/MapSuburbInspectionCard";
import { MapSuburbTierPanel } from "@/components/map/MapSuburbTierPanel";
import { NationalMapLayer } from "@/components/map/NationalMapLayer";
import type { AustraliaState, SuburbLeaderboardItem } from "@/types/market";

function makeSuburb(
  suburb: string,
  medianPrice: number | null,
  dataStatus = "published",
): SuburbLeaderboardItem {
  return {
    id: suburb.toLowerCase().replace(/\s+/g, "-"),
    rank: 1,
    suburb,
    state: "NSW",
    medianPrice,
    yoyChange: 3.2,
    volume: 12,
    seifaDecile: 8,
    colorHex: "#F46523",
    dataStatus,
    coordinates: { x: 0, y: 0 },
  };
}

const sampleSuburbs: SuburbLeaderboardItem[] = [
  { ...makeSuburb("Coogee", 3_403_000), state: "NSW", rank: 1 },
  { ...makeSuburb("Paddington", 3_188_000), state: "NSW", rank: 2 },
  { ...makeSuburb("Ascot", 2_718_000), state: "QLD", rank: 1 },
  { ...makeSuburb("New Farm", 1_150_000), state: "QLD", rank: 2 },
  { ...makeSuburb("Toorak", 3_058_000), state: "VIC", rank: 1 },
];

function renderMap(
  selectedState: AustraliaState,
  selectedSuburb: SuburbLeaderboardItem | null = null,
) {
  return renderToStaticMarkup(
    React.createElement(AustraliaMap, {
      propertyType: "houses",
      selectedState,
      onStateSelect: () => {},
      suburbs: sampleSuburbs,
      selectedSuburb,
      hoveredLeaderboardState: null,
      onSuburbSelect: () => {},
      resetToken: 0,
      scaleType: "log",
    }),
  );
}

describe("Figma map detail components", () => {
  it("renders the house tier palette and neutral missing-price values", () => {
    const markup = renderToStaticMarkup(
      React.createElement(MapSuburbTierPanel, {
        propertyType: "houses",
        stateCode: "QLD",
        capitalName: "Brisbane",
        suburbs: [
          { ...makeSuburb("Suburb One", 1_200_000), state: "QLD", rank: 1 },
          {
            ...makeSuburb("Suburb Two", null, "not_published"),
            state: "QLD",
            rank: 2,
          },
        ],
      }),
    );

    expect(markup).toContain("Greater Brisbane · Suburb Tiers");
    expect(markup).toContain('data-state-code="QLD"');
    expect(markup).toContain('data-tier-rank="1"');
    expect(markup).toContain('data-tier-suburb="Suburb One"');
    expect(markup).toContain("background:#FEF0E9");
    expect(markup).toContain("$1.20m");
    expect(markup).toContain("—");
    expect(markup).toContain("Brisbane GPO · Baseline");
    expect(markup).toContain("Brisbane CBD (Reference Point)");
    expect(markup).toContain("background:#E9E9E9");
  });

  it("renders the units tier ramp and the positioned inspection card", () => {
    const tierMarkup = renderToStaticMarkup(
      React.createElement(MapSuburbTierPanel, {
        propertyType: "units",
        stateCode: "VIC",
        capitalName: "Melbourne",
        suburbs: [
          { ...makeSuburb("Top Unit Suburb", 1_400_000), state: "VIC", rank: 1 },
        ],
      }),
    );
    const cardMarkup = renderToStaticMarkup(
      React.createElement(MapSuburbInspectionCard, {
        item: makeSuburb("Coogee", 1_400_000),
        postcode: "2034",
        propertyType: "houses",
        left: 350,
        top: 210,
        suburbLevel: true,
        onOpenDetails: () => {},
      }),
    );

    expect(tierMarkup).toContain("Melbourne — Suburb SAL Ramp");
    expect(tierMarkup).toContain('data-tier-rank="1"');
    expect(tierMarkup).toContain("background:#E5F0ED");
    expect(tierMarkup).toContain("Melbourne CBD (Reference Point)");
    expect(tierMarkup).toContain("/icons/map-star.svg");
    expect(cardMarkup).toContain("Coogee");
    expect(cardMarkup).toContain("NSW 2034");
    expect(cardMarkup).toContain("left:350px");
    expect(cardMarkup).toContain("top:210px");
    expect(cardMarkup).toContain("MEDIAN HOUSE SALE PRICE");
    expect(cardMarkup).toContain("width:239px");
    expect(cardMarkup).toContain("height:118px");
  });

  it("does not render capital bubbles in the national map layer", () => {
    const markup = renderToStaticMarkup(
      React.createElement(
        "svg",
        null,
        React.createElement(NationalMapLayer, {
          states: [],
          hoveredStateCode: null,
          onStateSelect: () => {},
        }),
      ),
    );

    expect(markup).not.toContain("<circle");
    expect(markup).not.toContain("sales volume markers");
  });

  it("renders the data-range legend and sample-data notice", () => {
    const markup = renderToStaticMarkup(
      React.createElement(MapLegendBar, {
        minimum: 500_000,
        maximum: 2_000_000,
      }),
    );

    expect(markup).toContain("Price range $500k to $2.00m");
    expect(markup).toContain("No published data");
    expect(markup).toContain("Sample data");
  });

  it("renders the suburb-viewport notice from the Figma suburb view", () => {
    const markup = renderToStaticMarkup(
      React.createElement(MapLegendBar, {
        minimum: 500_000,
        maximum: 2_000_000,
        viewportCount: 142,
      }),
    );

    expect(markup).toContain(
      "142 Suburbs in Viewport · Click any suburb polygon to fly camera and sync leaderboard",
    );
    expect(markup).toContain("width:fit-content");
    expect(markup).toContain("height:36px");
    expect(markup).not.toContain("Sample data");
  });

  it("hides inspection card and tier panel when All Australia is selected initially", () => {
    const markup = renderMap("All Australia");

    expect(markup).not.toContain("MEDIAN HOUSE");
    expect(markup).not.toContain("Suburb Tiers");
    expect(markup).not.toContain("Coogee");
    expect(markup).not.toContain("National Leader Line");
  });

  it("never renders 6-suburb tier panel in Suburb View (state view)", () => {
    // In Figma 212:39060 and 269:17825, the 6-suburb tier panel does not appear in state/suburb view
    const markupNsw = renderMap("NSW");
    expect(markupNsw).not.toContain("Suburb Tiers");
    expect(markupNsw).not.toContain("Choropleth Tiers");
    expect(markupNsw).not.toContain("Sydney GPO · Baseline");
    expect(markupNsw).toContain("Greater Sydney · Suburb Choropleth");

    const markupQld = renderMap("QLD");
    expect(markupQld).not.toContain("Suburb Tiers");
    expect(markupQld).not.toContain("Choropleth Tiers");
    expect(markupQld).not.toContain("Brisbane GPO · Baseline");
    expect(markupQld).toContain("Greater Brisbane · Suburb Choropleth");

    const markupVic = renderMap("VIC");
    expect(markupVic).not.toContain("Suburb Tiers");
    expect(markupVic).not.toContain("Choropleth Tiers");
    expect(markupVic).not.toContain("Melbourne GPO · Baseline");
    expect(markupVic).toContain("Greater Melbourne · Suburb Choropleth");
  });

  it("hides inspection card in Suburb View when no suburb is selected (Figma 269:17825)", () => {
    const markup = renderMap("NSW", null);

    expect(markup).not.toContain("MEDIAN HOUSE SALE PRICE");
    expect(markup).not.toContain("Coogee");
    expect(markup).not.toContain("Suburb Tiers");
  });

  it("shows inspection card in Suburb View when a suburb is selected (Figma 212:39060)", () => {
    const coogee = sampleSuburbs[0];
    const markup = renderMap("NSW", coogee);

    expect(markup).toContain("Coogee");
    expect(markup).toContain("MEDIAN HOUSE SALE PRICE");
    expect(markup).toContain("$3,403,000");
    // Ensure 6-suburb tier panel remains absent in state view
    expect(markup).not.toContain("Suburb Tiers");
    expect(markup).not.toContain("Choropleth Tiers");
  });

  it("renders national state map with activeStateCode highlighted in NationalMapLayer", () => {
    const states = [
      {
        id: "NSW",
        name: "New South Wales",
        path: "M0 0",
        centroid: [0, 0] as [number, number],
        bounds: [
          [0, 0],
          [10, 10],
        ] as [[number, number], [number, number]],
      },
      {
        id: "QLD",
        name: "Queensland",
        path: "M10 10",
        centroid: [10, 10] as [number, number],
        bounds: [
          [10, 10],
          [20, 20],
        ] as [[number, number], [number, number]],
      },
    ];
    const markup = renderToStaticMarkup(
      React.createElement(NationalMapLayer, {
        states,
        hoveredStateCode: null,
        activeStateCode: "NSW",
        onStateSelect: () => {},
        onStateClick: () => {},
      }),
    );
    expect(markup).toContain('data-state-code="NSW"');
    expect(markup).toContain('data-state-code="QLD"');
    expect(markup).toContain("var(--color-primary-900)");
  });

  it("renders Rank #1 Queensland inspection card with valid price and Rank #1 (Figma 188:2615)", () => {
    const markup = renderToStaticMarkup(
      React.createElement(MapSuburbInspectionCard, {
        item: {
          id: "ascot-qld",
          rank: 1,
          suburb: "Ascot",
          state: "QLD" as const,
          medianPrice: 2_718_000,
          yoyChange: 1.1,
          volume: 67,
          seifaDecile: 10,
          colorHex: "#FDBA74",
          coordinates: { x: 785, y: 410 },
        },
        postcode: null,
        propertyType: "houses",
        left: 350,
        top: 210,
        suburbLevel: false,
        onOpenDetails: () => {},
      }),
    );

    expect(markup).toContain("Ascot");
    expect(markup).toContain("QLD");
    expect(markup).toContain("MEDIAN HOUSE PRICE");
    expect(markup).toContain("$2,718,000");
    expect(markup).toContain("Rank #1");
    expect(markup).toContain("SEIFA 10");
    expect(markup).toContain("▲ +1.1% YoY");
    expect(markup).not.toContain("Rank #16");
  });

  it("renders Greater Brisbane Suburb Tiers panel with top 6 published suburbs and prices (Figma 188:2587)", () => {
    const top6Qld: SuburbLeaderboardItem[] = [
      { ...makeSuburb("Ascot", 2_718_000), state: "QLD" as const, rank: 1 },
      { ...makeSuburb("Hamilton", 2_450_000), state: "QLD" as const, rank: 2 },
      { ...makeSuburb("Teneriffe", 2_380_000), state: "QLD" as const, rank: 3 },
      { ...makeSuburb("New Farm", 2_210_000), state: "QLD" as const, rank: 4 },
      { ...makeSuburb("Hawthorne", 2_040_000), state: "QLD" as const, rank: 5 },
      { ...makeSuburb("Bulimba", 1_950_000), state: "QLD" as const, rank: 6 },
    ];

    const markup = renderToStaticMarkup(
      React.createElement(MapSuburbTierPanel, {
        propertyType: "houses",
        stateCode: "QLD",
        capitalName: "Brisbane",
        suburbs: top6Qld,
      }),
    );

    expect(markup).toContain("Greater Brisbane · Suburb Tiers");
    expect(markup).toContain("Ascot");
    expect(markup).toContain("$2.72m");
    expect(markup).toContain("Hamilton");
    expect(markup).toContain("$2.45m");
    expect(markup).toContain("Teneriffe");
    expect(markup).toContain("$2.38m");
    expect(markup).toContain("New Farm");
    expect(markup).toContain("$2.21m");
    expect(markup).toContain("Hawthorne");
    expect(markup).toContain("$2.04m");
    expect(markup).toContain("Bulimba");
    expect(markup).toContain("$1.95m");
    expect(markup).toContain("Brisbane GPO · Baseline");
    expect(markup).toContain("Brisbane CBD (Reference Point)");
    expect(markup).not.toContain("background:#E9E9E9");
    expect(markup).not.toContain("Gregors Creek");
  });

  it("renders Greater Sydney Suburb Tiers panel matching Figma 188:2587 layout and colors", () => {
    const figmaNswSuburbs: SuburbLeaderboardItem[] = [
      { ...makeSuburb("Coogee", 3_403_000), state: "NSW" as const, rank: 1 },
      { ...makeSuburb("Bondi", 2_880_000), state: "NSW" as const, rank: 2 },
      { ...makeSuburb("Neutral Bay", 2_800_000), state: "NSW" as const, rank: 3 },
      { ...makeSuburb("Chatswood", 2_150_000), state: "NSW" as const, rank: 4 },
      { ...makeSuburb("Parramatta", 1_120_000), state: "NSW" as const, rank: 5 },
      { ...makeSuburb("Blacktown", 740_000), state: "NSW" as const, rank: 6 },
    ];

    const markup = renderToStaticMarkup(
      React.createElement(MapSuburbTierPanel, {
        propertyType: "houses",
        stateCode: "NSW",
        capitalName: "Sydney",
        suburbs: figmaNswSuburbs,
      }),
    );

    expect(markup).toContain("Greater Sydney · Suburb Tiers");
    expect(markup).toContain("Choropleth Tiers");
    // Row 1 (Tiers 1-3: Blacktown $740k, Parramatta $1.12m, Chatswood $2.15m)
    expect(markup).toContain("Blacktown");
    expect(markup).toContain("$740k");
    expect(markup).toContain("background:#FEF0E9");
    expect(markup).toContain("Parramatta");
    expect(markup).toContain("$1.12m");
    expect(markup).toContain("background:#FDE0D3");
    expect(markup).toContain("Chatswood");
    expect(markup).toContain("$2.15m");
    expect(markup).toContain("background:#FCBA82");

    // Row 2 (Tiers 4-6: Neutral Bay $2.80m, Bondi $2.88m, Coogee $3.40m)
    expect(markup).toContain("Neutral Bay");
    expect(markup).toContain("$2.80m");
    expect(markup).toContain("background:#FA8252");
    expect(markup).toContain("Bondi");
    expect(markup).toContain("$2.88m");
    expect(markup).toContain("background:#EB590D");
    expect(markup).toContain("Coogee");
    expect(markup).toContain("$3.40m");
    expect(markup).toContain("background:#C2400D");

    // CBD Row
    expect(markup).toContain("Sydney GPO · Baseline");
    expect(markup).toContain("Sydney CBD (Reference Point)");
  });

  it("renders Global Control Bar matching Figma 116:711 specification", () => {
    const markup = renderToStaticMarkup(
      React.createElement(HomeNavbar, {
        propertyType: "houses",
        onPropertyTypeChange: () => {},
        selectedState: "All Australia",
        onStateChange: () => {},
        searchQuery: "",
        onSearchChange: () => {},
        onResetView: () => {},
      }),
    );

    // Global Control Bar header
    expect(markup).toContain('data-node-id="116:711"');
    expect(markup).toContain('data-name="Global Control Bar"');

    // Brand Lockup
    expect(markup).toContain('data-node-id="115:47"');
    expect(markup).toContain('data-name="Brand Lockup"');
    expect(markup).toContain('data-node-id="115:48"');
    expect(markup).toContain("Aussie Property");
    expect(markup).toContain("Market Intelligence Platform");

    // Controls
    expect(markup).toContain('data-node-id="116:721"');
    expect(markup).toContain('data-name="Controls"');

    // Segmented Toggle
    expect(markup).toContain('data-node-id="115:61"');
    expect(markup).toContain("Houses");
    expect(markup).toContain("Units");

    // State Filter Dropdown
    expect(markup).toContain('data-node-id="116:28"');
    expect(markup).toContain("All Australia");

    // Search Bar
    expect(markup).toContain('data-node-id="116:94"');
    expect(markup).toContain('placeholder="Search suburb"');

    // Reset View Button
    expect(markup).toContain('data-node-id="115:74"');
    expect(markup).toContain("Reset view");

    // Existing semantic CSS variable tokens
    expect(markup).toContain("var(--color-bg)");
    expect(markup).toContain("var(--color-border)");
    expect(markup).toContain("var(--color-text)");
  });

  it("renders Leaderboard Table matching Figma 219:25439 (selected) and 219:24438 (hover) specifications", () => {
    const selectedItem = sampleSuburbs[0] ?? null;
    const markup = renderToStaticMarkup(
      React.createElement(SuburbLeaderboard, {
        propertyType: "houses",
        selectedState: "NSW",
        suburbs: sampleSuburbs,
        selectedSuburb: selectedItem,
        onSuburbSelect: () => {},
        onHoverStateChange: () => {},
        scaleType: "log",
      }),
    );

    // Table container and header
    expect(markup).toContain('data-node-id="219:25440"');
    expect(markup).toContain('data-node-id="214:20682"');

    // Panel container, title, subtitle, filter button (Figma 154:5891 / 366:21649)
    expect(markup).toContain('data-node-id="366:21649"');
    expect(markup).toContain('data-name="Leaderboard Panel"');
    expect(markup).toContain('data-node-id="366:21650"');
    expect(markup).toContain('data-node-id="366:21652"');
    expect(markup).toContain('data-node-id="366:21653"');
    expect(markup).toContain("Houses, sorted by Median Price. Click a row to fly to the suburb on the map.");
    expect(markup).toContain('data-node-id="366:21654"');

    // Selected row (Figma 219:25439) with #FEF0E9 background
    expect(markup).toContain('data-node-id="219:25439"');
    expect(markup).toContain('data-variant="Table Select"');
    expect(markup).toContain("background:#FEF0E9");
    expect(markup).toContain("border-top-left-radius:8px");
    expect(markup).toContain("border-bottom-left-radius:8px");
    expect(markup).toContain("border-top-right-radius:8px");
    expect(markup).toContain("border-bottom-right-radius:8px");

    // Table Pager Bar (Figma 235:8690)
    expect(markup).toContain('data-node-id="235:8690"');
    expect(markup).toContain('data-name="Table/Pager Bar"');
    expect(markup).toContain('data-node-id="218:22612"');
    expect(markup).toContain('data-node-id="218:22613"');
    expect(markup).toContain('data-node-id="218:22614"');
    expect(markup).toContain('data-node-id="218:22615"');
    expect(markup).toContain('data-node-id="218:22616"');

    // No row divider line between rows
    expect(markup).not.toContain("border-bottom:1px solid var(--color-neutral-50)");
  });
});
