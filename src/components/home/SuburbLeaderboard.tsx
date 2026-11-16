"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AustraliaState, PropertyType, SuburbLeaderboardItem } from "@/types/market";
import { getChoroplethColor } from "@/lib/geo/choropleth";
import { AustralianStateStat, computeAustralianStateStats } from "@/lib/geo/stateStats";
import { EmptyState } from "./EmptyState";
import {
  DEFAULT_QUALITY_FILTERS,
  FilterQualityRisk,
  QualityFilters,
} from "./FilterQualityRisk";
import homeStyles from "./homeStyles";
import { TablePagerBar } from "./TablePagerBar";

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
}

type SortField = "rank" | "suburb" | "state" | "medianPrice" | "yoyChange" | "seifaDecile";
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

function IrsadTooltipHeader({
  onSort,
}: {
  onSort: () => void;
}) {
  const [tooltipOpen, setTooltipOpen] = useState(false);

  return (
    <div
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        gap: 3,
      }}
      onMouseEnter={() => setTooltipOpen(true)}
      onMouseLeave={() => setTooltipOpen(false)}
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

      {tooltipOpen && (
        <div
          role="tooltip"
          style={{
            position: "absolute",
            zIndex: 200,
            bottom: "calc(100% + 8px)",
            right: 0,
            width: 270,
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
              color: "var(--color-primary-900)",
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
          <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span
                style={{
                  fontWeight: 700,
                  color: "var(--color-secondary-900)",
                }}
              >
                Decile 10
              </span>
              <span>Top 10% (Most Advantaged)</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span
                style={{
                  fontWeight: 600,
                  color: "var(--color-secondary-900)",
                }}
              >
                Decile 7–9
              </span>
              <span>High (Above Average)</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span
                style={{
                  fontWeight: 500,
                  color: "var(--color-text-muted)",
                }}
              >
                Decile 4–6
              </span>
              <span>Moderate (National Average)</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span
                style={{
                  fontWeight: 600,
                  color: "var(--color-danger-900)",
                }}
              >
                Decile 1–3
              </span>
              <span>Low (Most Disadvantaged)</span>
            </div>
          </div>
        </div>
      )}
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
}) => {
  const [sortField, setSortField] = useState<SortField>("rank");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [internalFilters, setInternalFilters] = useState(DEFAULT_QUALITY_FILTERS);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const filters = qualityFilters ?? internalFilters;
  const setFilters = onQualityFiltersChange ?? setInternalFilters;

  const isNationalView = selectedState === "All Australia";

  // Compute State Leaderboard Data (8 States) when in National View
  const stateLeaderboardItems = useMemo(() => {
    if (!isNationalView) return [];
    const stats = stateStatsProp ?? computeAustralianStateStats(suburbs);
    return stats.map((item) => ({
      ...item,
      id: item.code,
      stateCode: item.code,
      stateName: item.name,
    }));
  }, [isNationalView, stateStatsProp, suburbs]);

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

  // Suburb ranking: highest Median Price becomes Rank #1
  const rankById = useMemo(() => {
    const sorted = [...filteredSuburbs].sort((a, b) => {
      const aPrice =
        a.dataStatus === "not_published" || a.medianPrice == null ? -1 : a.medianPrice;
      const bPrice =
        b.dataStatus === "not_published" || b.medianPrice == null ? -1 : b.medianPrice;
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
  }, [filteredSuburbs, rankById, sortDirection, sortField]);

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
    const setNames = new Set(
      suburbs
        .filter(
          (s) => selectedState === "All Australia" || s.state === selectedState,
        )
        .map((s) => s.suburb),
    );
    return Array.from(setNames).sort();
  }, [selectedState, suburbs]);

  return (
    <section
      style={{ ...homeStyles.card, ...homeStyles.tableCard }}
      aria-label={isNationalView ? "State leaderboard" : "Suburb leaderboard"}
      data-node-id="366:21649"
      data-name="Leaderboard Panel"
    >
      <header style={homeStyles.tableHeader} data-node-id="366:21650">
        <div data-node-id="366:21651" data-name="Frame">
          <h2 style={homeStyles.boardTitle} data-node-id="366:21652">
            {isNationalView
              ? "State leaderboard · Australia"
              : `Suburb leaderboard · ${selectedState}`}
          </h2>
          <p style={homeStyles.boardSubtitle} data-node-id="366:21653">
            {propertyType === "houses" ? "Houses" : "Units"}, sorted by Median Price. Click a row to fly to the {isNationalView ? "state" : "suburb"} on the map.
          </p>
        </div>
        <FilterQualityRisk
          filters={filters}
          availableSuburbs={availableSuburbNames}
          allSuburbs={allSuburbs ?? suburbs}
          onApply={(next) => {
            if (next.state !== selectedState && onStateSelect) {
              onStateSelect(next.state);
            }
            setFilters(next);
            setCurrentPage(1);
          }}
          onReset={() => {
            setFilters(DEFAULT_QUALITY_FILTERS);
            setCurrentPage(1);
          }}
        />
      </header>

      {/* VIEW 1: STATE LEADERBOARD (When All Australia is selected) */}
      {isNationalView ? (
        <div style={homeStyles.tableWrap}>
          <table
            style={homeStyles.table}
            data-node-id="219:25440"
            data-name="Table"
          >
            <thead data-node-id="214:20682" data-name="Header tabel">
              <tr>
                <th scope="col" style={{ ...columnStyle, width: 60 }}>
                  <button type="button" onClick={() => changeSort("rank")} style={headerButtonStyle}>
                    Rank<span style={sortIconStyle} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" style={{ ...columnStyle, width: 170 }}>
                  <button type="button" onClick={() => changeSort("state")} style={headerButtonStyle}>
                    State<span style={sortIconStyle} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" style={{ ...columnStyle, width: 120 }}>
                  <button type="button" onClick={() => changeSort("medianPrice")} style={headerButtonStyle}>
                    Median<span style={sortIconStyle} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" style={{ ...columnStyle, width: 70 }}>
                  <button type="button" onClick={() => changeSort("yoyChange")} style={headerButtonStyle}>
                    YoY<span style={sortIconStyle} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" style={{ ...columnStyle, width: 90 }}>
                  <IrsadTooltipHeader onSort={() => changeSort("seifaDecile")} />
                </th>
              </tr>
            </thead>
            <tbody>
              {stateLeaderboardItems.map((item) => {
                const hovered = hoveredId === item.id;
                const rowBackground = hovered
                  ? "rgba(254, 240, 233, 0.6)"
                  : "transparent";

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
                        width: 60,
                        borderTopLeftRadius: hovered ? 8 : undefined,
                        borderBottomLeftRadius: hovered ? 8 : undefined,
                        color: "var(--color-text)",
                        fontWeight: 600,
                      }}
                    >
                      {item.rank}
                    </td>
                    <td style={{ ...homeStyles.td, ...activeCellStyle, width: 170 }}>
                      <div style={{ display: "flex", alignItems: "center" }}>
                        <span
                          aria-hidden="true"
                          style={{
                            display: "inline-block",
                            width: 10,
                            height: 10,
                            marginRight: 8,
                            borderRadius: 2,
                            flexShrink: 0,
                            background: "var(--color-primary-900)",
                          }}
                        />
                        <strong
                          style={{
                            color: "var(--color-text)",
                            fontWeight: 600,
                            marginRight: 6,
                          }}
                        >
                          {item.stateName}
                        </strong>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "1px 5px",
                            borderRadius: 4,
                            background: "var(--color-primary-50)",
                            color: "var(--color-primary-900)",
                            fontSize: 10,
                            fontWeight: 700,
                          }}
                        >
                          {item.stateCode}
                        </span>
                      </div>
                    </td>
                    <td
                      style={{
                        ...homeStyles.td,
                        ...activeCellStyle,
                        width: 120,
                        color: "var(--color-text)",
                        fontWeight: 600,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {formatPrice(item.medianPrice)}
                    </td>
                    <td
                      style={{
                        ...homeStyles.td,
                        ...activeCellStyle,
                        width: 70,
                        fontWeight: 600,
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
                        width: 90,
                        borderTopRightRadius: hovered ? 8 : undefined,
                        borderBottomRightRadius: hovered ? 8 : undefined,
                        color: "var(--color-text-muted)",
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
                <th scope="col" style={{ ...columnStyle, width: 130 }}>
                  <button
                    type="button"
                    onClick={() => changeSort("suburb")}
                    style={headerButtonStyle}
                  >
                    Suburb<span style={sortIconStyle} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" style={{ ...columnStyle, width: 60 }}>
                  <button
                    type="button"
                    onClick={() => changeSort("state")}
                    style={headerButtonStyle}
                  >
                    State<span style={sortIconStyle} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" style={{ ...columnStyle, width: 110 }}>
                  <button
                    type="button"
                    onClick={() => changeSort("medianPrice")}
                    style={headerButtonStyle}
                  >
                    Median<span style={sortIconStyle} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" style={{ ...columnStyle, width: 65 }}>
                  <button
                    type="button"
                    onClick={() => changeSort("yoyChange")}
                    style={headerButtonStyle}
                  >
                    YoY<span style={sortIconStyle} aria-hidden="true" />
                  </button>
                </th>
                <th scope="col" style={{ ...columnStyle, width: 85 }}>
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
                  ? "#FEF0E9"
                  : hovered
                    ? "rgba(254, 240, 233, 0.6)"
                    : "transparent";

                const activeCellStyle: React.CSSProperties = {
                  background: rowBackground,
                  border: "none",
                  borderBottom: "none",
                  transition:
                    "background-color var(--transition-fast), color var(--transition-fast)",
                };

                return (
                  <tr
                    key={item.id}
                    onClick={() => onSuburbSelect(item)}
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
                        color: activeRow
                          ? "var(--color-text)"
                          : "var(--color-text-muted)",
                        fontWeight: activeRow ? 600 : 500,
                      }}
                    >
                      {rankById.get(item.id) ?? item.rank}
                    </td>
                    <td
                      style={{
                        ...homeStyles.td,
                        ...activeCellStyle,
                        width: 130,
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
                            ),
                          }}
                        />
                        <span
                          style={{
                            display: "inline-block",
                            maxWidth: 110,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            verticalAlign: "middle",
                            color: "var(--color-text)",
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
                        width: 60,
                        color: "var(--color-text-muted)",
                      }}
                    >
                      {item.state}
                    </td>
                    <td
                      style={{
                        ...homeStyles.td,
                        ...activeCellStyle,
                        width: 110,
                        color: "var(--color-text)",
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
                        width: 65,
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
                        width: 85,
                        borderTopRightRadius: activeRow ? 8 : undefined,
                        borderBottomRightRadius: activeRow ? 8 : undefined,
                        color: "var(--color-text-muted)",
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
