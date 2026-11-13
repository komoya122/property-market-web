"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AustraliaState, PropertyType, SuburbLeaderboardItem } from "@/types/market";
import { getChoroplethColor } from "@/lib/geo/choropleth";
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
  suburbs: SuburbLeaderboardItem[];
  selectedSuburb: SuburbLeaderboardItem | null;
  onSuburbSelect: (suburb: SuburbLeaderboardItem) => void;
  onHoverStateChange: (state: AustraliaState | null) => void;
  errorMessage?: string | null;
  scaleType: "log" | "linear";
  qualityFilters?: QualityFilters;
  onQualityFiltersChange?: (filters: QualityFilters) => void;
}

type SortField = "rank" | "suburb" | "state" | "medianPrice" | "yoyChange" | "volume" | "seifaDecile";
type SortDirection = "asc" | "desc";

function isSameSuburb(left: SuburbLeaderboardItem | null, right: SuburbLeaderboardItem) {
  return Boolean(left && (left.id === right.id ||
    (left.suburb.toLowerCase() === right.suburb.toLowerCase() && left.state === right.state)));
}

function availableInputCount(item: SuburbLeaderboardItem) {
  return [item.medianPrice, item.grossYield, item.yoyChange, item.volume, item.seifaDecile]
    .filter((value) => value != null).length;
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

export const SuburbLeaderboard: React.FC<SuburbLeaderboardProps> = ({
  propertyType,
  selectedState,
  suburbs,
  selectedSuburb,
  onSuburbSelect,
  onHoverStateChange,
  errorMessage,
  scaleType,
  qualityFilters,
  onQualityFiltersChange,
}) => {
  const [sortField, setSortField] = useState<SortField>("rank");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [internalFilters, setInternalFilters] = useState(DEFAULT_QUALITY_FILTERS);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const filters = qualityFilters ?? internalFilters;
  const setFilters = onQualityFiltersChange ?? setInternalFilters;

  const filteredSuburbs = useMemo(() => suburbs.filter((item) => {
    if (filters.observedOnly && item.dataStatus !== "published") return false;
    if (availableInputCount(item) < filters.minimumInputs) return false;
    if (item.medianPrice != null && item.medianPrice > filters.maximumMedianPrice * 1_000_000) return false;
    return item.seifaDecile == null || item.seifaDecile >= filters.minimumSeifaDecile;
  }), [filters, suburbs]);

  const sortedSuburbs = useMemo(() => [...filteredSuburbs].sort((a, b) => {
    const left = a[sortField];
    const right = b[sortField];
    if (left == null) return right == null ? 0 : 1;
    if (right == null) return -1;
    const compared = typeof left === "string" && typeof right === "string"
      ? left.localeCompare(right)
      : Number(left) - Number(right);
    return sortDirection === "asc" ? compared : -compared;
  }), [filteredSuburbs, sortDirection, sortField]);

  const rankById = useMemo(
    () =>
      new Map(
        [...filteredSuburbs]
          .sort((left, right) => left.rank - right.rank)
          .map((item, index) => [item.id, index + 1]),
      ),
    [filteredSuburbs],
  );

  const prices = useMemo(() => filteredSuburbs.flatMap((item) =>
    item.dataStatus !== "not_published" && item.medianPrice != null ? [item.medianPrice] : []),
  [filteredSuburbs]);

  useEffect(() => setCurrentPage(1), [suburbs, filters]);
  const totalPages = Math.ceil(sortedSuburbs.length / 20) || 1;
  const pageItems = sortedSuburbs.slice((currentPage - 1) * 20, currentPage * 20);
  const start = sortedSuburbs.length === 0 ? 0 : (currentPage - 1) * 20 + 1;
  const end = Math.min(currentPage * 20, sortedSuburbs.length);

  const changeSort = (field: SortField) => {
    setCurrentPage(1);
    if (sortField === field) {
      setSortDirection((direction) => direction === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const headers: { field: SortField; title: string; width: number }[] = [
    { field: "rank", title: "Rank", width: 59 },
    { field: "suburb", title: "Suburb", width: 107 },
    { field: "state", title: "State", width: 60 },
    { field: "medianPrice", title: "Median", width: 98 },
    { field: "yoyChange", title: "YoY", width: 52 },
  ];

  return (
    <section
      style={{ ...homeStyles.card, ...homeStyles.tableCard }}
      aria-label="Suburb leaderboard"
      data-node-id="366:21649"
      data-name="Leaderboard Panel"
    >
      <header style={homeStyles.tableHeader} data-node-id="366:21650">
        <div data-node-id="366:21651" data-name="Frame">
          <h2 style={homeStyles.boardTitle} data-node-id="366:21652">
            Suburb leaderboard · {selectedState}
          </h2>
          <p style={homeStyles.boardSubtitle} data-node-id="366:21653">
            {propertyType === "houses" ? "Houses" : "Units"}, sorted by Median Price. Click a row to fly to the suburb on the map.
          </p>
        </div>
        <FilterQualityRisk
          filters={filters}
          onApply={(next) => {
            setFilters(next);
            setCurrentPage(1);
          }}
          onReset={() => {
            setFilters(DEFAULT_QUALITY_FILTERS);
            setCurrentPage(1);
          }}
        />
      </header>

      {sortedSuburbs.length === 0 ? (
        <EmptyState
          title={errorMessage ? "Unable to load data" : "No data available"}
          message={errorMessage ?? "Data is currently unavailable"}
          error={Boolean(errorMessage)}
        />
      ) : (
        <div style={homeStyles.tableWrap}>
          <table style={homeStyles.table} data-node-id="219:25440" data-name="Table">
            <thead data-node-id="214:20682" data-name="Header tabel">
              <tr>
                {headers.map(({ field, title, width }) => (
                  <th key={field} scope="col" style={{ ...columnStyle, width }}>
                    <button
                      type="button"
                      onClick={() => changeSort(field)}
                      style={headerButtonStyle}
                    >
                      {title}<span style={sortIconStyle} aria-hidden="true" />
                    </button>
                  </th>
                ))}
                <th scope="col" style={{ ...columnStyle, width: 80, cursor: "default" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 2 }}>
                    12M Fcst
                    <span style={sortIconStyle} aria-hidden="true" />
                  </span>
                </th>
                {(["volume", "seifaDecile"] as const).map((field) => (
                  <th key={field} scope="col" style={{ ...columnStyle, width: field === "volume" ? 69 : 63 }}>
                    <button type="button" onClick={() => changeSort(field)} style={headerButtonStyle}>
                      {field === "volume" ? "Volume" : "SEIFA"}
                      <span style={sortIconStyle} aria-hidden="true" />
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageItems.map((item) => {
                const selected = isSameSuburb(selectedSuburb, item);
                const hovered = hoveredId === item.id;
                const activeRow = selected || hovered;

                // Figma 219:25439 (Select: #FEF0E9) vs Figma 219:24438 (Hover: rgba(254, 240, 233, 0.6))
                // Dark mode hover and select overrides are applied via globals.css with tr[data-leaderboard-row]
                const rowBackground = selected
                  ? "#FEF0E9"
                  : hovered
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
                    data-node-id={selected ? "219:25439" : hovered ? "219:24438" : undefined}
                    data-variant={selected ? "Table Select" : hovered ? "Table Hover" : undefined}
                    style={{ cursor: "pointer" }}
                  >
                    <td style={{
                      ...homeStyles.td,
                      ...activeCellStyle,
                      width: 59,
                      borderTopLeftRadius: activeRow ? 8 : undefined,
                      borderBottomLeftRadius: activeRow ? 8 : undefined,
                      color: activeRow ? "var(--color-text)" : "var(--color-text-muted)",
                      fontWeight: activeRow ? 600 : 500,
                    }}>
                      {rankById.get(item.id) ?? item.rank}
                    </td>
                    <td style={{ ...homeStyles.td, ...activeCellStyle, width: 107 }}>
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
                              item.dataStatus === "not_published" ? null : item.medianPrice,
                              prices,
                              scaleType,
                            ),
                          }}
                        />
                        <span
                          style={{
                            display: "inline-block",
                            maxWidth: 92,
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
                    <td style={{ ...homeStyles.td, ...activeCellStyle, width: 60, color: "var(--color-text-muted)" }}>{item.state}</td>
                    <td style={{
                      ...homeStyles.td,
                      ...activeCellStyle,
                      width: 98,
                      color: "var(--color-text)",
                      fontWeight: 500,
                      fontVariantNumeric: "tabular-nums",
                    }}>
                      {formatPrice(item.medianPrice)}
                    </td>
                    <td
                      data-positive={item.yoyChange != null && item.yoyChange > 0 ? "true" : undefined}
                      data-negative={item.yoyChange != null && item.yoyChange < 0 ? "true" : undefined}
                      style={{
                        ...homeStyles.td,
                        ...activeCellStyle,
                        width: 52,
                        fontWeight: 500,
                        color: item.yoyChange == null
                          ? "var(--color-text-muted)"
                          : item.yoyChange < 0
                          ? "var(--color-danger)"
                          : "var(--color-success)",
                      }}
                    >
                      {formatPercent(item.yoyChange)}
                    </td>
                    <td style={{ ...homeStyles.td, ...activeCellStyle, width: 80, color: "var(--color-text-muted)" }} aria-label="Forecast unavailable">—</td>
                    <td style={{ ...homeStyles.td, ...activeCellStyle, width: 69, color: "var(--color-text-muted)" }}>{item.volume ?? "—"}</td>
                    <td style={{
                      ...homeStyles.td,
                      ...activeCellStyle,
                      width: 63,
                      borderTopRightRadius: activeRow ? 8 : undefined,
                      borderBottomRightRadius: activeRow ? 8 : undefined,
                      color: "var(--color-text-muted)",
                    }}>{item.seifaDecile ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {sortedSuburbs.length > 0 && (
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
