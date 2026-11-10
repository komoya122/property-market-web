"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AustraliaState, PropertyType, SuburbLeaderboardItem } from "@/types/market";
import { getChoroplethColor } from "@/lib/geo/choropleth";
import { EmptyState } from "./EmptyState";
import {
  DEFAULT_QUALITY_FILTERS,
  FilterQualityRisk,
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
  padding: "0 6px",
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
}) => {
  const [sortField, setSortField] = useState<SortField>("rank");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState(DEFAULT_QUALITY_FILTERS);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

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

  const headers: { field: SortField; title: string }[] = [
    { field: "rank", title: "Rank" },
    { field: "suburb", title: "Suburb" },
    { field: "state", title: "State" },
    { field: "medianPrice", title: "Median" },
    { field: "yoyChange", title: "YoY" },
  ];

  return (
    <section style={{ ...homeStyles.card, ...homeStyles.tableCard }} aria-label="Suburb leaderboard">
      <header style={homeStyles.tableHeader}>
        <div>
          <h2 style={homeStyles.cardTitle}>Suburb leaderboard · {selectedState}</h2>
          <p style={homeStyles.cardSubtitle}>
            {propertyType === "houses" ? "Houses" : "Units"}, sorted by Median Price. Ranks reflect active filters.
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
          <table style={homeStyles.table}>
            <thead>
              <tr>
                {headers.map(({ field, title }) => (
                  <th key={field} scope="col" style={columnStyle}>
                    <button
                      type="button"
                      onClick={() => changeSort(field)}
                      style={headerButtonStyle}
                    >
                      {title}<span style={sortIconStyle} aria-hidden="true" />
                    </button>
                  </th>
                ))}
                <th scope="col" style={{ ...columnStyle, cursor: "default" }}>12M Fcst</th>
                {(["volume", "seifaDecile"] as const).map((field) => (
                  <th key={field} scope="col" style={columnStyle}>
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
                const activeRow = selected || hoveredId === item.id;
                const activeCellStyle: React.CSSProperties = activeRow
                  ? { background: "#FEF0E9" }
                  : {};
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
                    style={{ cursor: "pointer" }}
                  >
                    <td style={{
                      ...homeStyles.td,
                      ...activeCellStyle,
                      borderTopLeftRadius: activeRow ? 8 : undefined,
                      borderBottomLeftRadius: activeRow ? 8 : undefined,
                      color: "var(--color-text-muted)",
                    }}>
                      {rankById.get(item.id) ?? item.rank}
                    </td>
                    <td style={{ ...homeStyles.td, ...activeCellStyle, maxWidth: 132 }}>
                      <span
                        aria-hidden="true"
                        style={{
                          display: "inline-block",
                          width: 8,
                          height: 8,
                          marginRight: 6,
                          borderRadius: 2,
                          background: getChoroplethColor(
                            item.dataStatus === "not_published" ? null : item.medianPrice,
                            prices,
                            scaleType,
                          ),
                        }}
                      />
                      <span style={{ display: "inline-block", maxWidth: 100, overflow: "hidden", textOverflow: "ellipsis", verticalAlign: "middle" }}>
                        {item.suburb}
                      </span>
                    </td>
                    <td style={{ ...homeStyles.td, ...activeCellStyle, color: "var(--color-text-muted)" }}>{item.state}</td>
                    <td style={{ ...homeStyles.td, ...activeCellStyle, fontVariantNumeric: "tabular-nums" }}>{formatPrice(item.medianPrice)}</td>
                    <td style={{
                      ...homeStyles.td,
                      ...activeCellStyle,
                      color: item.yoyChange == null ? "var(--color-text-muted)" : item.yoyChange < 0 ? "var(--color-danger-900)" : "var(--color-secondary-900)",
                    }}>
                      {formatPercent(item.yoyChange)}
                    </td>
                    <td style={{ ...homeStyles.td, ...activeCellStyle, color: "var(--color-text-muted)" }} aria-label="Forecast unavailable">—</td>
                    <td style={{ ...homeStyles.td, ...activeCellStyle, color: "var(--color-text-muted)" }}>{item.volume ?? "—"}</td>
                    <td style={{
                      ...homeStyles.td,
                      ...activeCellStyle,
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
