"use client";

import React, { useMemo } from "react";
import type { AustraliaState, PropertyType, SuburbLeaderboardItem } from "@/types/market";
import type { QualityFilters } from "@/components/filters/FilterQualityRisk";

export type MarketSortOption = "rank" | "medianPrice" | "yoyChange" | "grossYield";

interface MarketSummaryCardsProps {
  propertyType: PropertyType;
  selectedState: AustraliaState;
  suburbs: SuburbLeaderboardItem[];
  allSuburbs: SuburbLeaderboardItem[];
  sortBy: MarketSortOption;
  onSortChange: (sort: MarketSortOption) => void;
  qualityFilters: QualityFilters;
  onQualityFiltersChange: (filters: QualityFilters) => void;
  onReset: () => void;
}

function formatCompactPrice(val: number): string {
  if (!Number.isFinite(val) || val <= 0) return "—";
  if (val >= 1_000_000) {
    return `$${(val / 1_000_000).toFixed(2)}m`;
  }
  return `$${Math.round(val / 1_000)}k`;
}

const SPARKLINE_MEDIAN = [12, 16, 14, 24, 32, 28];
const SPARKLINE_VOLUME = [32, 20, 16, 12, 16, 14];
const SPARKLINE_YIELD = [12, 16, 20, 24, 28, 32];

export const MarketSummaryCards: React.FC<MarketSummaryCardsProps> = ({
  propertyType,
  selectedState,
  suburbs,
  allSuburbs,
  sortBy,
  onSortChange,
  qualityFilters,
  onQualityFiltersChange,
  onReset,
}) => {
  const stats = useMemo(() => {
    const scopeAll =
      selectedState === "All Australia"
        ? allSuburbs
        : allSuburbs.filter((s) => s.state === selectedState);

    const scopeFiltered =
      selectedState === "All Australia"
        ? suburbs
        : suburbs.filter((s) => s.state === selectedState);

    const published = scopeFiltered.filter(
      (s) => s.dataStatus !== "not_published" && s.medianPrice != null && s.medianPrice > 0,
    );

    const avgMedianPrice =
      published.length > 0
        ? published.reduce((acc, s) => acc + (s.medianPrice ?? 0), 0) / published.length
        : 0;

    const yoyItems = published.filter((s) => s.yoyChange != null);
    const avgYoy =
      yoyItems.length > 0
        ? Number(
            (yoyItems.reduce((acc, s) => acc + (s.yoyChange ?? 0), 0) / yoyItems.length).toFixed(
              1,
            ),
          )
        : null;

    const volumeItems = published.filter((s) => s.volume != null && s.volume > 0);
    const totalVolume = volumeItems.reduce((acc, s) => acc + (s.volume ?? 0), 0);
    const avgVolume = volumeItems.length > 0 ? Math.round(totalVolume / volumeItems.length) : 0;

    const yieldItems = published.filter((s) => s.grossYield != null && s.grossYield > 0);
    const avgYield =
      yieldItems.length > 0
        ? Number(
            (
              yieldItems.reduce((acc, s) => acc + (s.grossYield ?? 0), 0) / yieldItems.length
            ).toFixed(2),
          )
        : null;

    const totalCount = scopeAll.length > 0 ? scopeAll.length : scopeFiltered.length;
    const coveredCount = published.length;
    const coveragePct = totalCount > 0 ? Number(((coveredCount / totalCount) * 100).toFixed(1)) : 0;

    return {
      avgMedianPrice,
      avgYoy,
      totalVolume,
      avgVolume,
      avgYield,
      coveredCount,
      totalCount,
      coveragePct,
    };
  }, [allSuburbs, suburbs, selectedState]);

  const accentColor =
    propertyType === "units" ? "var(--color-secondary-900)" : "var(--color-primary-900)";
  const accentSoftBg =
    propertyType === "units" ? "var(--color-secondary-50)" : "var(--color-primary-50)";

  const qualityMode = qualityFilters.observedOnly
    ? qualityFilters.minimumInputs && qualityFilters.minimumInputs >= 4
      ? "high"
      : "published"
    : "any";

  const handleQualityChange = (mode: string) => {
    if (mode === "high") {
      onQualityFiltersChange({
        ...qualityFilters,
        observedOnly: true,
        minimumInputs: 4,
      });
    } else if (mode === "published") {
      onQualityFiltersChange({
        ...qualityFilters,
        observedOnly: true,
        minimumInputs: undefined,
      });
    } else {
      onQualityFiltersChange({
        ...qualityFilters,
        observedOnly: false,
        minimumInputs: undefined,
      });
    }
  };

  const cardStyle: React.CSSProperties = {
    background: "var(--color-bg)",
    border: "1px solid var(--color-neutral-50)",
    borderRadius: "var(--radius-card)",
    padding: "17px",
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: "var(--space-12)",
    boxShadow: "var(--shadow-xs)",
    minWidth: 0,
  };

  const iconBoxStyle: React.CSSProperties = {
    width: 28,
    height: 28,
    borderRadius: "var(--radius-input)",
    background: accentSoftBg,
    color: accentColor,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-16)", marginTop: "var(--space-16)" }}>
      {/* Page Title & Controls Row (Figma 858:27992) */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: "var(--space-12)",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <span
            style={{
              fontFamily: "var(--font-body)",
              fontSize: "var(--font-size-12)",
              lineHeight: "var(--line-height-18)",
              color: "var(--color-neutral-500)",
            }}
            data-node-id="858:27993"
          >
            Market Explorer / {selectedState !== "All Australia" ? selectedState : ""}
          </span>
          <h1
            style={{
              margin: 0,
              fontFamily: "var(--font-display)",
              fontSize: "var(--font-size-24)",
              fontWeight: "var(--font-weight-bold)",
              lineHeight: "var(--line-height-28)",
              color: "var(--color-text)",
              letterSpacing: "-0.3px",
            }}
          >
            Market Explorer
          </h1>
        </div>

        {/* Right Controls: Sort dropdown, Quality dropdown, Reset */}
        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-8)", flexWrap: "wrap" }}>
          <select
            aria-label="Sort suburbs by"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as MarketSortOption)}
            style={{
              height: 32,
              padding: "0 10px",
              borderRadius: "var(--radius-input)",
              border: "1px solid var(--color-neutral-100)",
              background: "var(--color-bg)",
              color: "var(--color-text)",
              fontFamily: "var(--font-body)",
              fontSize: "var(--font-size-12)",
              fontWeight: "var(--font-weight-medium)",
              cursor: "pointer",
            }}
          >
            <option value="rank">Composite score</option>
            <option value="medianPrice">Median price</option>
            <option value="yoyChange">YoY growth</option>
            <option value="grossYield">Gross yield</option>
          </select>

          <select
            aria-label="Filter by data quality"
            value={qualityMode}
            onChange={(e) => handleQualityChange(e.target.value)}
            style={{
              height: 32,
              padding: "0 10px",
              borderRadius: "var(--radius-input)",
              border: "1px solid var(--color-neutral-100)",
              background: "var(--color-bg)",
              color: "var(--color-text)",
              fontFamily: "var(--font-body)",
              fontSize: "var(--font-size-12)",
              fontWeight: "var(--font-weight-medium)",
              cursor: "pointer",
            }}
          >
            <option value="any">Any quality</option>
            <option value="published">Published only</option>
            <option value="high">High quality</option>
          </select>

          <button
            type="button"
            onClick={onReset}
            style={{
              height: 32,
              padding: "0 10px",
              border: "none",
              background: "transparent",
              color: "var(--color-neutral-500)",
              fontFamily: "var(--font-body)",
              fontSize: "var(--font-size-12)",
              fontWeight: "var(--font-weight-medium)",
              cursor: "pointer",
            }}
          >
            Reset
          </button>
        </div>
      </div>

      {/* 4 KPI Summary Cards (Figma 858:27996) */}
      <section
        aria-label="Market summary KPIs"
        data-node-id="858:27996"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "var(--space-16)",
        }}
      >
        {/* KPI 1: Avg Median Price */}
        <article style={cardStyle} data-node-id="858:27997">
          <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={iconBoxStyle} aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M8.39 1.72L13.78 7.11C14.07 7.4 14.07 7.87 13.78 8.16L8.16 13.78C7.87 14.07 7.4 14.07 7.11 13.78L1.72 8.39C1.58 8.25 1.5 8.06 1.5 7.86V2.25C1.5 1.84 1.84 1.5 2.25 1.5H7.86C8.06 1.5 8.25 1.58 8.39 1.72Z"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="4.75" cy="4.75" r="1" fill="currentColor" />
                </svg>
              </span>
              <span
                style={{
                  fontSize: "var(--font-size-12)",
                  fontWeight: "var(--font-weight-medium)",
                  color: "var(--color-text-muted)",
                }}
              >
                Median price
              </span>
            </div>

            <div
              style={{
                fontSize: "var(--font-size-24)",
                fontWeight: "var(--font-weight-bold)",
                lineHeight: "var(--line-height-28)",
                color: "var(--color-text)",
                marginTop: 6,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {formatCompactPrice(stats.avgMedianPrice)}
            </div>

            <div
              style={{
                fontSize: "var(--font-size-12)",
                fontWeight: "var(--font-weight-medium)",
                color:
                  stats.avgYoy == null
                    ? "var(--color-text-muted)"
                    : stats.avgYoy >= 0
                      ? "var(--color-success-900)"
                      : "var(--color-danger-900)",
              }}
            >
              {stats.avgYoy == null
                ? "Average across suburbs"
                : `${stats.avgYoy >= 0 ? "▲ +" : "▼ "}${stats.avgYoy}% YoY`}
            </div>
          </div>

          {/* Mini Sparkline */}
          <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 36 }} aria-hidden="true">
            {SPARKLINE_MEDIAN.map((h, i) => (
              <span
                key={i}
                style={{
                  width: 6,
                  height: h,
                  borderRadius: 3,
                  background: i >= 4 ? accentColor : "var(--color-primary-200)",
                }}
              />
            ))}
          </div>
        </article>

        {/* KPI 2: Sales Volume */}
        <article style={cardStyle} data-node-id="858:28018">
          <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={iconBoxStyle} aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M3.5 13V9M8 13V3M12.5 13V6.5"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              <span
                style={{
                  fontSize: "var(--font-size-12)",
                  fontWeight: "var(--font-weight-medium)",
                  color: "var(--color-text-muted)",
                }}
              >
                Sales volume
              </span>
            </div>

            <div
              style={{
                fontSize: "var(--font-size-24)",
                fontWeight: "var(--font-weight-bold)",
                lineHeight: "var(--line-height-28)",
                color: "var(--color-text)",
                marginTop: 6,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {stats.totalVolume > 0 ? stats.totalVolume.toLocaleString("en-AU") : "—"}
            </div>

            <div style={{ fontSize: "var(--font-size-12)", color: "var(--color-text-muted)" }}>
              {stats.avgVolume > 0
                ? `Avg ${stats.avgVolume.toLocaleString("en-AU")} / suburb`
                : "Across published suburbs"}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 36 }} aria-hidden="true">
            {SPARKLINE_VOLUME.map((h, i) => (
              <span
                key={i}
                style={{
                  width: 6,
                  height: h,
                  borderRadius: 3,
                  background: i === 0 ? "var(--color-neutral-300)" : "var(--color-neutral-500)",
                }}
              />
            ))}
          </div>
        </article>

        {/* KPI 3: Avg Gross Yield */}
        <article style={cardStyle} data-node-id="858:28039">
          <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={iconBoxStyle} aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M14 4.5L8.8 9.7L6.2 7.1L2 11.3M14 4.5H10.5M14 4.5V8"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span
                style={{
                  fontSize: "var(--font-size-12)",
                  fontWeight: "var(--font-weight-medium)",
                  color: "var(--color-text-muted)",
                }}
              >
                Avg gross yield
              </span>
            </div>

            <div
              style={{
                fontSize: "var(--font-size-24)",
                fontWeight: "var(--font-weight-bold)",
                lineHeight: "var(--line-height-28)",
                color: "var(--color-text)",
                marginTop: 6,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {stats.avgYield != null ? `${stats.avgYield.toFixed(2)}%` : "—"}
            </div>

            <div style={{ fontSize: "var(--font-size-12)", color: "var(--color-success-900)" }}>
              Average rental return
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 36 }} aria-hidden="true">
            {SPARKLINE_YIELD.map((h, i) => (
              <span
                key={i}
                style={{
                  width: 6,
                  height: h,
                  borderRadius: 3,
                  background: i >= 3 ? "var(--color-secondary-900)" : "var(--color-secondary-200)",
                }}
              />
            ))}
          </div>
        </article>

        {/* KPI 4: Suburbs Covered */}
        <article style={cardStyle} data-node-id="858:28060">
          <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={iconBoxStyle} aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M8 14C8 14 12.5 10.2 12.5 6.5C12.5 4.01 10.49 2 8 2C5.51 2 3.5 4.01 3.5 6.5C3.5 10.2 8 14 8 14Z"
                    stroke="currentColor"
                    strokeWidth="1.4"
                  />
                  <circle cx="8" cy="6.5" r="1.5" stroke="currentColor" strokeWidth="1.4" />
                </svg>
              </span>
              <span
                style={{
                  fontSize: "var(--font-size-12)",
                  fontWeight: "var(--font-weight-medium)",
                  color: "var(--color-text-muted)",
                }}
              >
                Suburbs covered
              </span>
            </div>

            <div
              style={{
                fontSize: "var(--font-size-24)",
                fontWeight: "var(--font-weight-bold)",
                lineHeight: "var(--line-height-28)",
                color: "var(--color-text)",
                marginTop: 6,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {stats.coveredCount.toLocaleString("en-AU")}
            </div>

            <div style={{ fontSize: "var(--font-size-12)", color: "var(--color-text-muted)" }}>
              of {stats.totalCount.toLocaleString("en-AU")}
            </div>
          </div>

          <span
            style={{
              padding: "4px 8px",
              borderRadius: "var(--radius-input)",
              background: "var(--color-success-bg)",
              color: "var(--color-success-900)",
              fontSize: "var(--font-size-12)",
              fontWeight: "var(--font-weight-semibold)",
              fontVariantNumeric: "tabular-nums",
              flexShrink: 0,
            }}
          >
            {stats.coveragePct}%
          </span>
        </article>
      </section>
    </div>
  );
};
