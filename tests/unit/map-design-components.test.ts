import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HomeNavbar } from "@/components/home/HomeNavbar";
import {
  IrsadTooltipHeader,
  SuburbLeaderboard,
} from "@/components/home/SuburbLeaderboard";
import { TablePagerBar } from "@/components/ui/TablePagerBar";
import { StateFilterDropdown } from "@/components/filters/StateFilterDropdown";
import { FilterQualityRisk, DEFAULT_QUALITY_FILTERS } from "@/components/filters/FilterQualityRisk";
import {
  SearchableDropdown,
  getInitialOrderedOptions,
} from "@/components/filters/SearchableDropdown";
import { AustraliaMap } from "@/components/map/AustraliaMap";
import { MapLegendBar } from "@/components/map/MapLegendBar";
import { MapSuburbInspectionCard } from "@/components/map/MapSuburbInspectionCard";
import { MapStateInspectionCard } from "@/components/map/MapStateInspectionCard";
import { MapSuburbTierPanel } from "@/components/map/MapSuburbTierPanel";
import { NationalMapLayer } from "@/components/map/NationalMapLayer";
import {
  PanelDrawerDetailSuburb,
  SeifaDecileTooltip,
  getDecileDescriptor,
} from "@/components/map/PanelDrawerDetailSuburb";
import { MapSuburbPolygon } from "@/components/map/MapSuburbPolygon";
import { StateLocator } from "@/components/map/StateLocator";
import { HoverTooltipCard } from "@/components/map/HoverTooltipCard";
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
    expect(markup).toContain("background:var(--color-primary-50)");
    expect(markup).toContain("$1.20m");
    expect(markup).toContain("—");
    expect(markup).toContain("Brisbane GPO · Baseline");
    expect(markup).toContain("Brisbane CBD (Reference Point)");
    expect(markup).toContain("background:var(--color-neutral-50)");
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
    expect(tierMarkup).toContain("background:var(--color-secondary-50)");
    expect(tierMarkup).toContain("Melbourne CBD (Reference Point)");
    expect(tierMarkup).toContain("/icons/map-star.svg");
    expect(cardMarkup).toContain("Coogee");
    expect(cardMarkup).toContain("NSW 2034");
    expect(cardMarkup).toContain("left:350px");
    expect(cardMarkup).toContain("top:210px");
    expect(cardMarkup).toContain("Median");
    expect(cardMarkup).toContain("YoY");
    expect(cardMarkup).toContain("IRSAD");
    expect(cardMarkup).toContain("View Suburb Profile");
    expect(cardMarkup).toContain("width:312px");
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

  it("renders the data-range legend matching Figma 621:22902", () => {
    const markup = renderToStaticMarkup(
      React.createElement(MapLegendBar, {
        minimum: 500_000,
        maximum: 2_000_000,
      }),
    );

    expect(markup).toContain("Price range $500k to $2.00m");
    expect(markup).toContain("No published data");
    expect(markup).toContain('data-node-id="621:22902"');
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
    expect(markup).toContain("Median");
    expect(markup).toContain("YoY");
    expect(markup).toContain("IRSAD");
    expect(markup).toContain("$3,403,000");
    expect(markup).toContain("View Suburb Profile");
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

  it("renders heatmap colors when no state is active, with rank #1 brightest and other states dimmed", () => {
    const states = [
      {
        id: "ACT",
        name: "Australian Capital Territory",
        path: "M0 0",
        centroid: [0, 0] as [number, number],
        bounds: [[0, 0], [5, 5]] as [[number, number], [number, number]],
      },
      {
        id: "TAS",
        name: "Tasmania",
        path: "M10 10",
        centroid: [10, 10] as [number, number],
        bounds: [[10, 10], [15, 15]] as [[number, number], [number, number]],
      },
    ];
    const markup = renderToStaticMarkup(
      React.createElement(NationalMapLayer, {
        states,
        hoveredStateCode: null,
        activeStateCode: null,
        onStateSelect: () => {},
        onStateClick: () => {},
        stateStats: [
          { code: "ACT", name: "Australian Capital Territory", medianPrice: 1000000, yoyChange: 2, irsadDecile: 9, suburbCount: 100, rank: 1 },
          { code: "TAS", name: "Tasmania", medianPrice: 500000, yoyChange: 1, irsadDecile: 5, suburbCount: 50, rank: 8 },
        ],
      }),
    );
    // ACT is Rank 1 -> brightest heat color (var(--color-primary-900))
    expect(markup).toContain('data-state-code="ACT"');
    expect(markup).toContain('fill="var(--color-primary-900)"');
    // TAS is Rank 8 -> dimmest heat color (var(--color-primary-200))
    expect(markup).toContain('data-state-code="TAS"');
    expect(markup).toContain('fill="var(--color-primary-200)"');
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
    expect(markup).toContain("Median");
    expect(markup).toContain("$2,718,000");
    expect(markup).toContain("Rank #1");
    expect(markup).toContain("IRSAD");
    expect(markup).toContain("Decile 10 / 10");
    expect(markup).toContain("+1.1%");
    expect(markup).toContain("High quality");
    expect(markup).toContain("View Suburb Profile");
    expect(markup).not.toContain("Rank #16");
  });

  it("renders State Inspection Card matching Figma 602:16756 specification", () => {
    const markup = renderToStaticMarkup(
      React.createElement(MapStateInspectionCard, {
        stateName: "New South Wales",
        stateCode: "NSW",
        medianPrice: 1_350_000,
        yoyChange: 3.2,
        rank: 1,
        suburbCount: 1207,
        selectedYear: "2026",
        left: 350,
        top: 210,
      }),
    );

    expect(markup).toContain('data-node-id="602:16756"');
    expect(markup).toContain('data-name="Tooltip"');
    expect(markup).toContain("width:297px");
    expect(markup).toContain("height:116px");
    expect(markup).toContain('data-node-id="I602:16756;612:16821"');
    expect(markup).toContain("New South Wales");
    expect(markup).toContain("NSW 2026");
    expect(markup).toContain('data-node-id="I602:16756;612:16825"');
    expect(markup).toContain("STATE MEDIAN PRICE");
    expect(markup).toContain("$1,350,000");
    expect(markup).toContain('data-node-id="I602:16756;612:16828"');
    expect(markup).toContain("▲ +3.2% YoY");
    expect(markup).toContain("State Rank #1 ·");
    expect(markup).toContain("1,207 Suburbs");
  });

  it("renders State Inspection Card and Top 6 Suburbs panel on National Map when a state is active (Figma 188:3912 / 602:16756)", () => {
    const markup = renderToStaticMarkup(
      React.createElement(AustraliaMap, {
        propertyType: "houses",
        selectedState: "All Australia",
        onStateSelect: () => {},
        suburbs: sampleSuburbs,
        selectedSuburb: null,
        hoveredLeaderboardState: null,
        onSuburbSelect: () => {},
        resetToken: 0,
        scaleType: "log",
        activeNationalState: "NSW",
      }),
    );

    // Map remains at national view (does not switch to suburb choropleth view)
    expect(markup).not.toContain("Greater Sydney · Suburb Choropleth");

    // State card is rendered with state summary (Figma 602:16756)
    expect(markup).toContain('data-node-id="602:16756"');
    expect(markup).toContain("New South Wales");
    expect(markup).toContain("NSW 2026");
    expect(markup).toContain("STATE MEDIAN PRICE");
    expect(markup).toContain("▲ +3.2% YoY");
    expect(markup).toContain("State Rank #1");

    // Top 6 suburbs panel is rendered (Figma 188:3969)
    expect(markup).toContain("Greater Sydney · Suburb Tiers");
  });

  it("renders Leader Line (Figma 188:4608) and Anchor Beacon (Figma 188:4609) with tokens", () => {
    const markup = renderToStaticMarkup(
      React.createElement(AustraliaMap, {
        propertyType: "houses",
        selectedState: "All Australia",
        onStateSelect: () => {},
        suburbs: sampleSuburbs,
        selectedSuburb: null,
        hoveredLeaderboardState: null,
        onSuburbSelect: () => {},
        resetToken: 0,
        scaleType: "log",
        activeNationalState: "NSW",
      }),
    );

    expect(markup).toContain('data-node-id="188:4608"');
    expect(markup).toContain('data-name="Coogee Leader Line"');
    expect(markup).toContain('stroke="var(--color-bg, #FFFFFF)"');
    expect(markup).toContain('data-node-id="188:4609"');
    expect(markup).toContain('data-name="Coogee Anchor Beacon"');
    expect(markup).toContain("var(--color-primary-900)");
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
    expect(markup).not.toContain("Choropleth Tiers");
    // Row 1 (Tiers 1-3: Blacktown $740k, Parramatta $1.12m, Chatswood $2.15m)
    expect(markup).toContain("Blacktown");
    expect(markup).toContain("$740k");
    expect(markup).toContain("background:var(--color-primary-50)");
    expect(markup).toContain("Parramatta");
    expect(markup).toContain("$1.12m");
    expect(markup).toContain("background:var(--color-primary-100)");
    expect(markup).toContain("Chatswood");
    expect(markup).toContain("$2.15m");
    expect(markup).toContain("background:var(--color-primary-300)");

    // Row 2 (Tiers 4-6: Neutral Bay $2.80m, Bondi $2.88m, Coogee $3.40m)
    expect(markup).toContain("Neutral Bay");
    expect(markup).toContain("$2.80m");
    expect(markup).toContain("background:var(--color-primary-500)");
    expect(markup).toContain("Bondi");
    expect(markup).toContain("$2.88m");
    expect(markup).toContain("background:var(--color-primary-700)");
    expect(markup).toContain("Coogee");
    expect(markup).toContain("$3.40m");
    expect(markup).toContain("background:var(--color-primary-900)");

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

    // Year Filter Dropdown (Figma 571:17246)
    expect(markup).toContain('data-node-id="571:17246"');
    expect(markup).toContain('aria-label="Filter by year"');
    expect(markup).toContain("2026");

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
    expect(markup).toContain("ranked by Feasibility Composite Score");
    expect(markup).toContain('data-node-id="366:21654"');

    // Selected row (Figma 219:25439) with var(--color-primary-50) background
    expect(markup).toContain('data-node-id="219:25439"');
    expect(markup).toContain('data-variant="Table Select"');
    expect(markup).toContain("background:var(--color-table-row-selected)");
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

    // Column headers: IRSAD is present, 12M Fcst and Volume are removed
    expect(markup).toContain("IRSAD");
    expect(markup).toContain('aria-label="Sort by IRSAD"');
    expect(markup).not.toContain("12M Fcst");
    expect(markup).not.toContain("12M Fest");
    expect(markup).not.toContain(">Volume<");

    // No row divider line between rows
    expect(markup).not.toContain("border-bottom:1px solid var(--color-neutral-50)");
  });

  it("renders State Leaderboard with 8 Australian states when All Australia is selected", () => {
    const markup = renderToStaticMarkup(
      React.createElement(SuburbLeaderboard, {
        propertyType: "houses",
        selectedState: "All Australia",
        suburbs: sampleSuburbs,
        selectedSuburb: null,
        onSuburbSelect: () => {},
        onHoverStateChange: () => {},
        scaleType: "log",
      }),
    );

    // Title indicates Australia National State Leaderboard
    expect(markup).toContain("State leaderboard · Australia");

    // 8 Australian States present
    expect(markup).toContain("New South Wales");
    expect(markup).toContain("Victoria");
    expect(markup).toContain("Queensland");
    expect(markup).toContain("Western Australia");
    expect(markup).toContain("South Australia");
    expect(markup).toContain("Tasmania");
    expect(markup).toContain("Australian Capital Territory");
    expect(markup).toContain("Northern Territory");

    // Suburb rows should not be rendered in State Leaderboard mode
    expect(markup).not.toContain("Coogee");
    expect(markup).not.toContain("Bondi");
  });

  it("renders the Quick-Inspect Suburb Drawer (Figma 328:7191 / 328:13158)", () => {
    const markup = renderToStaticMarkup(
      React.createElement(PanelDrawerDetailSuburb, {
        suburb: {
          id: "1028",
          rank: 1,
          suburb: "Coogee",
          state: "NSW",
          medianPrice: 3_403_000,
          yoyChange: -4.1,
          volume: 65,
          seifaDecile: 10,
          colorHex: "#F46523",
          dataStatus: "published",
          coordinates: { x: 0, y: 0 },
        },
        propertyType: "houses",
        details: {
          identity: {
            suburbName: "Coogee",
            stateName: "New South Wales",
            postcode: "2034",
            areaSqkm: 3.8,
          },
          marketProfile: {
            medianPrice: 3_403_000,
            medianRent: 1200,
            grossYield: 2.2,
            salesVolume: 65,
            priceChange12mPct: -4.1,
            dataStatus: "published",
          },
          seifa: {
            irsadScore: 1175,
            irsadDecile: 10,
            ierScore: 1135,
            ierDecile: 10,
            ieoScore: 1094,
            ieoDecile: 9,
          },
          schools: {
            totalSchools: 5,
            averageIcseaScore: 1100,
          },
          disclaimer:
            "Transaction data is a market indicator and does not constitute an official property valuation.",
        },
        loading: false,
        error: null,
        onClose: () => {},
      }),
    );

    // Drawer container has no border/stroke line
    expect(markup).toContain('border:none');
    expect(markup).not.toContain('border-left:1px solid');

    // Header pills
    expect(markup).toContain("Coogee");
    expect(markup).toContain("New South Wales");
    expect(markup).toContain("NSW");
    expect(markup).toContain("Sample ID NSW1028");

    // Market Liquidity section
    expect(markup).toContain("Market Liquidity");
    expect(markup).toContain("Median House");
    expect(markup).toContain("$3,403,000");
    expect(markup).toContain("-4.1%");
    expect(markup).toContain("Median Unit");
    // secondaryMedianPrice not provided in fixture → shows "—" (no data)
    expect(markup).toContain("—");

    // 3 Stat Cards
    expect(markup).toContain("Sales volume");
    expect(markup).toContain("65");
    expect(markup).toContain("Normal rolling");
    expect(markup).toContain("Gross rental yield");
    expect(markup).toContain("2.2%");
    expect(markup).toContain("Houses Weekly");
    expect(markup).toContain("YoY (houses)");

    // Socio Economic Profile with Donut charts
    expect(markup).toContain("Socio economic profile");
    expect(markup).toContain("SEIFA 2021");
    expect(markup).toContain("IRSAD");
    expect(markup).toContain("1175");
    expect(markup).toContain("IER");
    expect(markup).toContain("1135");
    expect(markup).toContain("IEO");
    expect(markup).toContain("1094");
    expect(markup).toContain("Decile 10");
    expect(markup).toContain("Decile 9");

    // Community and education
    expect(markup).toContain("Community and education");
    expect(markup).toContain("AVG school ICSEA (catchment)");
    expect(markup).toContain("1100");
    expect(markup).toContain("Nearest elite school");
    // nearestEliteSchool not yet available from API → shows "—"
    expect(markup).toContain("—");

    // Disclaimer
    expect(markup).toContain(
      "does not constitute an official property valuation",
    );
  });

  it("synchronizes PanelDrawerDetailSuburb median price with table item per year", () => {
    // When table item has a specific median price per year (e.g. $2,150,000), drawer displays it
    const markup = renderToStaticMarkup(
      React.createElement(PanelDrawerDetailSuburb, {
        suburb: {
          id: "1028",
          rank: 2,
          suburb: "Paddington",
          state: "NSW",
          medianPrice: 2_150_000,
          yoyChange: 3.5,
          volume: 52,
          seifaDecile: 9,
          colorHex: "#F46523",
          dataStatus: "published",
          coordinates: { x: 0, y: 0 },
        },
        propertyType: "houses",
        details: null,
        loading: false,
        error: null,
        onClose: () => {},
      }),
    );

    expect(markup).toContain("$2,150,000");
    expect(markup).toContain("Paddington");
  });

  it("dynamically formats SEIFA decile descriptors and colors matching Figma 621:25382 specification", () => {
    // Decile 1 - 3: danger palette (color 900, track 100)
    expect(getDecileDescriptor(1)).toEqual({
      label: "Most Disadvantaged",
      color: "var(--color-danger-900)",
      trackColor: "var(--color-danger-100)",
    });
    expect(getDecileDescriptor(2)).toEqual({
      label: "Highly Disadvantaged",
      color: "var(--color-danger-900)",
      trackColor: "var(--color-danger-100)",
    });
    expect(getDecileDescriptor(3)).toEqual({
      label: "Moderately Disadvantaged",
      color: "var(--color-danger-900)",
      trackColor: "var(--color-danger-100)",
    });

    // Decile 4 - 5: primary palette (color 900, track 100)
    expect(getDecileDescriptor(4)).toEqual({
      label: "Below Average",
      color: "var(--color-primary-900)",
      trackColor: "var(--color-primary-100)",
    });
    expect(getDecileDescriptor(5)).toEqual({
      label: "Lower Median",
      color: "var(--color-primary-900)",
      trackColor: "var(--color-primary-100)",
    });

    // Decile 6 - 10: success palette (color 900, track 100)
    expect(getDecileDescriptor(6)).toEqual({
      label: "Upper Median",
      color: "var(--color-success-900)",
      trackColor: "var(--color-success-100)",
    });
    expect(getDecileDescriptor(7)).toEqual({
      label: "Above Average",
      color: "var(--color-success-900)",
      trackColor: "var(--color-success-100)",
    });
    expect(getDecileDescriptor(8)).toEqual({
      label: "Advantaged",
      color: "var(--color-success-900)",
      trackColor: "var(--color-success-100)",
    });
    expect(getDecileDescriptor(9)).toEqual({
      label: "Highly Advantaged",
      color: "var(--color-success-900)",
      trackColor: "var(--color-success-100)",
    });
    expect(getDecileDescriptor(10)).toEqual({
      label: "Most Advantaged",
      color: "var(--color-success-900)",
      trackColor: "var(--color-success-100)",
    });

    // Test rendering within Suburb Drawer with varying deciles (e.g. decile 1, 4, 8)
    const markup = renderToStaticMarkup(
      React.createElement(PanelDrawerDetailSuburb, {
        suburb: {
          id: "2000",
          rank: 5,
          suburb: "Mount Druitt",
          state: "NSW",
          medianPrice: 850_000,
          yoyChange: 5.2,
          volume: 40,
          seifaDecile: 2,
          colorHex: "#F46523",
          dataStatus: "published",
          coordinates: { x: 0, y: 0 },
        },
        propertyType: "houses",
        details: {
          identity: {
            suburbName: "Mount Druitt",
            stateName: "New South Wales",
            postcode: "2770",
            areaSqkm: 5.0,
          },
          marketProfile: {
            medianPrice: 850_000,
            medianRent: 550,
            grossYield: 4.1,
            salesVolume: 40,
            priceChange12mPct: 5.2,
            dataStatus: "published",
          },
          seifa: {
            irsadScore: 880,
            irsadDecile: 2,
            ierScore: 920,
            ierDecile: 4,
            ieoScore: 990,
            ieoDecile: 7,
          },
          schools: {
            totalSchools: 4,
            averageIcseaScore: 950,
          },
          disclaimer: "Official disclaimer",
        },
        loading: false,
        error: null,
        onClose: () => {},
      }),
    );

    // Header icon matching Figma 328:13258
    expect(markup).toContain('data-name="Icon / chart-no-axes-combined"');
    expect(markup).toContain('data-node-id="328:13258"');

    // Donut chart dimensions matching Figma 328:13386 (65px x 65px)
    expect(markup).toContain('width="65"');
    expect(markup).toContain('height="65"');

    // Decile 2: Highly Disadvantaged with danger palette (color 900, track 100)
    expect(markup).toContain("Highly Disadvantaged");
    expect(markup).toContain("var(--color-danger-900)");
    expect(markup).toContain("var(--color-danger-100)");

    // Decile 4: Below Average with primary palette (color 900, track 100)
    expect(markup).toContain("Below Average");
    expect(markup).toContain("var(--color-primary-900)");
    expect(markup).toContain("var(--color-primary-100)");

    // Decile 7: Above Average with success palette (color 900, track 100)
    expect(markup).toContain("Above Average");
    expect(markup).toContain("var(--color-success-900)");
    expect(markup).toContain("var(--color-success-100)");
  });

  it("renders SearchableDropdown matching Figma 599:41722 and 599:31145 specification", () => {
    const markup = renderToStaticMarkup(
      React.createElement(SearchableDropdown, {
        value: "NSW",
        options: [
          { value: "All Australia", label: "All State" },
          { value: "NSW", label: "New South Wales" },
          { value: "VIC", label: "Victoria" },
        ],
        onChange: () => {},
        placeholder: "Select state",
        searchPlaceholder: "Search state...",
        dataNodeId: "599:41722",
        dataName: "Dropdown / State",
      }),
    );

    expect(markup).toContain("New South Wales");
    expect(markup).toContain('data-node-id="599:41722"');
    expect(markup).toContain('data-name="Dropdown / State"');
  });

  it("renders FilterQualityRisk with searchable State and Suburb dropdowns", () => {
    const markup = renderToStaticMarkup(
      React.createElement(FilterQualityRisk, {
        filters: {
          ...DEFAULT_QUALITY_FILTERS,
          state: "NSW",
          suburb: "Coogee",
          suburbs: ["Coogee", "Paddington"],
        },
        initialOpen: true,
        allSuburbs: sampleSuburbs,
        onApply: () => {},
        onReset: () => {},
      }),
    );

    // Filter popover matching Figma 375:36379 specification
    expect(markup).toContain("Quality &amp; Risk");
    expect(markup).toContain('data-node-id="375:36379"');
    expect(markup).toContain("Max Median Price");
    expect(markup).toContain("IRSAD");
    expect(markup).toContain("Reset");
    expect(markup).toContain("Apply");
    expect(markup).toContain("figma-range-slider");
  });

  it("allows selecting all suburbs when state is All Australia and renders selected suburbs in table", () => {
    // When state is All Australia, suburb dropdown is accessible
    const nationalMarkup = renderToStaticMarkup(
      React.createElement(FilterQualityRisk, {
        filters: {
          ...DEFAULT_QUALITY_FILTERS,
          state: "All Australia",
        },
        selectedState: "All Australia",
        allSuburbs: sampleSuburbs,
        onApply: () => {},
        onReset: () => {},
      }),
    );
    expect(nationalMarkup).toContain("Filters");

    // When suburbs are filtered in All Australia, SuburbLeaderboard renders the selected suburbs
    const leaderboardMarkup = renderToStaticMarkup(
      React.createElement(SuburbLeaderboard, {
        propertyType: "houses",
        selectedState: "All Australia",
        suburbs: sampleSuburbs,
        allSuburbs: sampleSuburbs,
        selectedSuburb: null,
        onSuburbSelect: () => {},
        onHoverStateChange: () => {},
        scaleType: "log",
        qualityFilters: {
          ...DEFAULT_QUALITY_FILTERS,
          state: "All Australia",
          suburbs: ["Coogee"],
        },
      }),
    );
    expect(leaderboardMarkup).toContain("Coogee");
    expect(leaderboardMarkup).toContain("Suburb leaderboard · All Australia");
  });

  it("renders SearchableDropdown in multi-select mode with selection count badge", () => {
    const markup = renderToStaticMarkup(
      React.createElement(SearchableDropdown, {
        multiSelect: true,
        values: ["Coogee", "Paddington"],
        options: [
          { value: "Coogee", label: "Coogee" },
          { value: "Paddington", label: "Paddington" },
          { value: "Bondi", label: "Bondi" },
        ],
        placeholder: "Select suburbs",
      }),
    );

    expect(markup).toContain("2 suburbs selected");
    expect(markup).toContain(">2<"); // count badge
  });

  it("orders selected options at the top on dropdown snapshot", () => {
    const rawOptions = [
      { value: "", label: "All Suburb" },
      { value: "Ascot", label: "Ascot" },
      { value: "Coogee", label: "Coogee" },
      { value: "Toorak", label: "Toorak" },
    ];
    const ordered = getInitialOrderedOptions(rawOptions, ["Toorak"]);
    expect(ordered[0]?.label).toBe("All Suburb");
    expect(ordered[1]?.label).toBe("Toorak");
    expect(ordered.map((o) => o.value)).toEqual(["", "Toorak", "Ascot", "Coogee"]);

    const markup = renderToStaticMarkup(
      React.createElement(SearchableDropdown, {
        multiSelect: true,
        values: ["Toorak"],
        options: rawOptions,
        placeholder: "All Suburb",
      }),
    );
    expect(markup).toContain("Toorak");
  });

  it("SuburbLeaderboard filters multiple selected suburbs accurately", () => {
    const markup = renderToStaticMarkup(
      React.createElement(SuburbLeaderboard, {
        propertyType: "houses",
        selectedState: "NSW",
        suburbs: sampleSuburbs,
        selectedSuburb: null,
        onSuburbSelect: () => {},
        onHoverStateChange: () => {},
        scaleType: "log",
        qualityFilters: {
          ...DEFAULT_QUALITY_FILTERS,
          state: "NSW",
          suburbs: ["Coogee", "Paddington"],
        },
      }),
    );

    expect(markup).toContain("Coogee");
    expect(markup).toContain("Paddington");
    // Ascot (QLD) or other suburbs not in the multi-select filter should not be in the table
    expect(markup).not.toContain("Ascot");
  });

  it("synchronizes suburb rank in state/suburb view across leaderboard table and map inspection card", () => {
    // Coogee in NSW has rank 1
    const coogee = sampleSuburbs[0];
    const mapMarkup = renderMap("NSW", coogee);

    // Map inspection card must display Rank #1
    expect(mapMarkup).toContain("Rank #1");
    expect(mapMarkup).toContain("Coogee");

    // Leaderboard table must display Rank 1 for Coogee
    const tableMarkup = renderToStaticMarkup(
      React.createElement(SuburbLeaderboard, {
        propertyType: "houses",
        selectedState: "NSW",
        suburbs: sampleSuburbs.filter((s) => s.state === "NSW"),
        selectedSuburb: coogee ?? null,
        onSuburbSelect: () => {},
        onHoverStateChange: () => {},
        scaleType: "log",
      }),
    );

    expect(tableMarkup).toContain("Coogee");
    expect(tableMarkup).toContain(">1<");
  });

  it("renders TablePagerBar with dynamic active state and Figma 366:19145 specifications", () => {
    // Page 1 of 25: Prev is disabled (muted), Next is enabled (secondary-600)
    const pagerPage1 = renderToStaticMarkup(
      React.createElement(TablePagerBar, {
        start: 1,
        end: 50,
        total: 1207,
        page: 1,
        totalPages: 25,
        onPageChange: () => {},
      }),
    );
    expect(pagerPage1).toContain('data-node-id="235:8690"');
    expect(pagerPage1).toContain("Showing 1-50 of 1,207");
    expect(pagerPage1).toContain("1 / 25");
    // Next button has secondary-600
    expect(pagerPage1).toContain("var(--color-secondary-600)");

    // Page 2 of 25: Both Prev and Next are enabled (secondary-600)
    const pagerPage2 = renderToStaticMarkup(
      React.createElement(TablePagerBar, {
        start: 51,
        end: 100,
        total: 1207,
        page: 2,
        totalPages: 25,
        onPageChange: () => {},
      }),
    );
    expect(pagerPage2).toContain("51-100 of 1,207");
    expect(pagerPage2).toContain("2 / 25");

    // Page 25 of 25: Next is disabled, Prev is enabled
    const pagerPage25 = renderToStaticMarkup(
      React.createElement(TablePagerBar, {
        start: 1201,
        end: 1207,
        total: 1207,
        page: 25,
        totalPages: 25,
        onPageChange: () => {},
      }),
    );
    expect(pagerPage25).toContain("1,201-1,207 of 1,207");
    expect(pagerPage25).toContain("25 / 25");
  });

  it("applies secondary color palette to suburb-level map components when propertyType is units", () => {
    const mockFeature = {
      id: "20101",
      name: "Bondi",
      state: "New South Wales",
      stateCode: "NSW",
      path: "M 0 0 L 10 10 Z",
      centroid: [100, 100] as [number, number],
      bounds: [[90, 90], [110, 110]] as [[number, number], [number, number]],
    };

    // 1. MapSuburbPolygon stroke in units vs houses mode
    const unitsPolygon = renderToStaticMarkup(
      React.createElement(MapSuburbPolygon, {
        feature: mockFeature,
        fill: "var(--color-secondary-500)",
        selected: false,
        propertyType: "units",
      }),
    );
    expect(unitsPolygon).toContain('stroke="var(--color-secondary-900)"');

    const housesPolygon = renderToStaticMarkup(
      React.createElement(MapSuburbPolygon, {
        feature: mockFeature,
        fill: "var(--color-primary-500)",
        selected: false,
        propertyType: "houses",
      }),
    );
    expect(housesPolygon).toContain('stroke="var(--color-primary-900)"');

    // 2. StateLocator colors in units vs houses mode
    const mockStates = [
      {
        id: "NSW" as const,
        name: "New South Wales",
        path: "M0 0 Z",
        bounds: [[0, 0], [10, 10]] as [[number, number], [number, number]],
        centroid: [5, 5] as [number, number],
      },
      {
        id: "VIC" as const,
        name: "Victoria",
        path: "M10 10 Z",
        bounds: [[10, 10], [20, 20]] as [[number, number], [number, number]],
        centroid: [15, 15] as [number, number],
      },
    ];

    const unitsLocator = renderToStaticMarkup(
      React.createElement(StateLocator, {
        states: mockStates,
        selectedState: "NSW",
        propertyType: "units",
      }),
    );
    expect(unitsLocator).toContain('fill="var(--color-secondary-900)"');
    expect(unitsLocator).toContain('fill="var(--color-secondary-100)"');

    const housesLocator = renderToStaticMarkup(
      React.createElement(StateLocator, {
        states: mockStates,
        selectedState: "NSW",
        propertyType: "houses",
      }),
    );
    expect(housesLocator).toContain('fill="var(--color-primary-900)"');
    expect(housesLocator).toContain('fill="var(--color-primary-100)"');

    // 3. HoverTooltipCard badge colors in units vs houses mode
    const mockItem = makeSuburb("Bondi", 1500000);
    const unitsTooltip = renderToStaticMarkup(
      React.createElement(HoverTooltipCard, {
        suburb: "Bondi",
        state: "NSW",
        item: mockItem,
        x: 200,
        y: 200,
        maxX: 880,
        propertyType: "units",
      }),
    );
    expect(unitsTooltip).toContain("var(--color-secondary-900)");

    const housesTooltip = renderToStaticMarkup(
      React.createElement(HoverTooltipCard, {
        suburb: "Bondi",
        state: "NSW",
        item: mockItem,
        x: 200,
        y: 200,
        maxX: 880,
        propertyType: "houses",
      }),
    );
    expect(housesTooltip).toContain("var(--color-primary-900)");

    // 4. MapSuburbInspectionCard badge colors in units mode
    const unitsInspectionCard = renderToStaticMarkup(
      React.createElement(MapSuburbInspectionCard, {
        item: mockItem,
        postcode: "2026",
        propertyType: "units",
        left: 100,
        top: 100,
        suburbLevel: true,
        onOpenDetails: () => {},
      }),
    );
    expect(unitsInspectionCard).toContain("var(--color-secondary-900)");
  });

  it("applies secondary teal palette to dropdowns, filter controls, and leaderboard rows when propertyType is units", () => {
    // 1. StateFilterDropdown with propertyType="units"
    const unitsStateMarkup = renderToStaticMarkup(
      React.createElement(StateFilterDropdown, {
        value: "NSW",
        onChange: () => {},
        propertyType: "units",
      }),
    );
    expect(unitsStateMarkup).toContain("New South Wales");

    // 2. FilterQualityRisk with propertyType="units"
    const unitsFilterMarkup = renderToStaticMarkup(
      React.createElement(FilterQualityRisk, {
        filters: DEFAULT_QUALITY_FILTERS,
        initialOpen: true,
        propertyType: "units",
        onApply: () => {},
        onReset: () => {},
      }),
    );
    expect(unitsFilterMarkup).toContain("var(--color-secondary-900)");
    expect(unitsFilterMarkup).toContain('data-property-type="units"');

    // 3. SearchableDropdown with propertyType="units" in multiSelect mode
    const unitsDropdownMarkup = renderToStaticMarkup(
      React.createElement(SearchableDropdown, {
        multiSelect: true,
        values: ["Coogee", "Paddington"],
        options: [
          { value: "Coogee", label: "Coogee" },
          { value: "Paddington", label: "Paddington" },
        ],
        propertyType: "units",
      }),
    );
    expect(unitsDropdownMarkup).toContain("var(--color-secondary-900)");
    expect(unitsDropdownMarkup).toContain("var(--color-secondary-50)");

    // 4. SuburbLeaderboard with propertyType="units" renders data-property-type="units"
    const unitsLeaderboardMarkup = renderToStaticMarkup(
      React.createElement(SuburbLeaderboard, {
        propertyType: "units",
        selectedState: "NSW",
        suburbs: sampleSuburbs,
        selectedSuburb: null,
        onSuburbSelect: () => {},
        onHoverStateChange: () => {},
        scaleType: "log",
      }),
    );
    expect(unitsLeaderboardMarkup).toContain('data-property-type="units"');
  });

  it("renders IRSAD header tooltip without negative bottom overflow clipping", () => {
    const markup = renderToStaticMarkup(
      React.createElement(IrsadTooltipHeader, {
        onSort: () => {},
        defaultOpen: true,
      }),
    );

    expect(markup).toContain('role="tooltip"');
    expect(markup).toContain("IRSAD (ABS SEIFA 2021)");
    expect(markup).toContain("Decile 10");
    expect(markup).toContain("Decile 4–6");
    expect(markup).toContain("Decile 1–3");
    expect(markup).toContain("white-space:nowrap");
    expect(markup).toContain("width:300px");
    expect(markup).toContain("top:calc(100% + 6px)");
    expect(markup).toContain("z-index:var(--z-tooltip, 700)");
    expect(markup).not.toContain("bottom:calc(100% + 8px)");
  });

  it("does not render selected map marker overlay and constrains suburb clicks to polygon fill", () => {
    const mapMarkup = renderToStaticMarkup(
      React.createElement(AustraliaMap, {
        propertyType: "houses",
        selectedState: "NSW",
        onStateSelect: () => {},
        suburbs: sampleSuburbs,
        selectedSuburb: sampleSuburbs[0] ?? null,
        hoveredLeaderboardState: null,
        onSuburbSelect: () => {},
        resetToken: 0,
        scaleType: "log",
      }),
    );
    expect(mapMarkup).not.toContain("selected map marker");
    expect(mapMarkup).not.toContain("<circle");

    const polygonMarkup = renderToStaticMarkup(
      React.createElement(MapSuburbPolygon, {
        feature: {
          id: "13167",
          name: "Parramatta",
          state: "New South Wales",
          stateCode: "NSW",
          path: "M10 10 L20 10 L20 20 Z",
          centroid: [15, 13],
          bounds: [
            [10, 10],
            [20, 20],
          ],
        },
        fill: "var(--color-primary-800)",
        selected: true,
        propertyType: "houses",
      }),
    );
    expect(polygonMarkup).toContain('pointer-events="fill"');
  });

  it("positions State Inspection Card in top-right corner and centers state anchor beacon inside state", () => {
    const waCoastalSuburb: SuburbLeaderboardItem = {
      ...makeSuburb("Dalkeith", 3_500_000),
      state: "WA",
      rank: 1,
      coordinates: { x: 112, y: 455 },
    };
    const markup = renderToStaticMarkup(
      React.createElement(AustraliaMap, {
        propertyType: "houses",
        selectedState: "All Australia",
        onStateSelect: () => {},
        suburbs: [...sampleSuburbs, waCoastalSuburb],
        selectedSuburb: null,
        hoveredLeaderboardState: null,
        onSuburbSelect: () => {},
        resetToken: 0,
        scaleType: "log",
        activeNationalState: "WA",
      }),
    );

    // Card in top-right corner below zoom buttons (786 - 297 - 16 = 473, top = 12)
    expect(markup).toContain("left:473px;top:12px");
    // Beacon positioned at WA geometric center [206, 312] -> x2 ~ 183.995, y2 ~ 307.559 (not coastal y ~ 435)
    expect(markup).toContain('data-node-id="188:4609"');
    expect(markup).toContain('x2="183.99');
    expect(markup).toContain('y2="307.55');
  });

  it("reopens detail drawer cleanly after close for the same or another selected suburb", () => {
    const firstSuburb = sampleSuburbs[0] ?? null; // Coogee, NSW
    const secondSuburb = sampleSuburbs[1] ?? null; // Paddington, NSW

    const renderMap = (selected: SuburbLeaderboardItem | null, isDrawerOpen: boolean) =>
      renderToStaticMarkup(
        React.createElement(AustraliaMap, {
          propertyType: "houses",
          selectedState: "NSW",
          onStateSelect: () => {},
          suburbs: sampleSuburbs,
          selectedSuburb: selected,
          hoveredLeaderboardState: null,
          onSuburbSelect: () => {},
          resetToken: 0,
          scaleType: "log",
          isDrawerOpen,
          onDrawerOpenChange: () => {},
        }),
      );

    // 1. Initial selection opens drawer
    const openedFirst = renderMap(firstSuburb, true);
    expect(openedFirst).toContain("Market Liquidity");
    expect(openedFirst).toContain("Sample ID");
    expect(openedFirst).toContain("Coogee");

    // 2. Closing drawer hides PanelDrawerDetailSuburb while keeping suburb selected
    const closedMarkup = renderMap(firstSuburb, false);
    expect(closedMarkup).not.toContain("Market Liquidity");
    expect(closedMarkup).not.toContain("Sample ID");

    // 3. Reopening on the same suburb displays drawer again
    const reopenedSame = renderMap(firstSuburb, true);
    expect(reopenedSame).toContain("Market Liquidity");
    expect(reopenedSame).toContain("Sample ID");
    expect(reopenedSame).toContain("Coogee");

    // 4. Selecting another suburb displays its detail drawer
    const reopenedOther = renderMap(secondSuburb, true);
    expect(reopenedOther).toContain("Market Liquidity");
    expect(reopenedOther).toContain("Sample ID");
    expect(reopenedOther).toContain("Paddington");
  });

  it("renders SEIFA Decile explanation tooltip with all 10 decile definitions", () => {
    const drawerMarkup = renderToStaticMarkup(
      React.createElement(PanelDrawerDetailSuburb, {
        suburb: sampleSuburbs[0]!,
        propertyType: "houses",
        details: null,
        loading: false,
        error: null,
        onClose: () => {},
      }),
    );
    expect(drawerMarkup).toContain('aria-label="SEIFA decile scale explanation"');

    const tooltipMarkup = renderToStaticMarkup(
      React.createElement(SeifaDecileTooltip, {
        isUnits: false,
        defaultOpen: true,
      }),
    );

    expect(tooltipMarkup).toContain('role="tooltip"');
    expect(tooltipMarkup).toContain("SEIFA Decile Scale (1–10)");

    const expectedEntries = [
      ["Decile 1:", "Most Disadvantaged"],
      ["Decile 2:", "Highly Disadvantaged"],
      ["Decile 3:", "Moderately Disadvantaged"],
      ["Decile 4:", "Below Average"],
      ["Decile 5:", "Lower Median"],
      ["Decile 6:", "Upper Median"],
      ["Decile 7:", "Above Average"],
      ["Decile 8:", "Advantaged"],
      ["Decile 9:", "Highly Advantaged"],
      ["Decile 10:", "Most Advantaged"],
    ];

    for (const [label, desc] of expectedEntries) {
      expect(tooltipMarkup).toContain(label);
      expect(tooltipMarkup).toContain(desc);
    }
  });
});
