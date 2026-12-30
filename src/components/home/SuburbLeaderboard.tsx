"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AustraliaState, PropertyType, SuburbLeaderboardItem } from "@/types/market";
import { getChoroplethColor } from "@/lib/geo/choropleth";
import { AustralianStateStat, computeAustralianStateStats } from "@/lib/geo/stateStats";
import { calculateCompositeScores } from "@/lib/geo/compositeScore";
import {
  STATE_RANK_HEAT_COLORS,
  STATE_RANK_HEAT_COLORS_UNITS,
} from "@/components/map/AustraliaStateMap";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  DEFAULT_QUALITY_FILTERS,
  FilterQualityRisk,
  QualityFilters,
} from "@/components/filters/FilterQualityRisk";
import homeStyles from "./homeStyles";
import { TablePagerBar } from "@/components/ui/TablePagerBar";

interface SuburbLeaderboardProps {
  propertyType: PropertyType;
  selectedState: AustraliaState;
  onStateSelect?: (state: AustraliaState) => void;
  suburbs: SuburbLeaderboardItem[];
  allSuburbs?: SuburbLeaderboardItem[];
  selectedSuburb: SuburbLeaderboardItem | null;
  onSuburbSelect: (suburb: SuburbLeaderboardItem) => void;
  onHoverStateChange: (state: AustraliaState | null) => void;
  errorMessage?: string | null;
  scaleType: "log" | "linear";
  qualityFilters?: QualityFilters;
  onQualityFiltersChange?: (filters: QualityFilters) => void;
  stateStats?: AustralianStateStat[];
  selectedYear?: string;
  viewVariant?: "top-suburbs" | "state-summary";
  externalSortField?: "rank" | "medianPrice" | "yoyChange" | "grossYield";
}

type SortField =
  | "rank"
  | "suburb"
  | "state"
  | "score"
  | "medianPrice"
  | "yoyChange"
  | "grossYield"
  | "seifaDecile";
type SortDirection = "asc" | "desc";


function isSameSuburb(left: SuburbLeaderboardItem | null, right: SuburbLeaderboardItem) {
  return Boolean(
    left &&
      (left.id === right.id ||
        (left.suburb.toLowerCase() === right.suburb.toLowerCase() &&
          left.state === right.state)),
  );
}

function formatPrice(value: number | null) {
  if (value == null) return "—";
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatPercent(value: number | null) {
  return value == null ? "—" : `${value > 0 ? "+" : ""}${value}%`;
}

const columnStyle: React.CSSProperties = {
  ...homeStyles.th,
  height: 34,
  padding: "8px 6px",
};

const sortIconStyle: React.CSSProperties = {
  display: "inline-block",
  width: 16,
  height: 16,
  background: 'url("/icons/sort-arrows.svg") center / 16px 16px no-repeat',
  verticalAlign: "middle",
};

const IRSAD_DECILE_LEGEND = [
  {
    label: "Decile 10",
    description: "Top 10% (Most Advantaged)",
    color: "var(--color-success)",
    fontWeight: 700,
  },
  {
    label: "Decile 7–9",
    description: "High (Above Average)",
    color: "var(--color-success)",
    fontWeight: 600,
  },
  {
    label: "Decile 4–6",
    description: "Moderate (National Average)",
    color: "var(--color-text-muted)",
    fontWeight: 500,
  },
  {
    label: "Decile 1–3",
    description: "Low (Most Disadvantaged)",
    color: "var(--color-danger)",
    fontWeight: 600,
  },
] as const;

export function IrsadTooltipHeader({
  onSort,
  defaultOpen = false,
}: {
  onSort: () => void;
  defaultOpen?: boolean;
}) {
  const [tooltipOpen, setTooltipOpen] = useState(defaultOpen);
  const [tooltipCoords, setTooltipCoords] = useState<{
    top?: number;
    bottom?: number;
    right: number;
  } | null>(null);
  const triggerRef = useRef<HTMLDivElement>(null);

  const updateTooltipPosition = useCallback(() => {
    if (!triggerRef.current || typeof window === "undefined") return;
    const rect = triggerRef.current.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;

    const right = Math.max(8, window.innerWidth - rect.right);
    if (window.innerHeight - rect.bottom < 180) {
      setTooltipCoords({
        bottom: window.innerHeight - rect.top + 6,
        right,
      });
    } else {
      setTooltipCoords({
        top: rect.bottom + 6,
        right,
      });
    }
  }, []);

  useEffect(() => {
    if (!tooltipOpen) return;
    updateTooltipPosition();
    window.addEventListener("scroll", updateTooltipPosition, {
      capture: true,
      passive: true,
    });
    window.addEventListener("resize", updateTooltipPosition, {
      passive: true,
    });
    return () => {
      window.removeEventListener("scroll", updateTooltipPosition, {
        capture: true,
      });
      window.removeEventListener("resize", updateTooltipPosition);
    };
  }, [tooltipOpen, updateTooltipPosition]);

  const tooltipNode = tooltipOpen ? (
    <div
      role="tooltip"
      style={{
        position: tooltipCoords ? "fixed" : "absolute",
        zIndex: "var(--z-tooltip, 700)",
        top: tooltipCoords ? tooltipCoords.top : "calc(100% + 6px)",
        bottom: tooltipCoords ? tooltipCoords.bottom : undefined,
        right: tooltipCoords ? tooltipCoords.right : 0,
        width: 300,
        maxWidth: "calc(100vw - 24px)",
        padding: "12px 14px",
        borderRadius: 8,
        border: "1px solid var(--color-border)",
        background: "var(--color-bg)",
        color: "var(--color-text)",
        boxShadow: "0 8px 24px rgba(0, 0, 0, 0.15)",
        fontSize: 11,
        lineHeight: "15px",
        textAlign: "left",
        pointerEvents: "none",
        whiteSpace: "normal",
      }}
    >
      <strong
        style={{
          display: "block",
          fontSize: 12,
          fontWeight: 700,
          color: "var(--color-primary)",
          marginBottom: 4,
        }}
      >
        IRSAD (ABS SEIFA 2021)
      </strong>
      <p
        style={{
          margin: "0 0 8px 0",
          color: "var(--color-text-muted)",
          fontSize: 10,
          lineHeight: "14px",
        }}
      >
        <em>Index of Relative Socio-economic Advantage and Disadvantage</em>.
        Measures socio-economic wellbeing based on income, education, and employment.
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {IRSAD_DECILE_LEGEND.map((row) => (
          <div
            key={row.label}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              gap: 12,
            }}
          >
            <span
              style={{
                fontWeight: row.fontWeight,
                color: row.color,
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              {row.label}
            </span>
            <span style={{ textAlign: "right" }}>{row.description}</span>
          </div>
        ))}
      </div>
    </div>
  ) : null;

  return (
    <div
      ref={triggerRef}
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        gap: 3,
      }}
      onMouseEnter={() => {
        updateTooltipPosition();
        setTooltipOpen(true);
      }}
      onMouseLeave={() => setTooltipOpen(false)}
      onFocus={() => {
        updateTooltipPosition();
        setTooltipOpen(true);
      }}
      onBlur={() => setTooltipOpen(false)}
    >
      <button
        type="button"
        onClick={onSort}
        style={headerButtonStyle}
        aria-label="Sort by IRSAD"
      >
        IRSAD
        <span style={sortIconStyle} aria-hidden="true" />
      </button>

      {/* Info icon badge */}
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          color: "var(--color-text-muted)",
          cursor: "help",
        }}
        aria-label="IRSAD Information"
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
      </span>

      {tooltipNode &&
        (typeof document !== "undefined" && document.body
          ? createPortal(tooltipNode, document.body)
          : tooltipNode)}
    </div>
  );
}

export const SuburbLeaderboard: React.FC<SuburbLeaderboardProps> = ({
  propertyType,
  selectedState,
  onStateSelect,
  suburbs,
  allSuburbs,
  selectedSuburb,
  onSuburbSelect,
  onHoverStateChange,
  errorMessage,
  scaleType,
  qualityFilters,
  onQualityFiltersChange,
  stateStats: stateStatsProp,
  selectedYear,
  viewVariant = "state-summary",
  externalSortField,
}) => {
  const [sortField, setSortField] = useState<SortField>("rank");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [internalFilters, setInternalFilters] = useState(DEFAULT_QUALITY_FILTERS);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [scoreInfoOpen, setScoreInfoOpen] = useState(false);

  const isTopSuburbsMode = viewVariant === "top-suburbs";

  useEffect(() => {
    if (!externalSortField) return;
    if (externalSortField === "rank") {
      setSortField("rank");
      setSortDirection("asc");
    } else {
      setSortField(externalSortField);
      setSortDirection("desc");
    }
    setCurrentPage(1);
  }, [externalSortField]);

  const filters = qualityFilters ?? internalFilters;
  const setFilters = onQualityFiltersChange ?? setInternalFilters;

  const hasSelectedSuburbs = Boolean(
    (filters.suburbs && filters.suburbs.length > 0) || filters.suburb,
  );
  const isNationalView = selectedState === "All Australia" && !hasSelectedSuburbs;

  // Compute State Leaderboard Data (8 States) when in National View
  const stateLeaderboardItems = useMemo(() => {
    if (!isNationalView) return [];
    const stats = stateStatsProp ?? computeAustralianStateStats(suburbs);
    const mapped = stats.map((item) => ({
      ...item,
      id: item.code,
      stateCode: item.code,
      stateName: item.name,
    }));

    return mapped.sort((a, b) => {
      if (sortField === "rank") {
        return sortDirection === "asc" ? a.rank - b.rank : b.rank - a.rank;
      }
      if (sortField === "state") {
        return sortDirection === "asc"
          ? a.stateName.localeCompare(b.stateName)
          : b.stateName.localeCompare(a.stateName);
      }
      if (sortField === "suburb") {
        return 0;
      }
      const getStatVal = (row: (typeof mapped)[number]) => {
        if (sortField === "seifaDecile") return row.irsadDecile;
        if (sortField === "score") return row.compositeScore ?? null;
        if (sortField === "medianPrice") return row.medianPrice;
        if (sortField === "yoyChange") return row.yoyChange;
        return null;
      };
      const left = getStatVal(a);
      const right = getStatVal(b);
      if (left == null) return right == null ? 0 : 1;
      if (right == null) return -1;
      return sortDirection === "asc" ? Number(left) - Number(right) : Number(right) - Number(left);
    });
  }, [isNationalView, sortDirection, sortField, stateStatsProp, suburbs]);

  // Filter suburbs according to state and criteria
  const filteredSuburbs = useMemo(() => {
    return suburbs.filter((item) => {
      if (selectedState !== "All Australia" && item.state !== selectedState) {
        return false;
      }
      const targetSuburbs =
        filters.suburbs && filters.suburbs.length > 0
          ? filters.suburbs
          : filters.suburb
            ? [filters.suburb]
            : [];

      if (targetSuburbs.length > 0) {
        const itemSuburbLower = item.suburb.toLowerCase();
        const matchesAny = targetSuburbs.some(
          (s) =>
            itemSuburbLower === s.toLowerCase() ||
            itemSuburbLower.includes(s.toLowerCase()),
        );
        if (!matchesAny) {
          return false;
        }
      }
      if (
        item.medianPrice != null &&
        item.medianPrice > filters.maximumMedianPrice * 1_000_000
      ) {
        return false;
      }
      if (
        item.seifaDecile != null &&
        item.seifaDecile < filters.minimumSeifaDecile
      ) {
        return false;
      }
      return true;
    });
  }, [filters, selectedState, suburbs]);

  const scoreById = useMemo(() => {
    const scoreMap = calculateCompositeScores(filteredSuburbs);
    return new Map(
      filteredSuburbs.map((item) => {
        const raw = scoreMap.get(item);
        return [item.id, raw != null && raw >= 0 ? Math.round(raw) : null];
      }),
    );
  }, [filteredSuburbs]);

  // Suburb ranking: Composite Score (40% YoY Growth, 30% SEIFA IRSAD, 30% Median Price)
  const rankById = useMemo(() => {
    // If suburbs already have valid distinct ranks assigned, preserve them
    const existingRanks = new Map<string, number>();
    for (const item of filteredSuburbs) {
      if (item.rank > 0) existingRanks.set(item.id, item.rank);
    }
    if (existingRanks.size === filteredSuburbs.length && filteredSuburbs.length > 0) {
      return existingRanks;
    }

    const scoreMap = calculateCompositeScores(filteredSuburbs);
    const sorted = [...filteredSuburbs].sort((a, b) => {
      const scoreA = scoreMap.get(a) ?? -1;
      const scoreB = scoreMap.get(b) ?? -1;
      if (scoreB !== scoreA) return scoreB - scoreA;
      const aPrice = a.medianPrice ?? 0;
      const bPrice = b.medianPrice ?? 0;
      if (bPrice !== aPrice) return bPrice - aPrice;
      return a.suburb.localeCompare(b.suburb);
    });
    return new Map(sorted.map((item, index) => [item.id, index + 1]));
  }, [filteredSuburbs]);

  const sortedSuburbs = useMemo(() => {
    return [...filteredSuburbs].sort((a, b) => {
      if (sortField === "rank") {
        const aRank = rankById.get(a.id) ?? a.rank;
        const bRank = rankById.get(b.id) ?? b.rank;
        return sortDirection === "asc" ? aRank - bRank : bRank - aRank;
      }
      if (sortField === "score") {
        const aScore = scoreById.get(a.id) ?? -1;
        const bScore = scoreById.get(b.id) ?? -1;
        return sortDirection === "asc" ? aScore - bScore : bScore - aScore;
      }
      const left = a[sortField];
      const right = b[sortField];
      if (left == null) return right == null ? 0 : 1;
      if (right == null) return -1;
      const compared =
        typeof left === "string" && typeof right === "string"
          ? left.localeCompare(right)
          : Number(left) - Number(right);
      return sortDirection === "asc" ? compared : -compared;
    });
  }, [filteredSuburbs, rankById, scoreById, sortDirection, sortField]);

  const prices = useMemo(
    () =>
      filteredSuburbs.flatMap((item) =>
        item.dataStatus !== "not_published" && item.medianPrice != null
          ? [item.medianPrice]
          : [],
      ),
    [filteredSuburbs],
  );

  useEffect(() => setCurrentPage(1), [suburbs, filters, selectedState]);

  const totalPages = isNationalView
    ? 1
    : Math.ceil(sortedSuburbs.length / 20) || 1;
  const pageItems = isNationalView
    ? []
    : sortedSuburbs.slice((currentPage - 1) * 20, currentPage * 20);
  const start = isNationalView
    ? 1
    : sortedSuburbs.length === 0
      ? 0
      : (currentPage - 1) * 20 + 1;
  const end = isNationalView
    ? 8
    : Math.min(currentPage * 20, sortedSuburbs.length);

  const changeSort = (field: SortField) => {
    setCurrentPage(1);
    if (sortField === field) {
      setSortDirection((direction) => (direction === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const availableSuburbNames = useMemo(() => {
    const list = allSuburbs && allSuburbs.length > 0 ? allSuburbs : suburbs;
    const setNames = new Set(
      list
        .filter(
          (s) => selectedState === "All Australia" || s.state === selectedState,
        )
        .map((s) => s.suburb),
    );
    return Array.from(setNames).sort();
  }, [allSuburbs, selectedState, suburbs]);

  return (
    <section
      style={{ ...homeStyles.card, ...homeStyles.tableCard }}
      aria-label={isNationalView ? "State leaderboard" : "Suburb leaderboard"}
      data-node-id="366:21649"
      data-name="Leaderboard Panel"
      data-property-type={propertyType}
    >
      <header
        style={{
          ...homeStyles.tableHeader,
          position: "relative",
          zIndex: "var(--z-fixed, 300)",
        }}
        data-node-id={isTopSuburbsMode ? "858:28141" : "366:21650"}
      >
        <div data-node-id="366:21651" data-name="Frame">
          <div style={{ display: "flex", gap: 8, alignItems: "center" }} data-node-id="621:22874">
            <h2 style={homeStyles.boardTitle} data-node-id="366:21652">
              {isNationalView
                ? isTopSuburbsMode
                  ? "Top states"
                  : "State leaderboard · Australia"
                : isTopSuburbsMode
                  ? `Top suburbs · ${selectedState}`
                  : `Suburb leaderboard · ${selectedState}`}
            </h2>
            {selectedYear && (
              <div
                style={{
                  background:
                    propertyType === "units"
                      ? "var(--color-success-bg)"
                      : "var(--color-table-row-selected)",
                  padding: "0 12px",
                  borderRadius: 10,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
                data-node-id="621:22871"
              >
                <span
                  style={{
                    fontFamily: "var(--font-body)",
                    fontWeight: 600,
                    fontSize: 12,
                    lineHeight: "16px",
                    letterSpacing: "0.6px",
                    color:
                      propertyType === "units"
                        ? "var(--color-success)"
                        : "var(--color-primary)",
                  }}
                  data-node-id="621:22872"
                >
                  {selectedYear}
                </span>
              </div>
            )}
          </div>
          {!isTopSuburbsMode && (
            <p style={homeStyles.boardSubtitle} data-node-id="366:21653">
              {propertyType === "houses" ? "Houses" : "Units"}, ranked by Feasibility Composite Score. Click a row to fly to the {isNationalView ? "state" : "suburb"} on the map.
            </p>
          )}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <FilterQualityRisk
            filters={filters}
            availableSuburbs={availableSuburbNames}
            allSuburbs={allSuburbs ?? suburbs}
            selectedState={selectedState}
            propertyType={propertyType}
            onApply={(next) => {
              if (next.state !== selectedState && onStateSelect) {
                onStateSelect(next.state);
              }
              setFilters(next);
              setCurrentPage(1);
            }}
            onReset={() => {
              setFilters({
                ...DEFAULT_QUALITY_FILTERS,
                state: selectedState,
              });
              setCurrentPage(1);
            }}
          />
          {isTopSuburbsMode && (
            <div style={{ position: "relative" }}>
              <button
                type="button"
                onClick={() => setScoreInfoOpen((prev) => !prev)}
                aria-label="Composite score methodology info"
                style={{
                  background: "transparent",
                  border: "none",
                  color: "var(--color-text-muted)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: 2,
                }}
              >
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.5" />
                  <path
                    d="M10 6.5V10.5M10 13.5H10.01"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
              {scoreInfoOpen && (
                <div
                  role="tooltip"
                  style={{
                    position: "absolute",
                    right: 0,
                    top: 28,
                    width: 240,
                    padding: "10px 12px",
                    borderRadius: "var(--radius-card)",
                    background: "var(--color-neutral-900)",
                    color: "var(--color-neutral-50)",
                    border: "1px solid var(--color-border)",
                    fontSize: "var(--font-size-12)",
                    lineHeight: "var(--line-height-18)",
                    boxShadow: "var(--shadow-floating)",
                    zIndex: "var(--z-popover)",
                  }}
                >
                  Ranked by Composite Feasibility Score: 40% YoY Growth, 30% IRSAD Decile, and 30% Median Price.
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {/* VIEW 1: STATE LEADERBOARD (When All Australia is selected) */}
      {isNationalView ? (
        stateLeaderboardItems.length === 0 ? (
          /* EMPTY STATE VIEW */
          <EmptyState
            title={errorMessage ? "Unable to load data" : "No data available"}
            message={errorMessage ?? "Data is currently unavailable"}
            error={Boolean(errorMessage)}
          />
        ) : (
          <div style={homeStyles.tableWrap}>
            <table
              style={homeStyles.table}
              data-node-id="219:25440"
              data-name="Table"
            >
              <thead data-node-id="621:25340" data-name="Header tabel">
                <tr>
                  <th scope="col" style={{ ...columnStyle, width: 59 }}>
                    <button type="button" onClick={() => changeSort("rank")} style={headerButtonStyle}>
                      Rank<span style={sortIconStyle} aria-hidden="true" />
                    </button>
                  </th>
                  <th scope="col" style={{ ...columnStyle, width: 107 }}>
                    <button type="button" onClick={() => changeSort("state")} style={headerButtonStyle}>
                      State<span style={sortIconStyle} aria-hidden="true" />
                    </button>
                  </th>
                  <th scope="col" style={{ ...columnStyle, width: 114 }}>
                    <button type="button" onClick={() => changeSort("medianPrice")} style={headerButtonStyle}>
                      Median<span style={sortIconStyle} aria-hidden="true" />
                    </button>
                  </th>
                  <th scope="col" style={{ ...columnStyle, width: 114 }}>
                    <button type="button" onClick={() => changeSort("yoyChange")} style={headerButtonStyle}>
                      YoY<span style={sortIconStyle} aria-hidden="true" />
                    </button>
                  </th>
                  <th scope="col" style={{ ...columnStyle, width: 68 }}>
                    <IrsadTooltipHeader onSort={() => changeSort("seifaDecile")} />
                  </th>
                </tr>
              </thead>
              <tbody>
                {stateLeaderboardItems.map((item) => {
                  const isSelected = selectedState !== "All Australia" && selectedState === item.stateCode;
                  const hovered = hoveredId === item.id;
                  const rowBackground = isSelected
                    ? propertyType === "units"
                      ? "var(--color-success-bg)"
                      : "var(--color-table-row-selected)"
                    : hovered
                      ? propertyType === "units"
                        ? "var(--color-success-bg)"
                        : "var(--color-table-row-hover)"
                      : "transparent";

                  const isHighlighted = isSelected || hovered;

                  const activeCellStyle: React.CSSProperties = {
                    background: rowBackground,
                    border: "none",
                    borderBottom: "none",
                    transition: "background-color var(--transition-fast), color var(--transition-fast)",
                  };

                  return (
                    <tr
                      key={item.id}
                      onClick={() => {
                        if (onStateSelect) {
                          onStateSelect(item.stateCode);
                        }
                      }}
                      onMouseEnter={() => {
                        setHoveredId(item.id);
                        onHoverStateChange(item.stateCode);
                      }}
                      onMouseLeave={() => {
                        setHoveredId(null);
                        onHoverStateChange(null);
                      }}
                      data-leaderboard-row=""
                      style={{ cursor: "pointer" }}
                    >
                      <td
                        style={{
                          ...homeStyles.td,
                          ...activeCellStyle,
                          width: 59,
                          borderTopLeftRadius: isHighlighted ? 8 : undefined,
                          borderBottomLeftRadius: isHighlighted ? 8 : undefined,
                          color: "var(--color-text-muted)",
                          fontSize: 14,
                          fontWeight: 500,
                        }}
                      >
                        {item.rank}
                      </td>
                      <td style={{ ...homeStyles.td, ...activeCellStyle, width: 107 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, paddingLeft: 1 }}>
                          <span
                            aria-hidden="true"
                            style={{
                              display: "inline-block",
                              width: 9,
                              height: 9,
                              borderRadius: 2,
                              flexShrink: 0,
                              background:
                                (propertyType === "units"
                                  ? STATE_RANK_HEAT_COLORS_UNITS[item.rank]
                                  : STATE_RANK_HEAT_COLORS[item.rank]) ||
                                (propertyType === "units"
                                  ? "var(--color-secondary-900)"
                                  : "var(--color-primary-900)"),
                            }}
                          />
                          <span
                            style={{
                              color: "var(--color-text)",
                              fontSize: 14,
                              fontWeight: 500,
                              lineHeight: "20px",
                            }}
                            title={item.stateName}
                          >
                            {item.stateCode}
                            <span style={{ display: "none" }}>{item.stateName}</span>
                          </span>
                        </div>
                      </td>
                      <td
                        style={{
                          ...homeStyles.td,
                          ...activeCellStyle,
                          width: 114,
                          color: "var(--color-text)",
                          fontSize: 14,
                          fontWeight: 500,
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {formatPrice(item.medianPrice)}
                      </td>
                      <td
                        style={{
                          ...homeStyles.td,
                          ...activeCellStyle,
                          width: 114,
                          fontSize: 14,
                          fontWeight: 500,
                          color:
                            item.yoyChange == null
                              ? "var(--color-text-muted)"
                              : item.yoyChange < 0
                                ? "var(--color-danger)"
                                : "var(--color-success)",
                        }}
                      >
                        {formatPercent(item.yoyChange)}
                      </td>
                      <td
                        style={{
                          ...homeStyles.td,
                          ...activeCellStyle,
                          width: 68,
                          borderTopRightRadius: isHighlighted ? 8 : undefined,
                          borderBottomRightRadius: isHighlighted ? 8 : undefined,
                          color: "var(--color-text-muted)",
                          fontSize: 14,
                          fontWeight: 500,
                        }}
                      >
                        {item.irsadDecile ?? "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      ) : sortedSuburbs.length === 0 ? (
        /* EMPTY STATE VIEW */
        <EmptyState
          title={errorMessage ? "Unable to load data" : "No data available"}
          message={errorMessage ?? "Data is currently unavailable"}
          error={Boolean(errorMessage)}
        />
      ) : (
        /* VIEW 2: SUBURB LEADERBOARD (When a specific State is selected) */
        <div style={homeStyles.tableWrap}>
          <table
            style={homeStyles.table}
            data-node-id="219:25440"
            data-name="Table"
          >
            <thead data-node-id="214:20682" data-name="Header tabel">
              <tr>
                <th scope="col" style={{ ...columnStyle, width: 59 }}>
                  <button
                    type="button"
                    onClick={() => changeSort("rank")}
                    style={headerButtonStyle}
                  >
                    Rank<span style={sortIconStyle} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" style={{ ...columnStyle, width: 107 }}>
                  <button
                    type="button"
                    onClick={() => changeSort("suburb")}
                    style={headerButtonStyle}
                  >
                    Suburb<span style={sortIconStyle} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" style={{ ...columnStyle, width: 90 }}>
                  <button
                    type="button"
                    onClick={() => changeSort("state")}
                    style={headerButtonStyle}
                  >
                    State<span style={sortIconStyle} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" style={{ ...columnStyle, width: 84 }}>
                  <button
                    type="button"
                    onClick={() => changeSort("medianPrice")}
                    style={headerButtonStyle}
                  >
                    Median<span style={sortIconStyle} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" style={{ ...columnStyle, width: 84 }}>
                  <button
                    type="button"
                    onClick={() => changeSort("yoyChange")}
                    style={headerButtonStyle}
                  >
                    YoY<span style={sortIconStyle} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" style={{ ...columnStyle, width: 68 }}>
                  <IrsadTooltipHeader onSort={() => changeSort("seifaDecile")} />
                </th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((item) => {
                const selected = isSameSuburb(selectedSuburb, item);
                const hovered = hoveredId === item.id;
                const activeRow = selected || hovered;

                const rowBackground = selected
                  ? propertyType === "units"
                    ? "var(--color-success-bg)"
                    : "var(--color-table-row-selected)"
                  : hovered
                    ? propertyType === "units"
                      ? "var(--color-success-bg)"
                      : "var(--color-table-row-hover)"
                    : "transparent";

                const activeCellStyle: React.CSSProperties = {
                  background: rowBackground,
                  border: "none",
                  borderBottom: "none",
                  transition:
                    "background-color var(--transition-fast), color var(--transition-fast)",
                };

                const itemRank = rankById.get(item.id) ?? item.rank;
                const itemToSelect = item.rank === itemRank ? item : { ...item, rank: itemRank };

                return (
                  <tr
                    key={item.id}
                    onClick={() => onSuburbSelect(itemToSelect)}
                    onMouseEnter={() => {
                      setHoveredId(item.id);
                      onHoverStateChange(item.state);
                    }}
                    onMouseLeave={() => {
                      setHoveredId(null);
                      onHoverStateChange(null);
                    }}
                    aria-selected={selected}
                    data-leaderboard-row=""
                    data-node-id={
                      selected ? "219:25439" : hovered ? "219:24438" : undefined
                    }
                    data-variant={
                      selected ? "Table Select" : hovered ? "Table Hover" : undefined
                    }
                    style={{ cursor: "pointer" }}
                  >
                    <td
                      style={{
                        ...homeStyles.td,
                        ...activeCellStyle,
                        width: 59,
                        borderTopLeftRadius: activeRow ? 8 : undefined,
                        borderBottomLeftRadius: activeRow ? 8 : undefined,
                        color: "var(--color-text-muted)",
                        fontSize: 14,
                        fontWeight: 500,
                      }}
                    >
                      {rankById.get(item.id) ?? item.rank}
                    </td>
                    <td
                      style={{
                        ...homeStyles.td,
                        ...activeCellStyle,
                        width: 107,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center" }}>
                        <span
                          aria-hidden="true"
                          style={{
                            display: "inline-block",
                            width: 9,
                            height: 9,
                            marginRight: 6,
                            borderRadius: 2,
                            flexShrink: 0,
                            background: getChoroplethColor(
                              item.dataStatus === "not_published"
                                ? null
                                : item.medianPrice,
                              prices,
                              scaleType,
                              propertyType,
                            ),
                          }}
                        />
                        <span
                          style={{
                            display: "inline-block",
                            maxWidth: 90,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            verticalAlign: "middle",
                            color: "var(--color-text)",
                            fontSize: 14,
                            fontWeight: 500,
                          }}
                        >
                          {item.suburb}
                        </span>
                      </div>
                    </td>
                    <td
                      style={{
                        ...homeStyles.td,
                        ...activeCellStyle,
                        width: 90,
                        color: "var(--color-text-muted)",
                        fontSize: 14,
                        fontWeight: 500,
                      }}
                    >
                      {item.state}
                    </td>
                    <td
                      style={{
                        ...homeStyles.td,
                        ...activeCellStyle,
                        width: 84,
                        color: "var(--color-text)",
                        fontSize: 14,
                        fontWeight: 500,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {formatPrice(item.medianPrice)}
                    </td>
                    <td
                      data-positive={
                        item.yoyChange != null && item.yoyChange > 0
                          ? "true"
                          : undefined
                      }
                      data-negative={
                        item.yoyChange != null && item.yoyChange < 0
                          ? "true"
                          : undefined
                      }
                      style={{
                        ...homeStyles.td,
                        ...activeCellStyle,
                        width: 84,
                        fontSize: 14,
                        fontWeight: 500,
                        color:
                          item.yoyChange == null
                            ? "var(--color-text-muted)"
                            : item.yoyChange < 0
                              ? "var(--color-danger)"
                              : "var(--color-success)",
                      }}
                    >
                      {formatPercent(item.yoyChange)}
                    </td>
                    <td
                      style={{
                        ...homeStyles.td,
                        ...activeCellStyle,
                        width: 68,
                        borderTopRightRadius: activeRow ? 8 : undefined,
                        borderBottomRightRadius: activeRow ? 8 : undefined,
                        color: "var(--color-text-muted)",
                        fontSize: 14,
                        fontWeight: 500,
                      }}
                    >
                      {item.seifaDecile != null ? item.seifaDecile : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {!isNationalView && sortedSuburbs.length > 0 && (
        <TablePagerBar
          start={start}
          end={end}
          total={sortedSuburbs.length}
          page={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      )}
    </section>
  );
};

const headerButtonStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 2,
  padding: 0,
  border: 0,
  background: "transparent",
  color: "inherit",
  cursor: "pointer",
  font: "inherit",
};
