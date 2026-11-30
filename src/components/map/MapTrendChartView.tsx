"use client";

import React, { useState, useMemo, useRef, useCallback, useEffect } from "react";
import type { PropertyType } from "@/types/market";
import type { AustralianStateStat } from "@/lib/geo/stateStats";

interface MapTrendChartViewProps {
  propertyType?: PropertyType;
  selectedYear?: string;
  stateStats?: AustralianStateStat[] | null;
}

interface StateSeriesConfig {
  id: string;
  label: string;
  shortLabel: string;
  colorVar: string;
  isDashed?: boolean;
  defaultActive: boolean;
}

const ALL_SERIES_CONFIG: StateSeriesConfig[] = [
  {
    id: "NSW",
    label: "NSW",
    shortLabel: "NSW",
    colorVar: "var(--color-primary-900)",
    defaultActive: true,
  },
  {
    id: "AUS",
    label: "Australia",
    shortLabel: "Aus",
    colorVar: "var(--color-neutral-900)",
    isDashed: true,
    defaultActive: true,
  },
  {
    id: "VIC",
    label: "VIC",
    shortLabel: "VIC",
    colorVar: "var(--color-secondary-900)",
    defaultActive: true,
  },
  {
    id: "QLD",
    label: "QLD",
    shortLabel: "QLD",
    colorVar: "var(--color-secondary-600)",
    defaultActive: true,
  },
  {
    id: "WA",
    label: "WA",
    shortLabel: "WA",
    colorVar: "var(--color-primary-600)",
    defaultActive: false,
  },
  {
    id: "SA",
    label: "SA",
    shortLabel: "SA",
    colorVar: "var(--color-warning-900)",
    defaultActive: false,
  },
  {
    id: "TAS",
    label: "TAS",
    shortLabel: "TAS",
    colorVar: "var(--color-primary-700)",
    defaultActive: false,
  },
  {
    id: "ACT",
    label: "ACT",
    shortLabel: "ACT",
    colorVar: "var(--color-secondary-700)",
    defaultActive: false,
  },
  {
    id: "NT",
    label: "NT",
    shortLabel: "NT",
    colorVar: "var(--color-danger-700)",
    defaultActive: false,
  },
];

type TimeframeKey = "1Y" | "3Y" | "5Y" | "10Y";

interface HistoricalYearRecord {
  periodYear: number;
  label: string;
  states: Record<string, { medianPrice: number; avgPrice: number }>;
  national: { medianPrice: number; avgPrice: number };
}

interface TimelineTick {
  label: string;
  subLabel: string;
  tooltipTitle: string;
  fraction: number;
  year: number;
  /** Interpolation weight between year and year+1 (0..1) */
  yearFraction: number;
}

const TIMEFRAME_RANGES: Record<TimeframeKey, { startYear: number; endYear: number; label: string }> = {
  "1Y": { startYear: 2025, endYear: 2026, label: "Jan 2025 - Dec 2026" },
  "3Y": { startYear: 2024, endYear: 2026, label: "Jan 2024 - Dec 2026" },
  "5Y": { startYear: 2022, endYear: 2026, label: "Jan 2022 - Dec 2026" },
  "10Y": { startYear: 2021, endYear: 2026, label: "Jan 2021 - Dec 2026" },
};

function formatPrice(valInThousands: number): string {
  if (!Number.isFinite(valInThousands) || valInThousands <= 0) return "—";
  if (valInThousands >= 1000) {
    return `$${(valInThousands / 1000).toFixed(2)}m`;
  }
  return `$${Math.round(valInThousands)}k`;
}

function formatAxisTick(valInThousands: number): string {
  if (valInThousands >= 1000) {
    const millions = valInThousands / 1000;
    return Number.isInteger(millions) ? `$${millions}.0m` : `$${Number(millions.toFixed(2))}m`;
  }
  return `$${Math.round(valInThousands)}k`;
}

// Smooth cubic Bézier spline generator passing through all points
function generateSplinePath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  const first = points[0];
  if (!first) return "";
  if (points.length === 1) return `M ${first.x.toFixed(1)} ${first.y.toFixed(1)}`;

  let d = `M ${first.x.toFixed(1)} ${first.y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)] ?? first;
    const p1 = points[i] ?? first;
    const p2 = points[i + 1] ?? first;
    const p3 = points[Math.min(points.length - 1, i + 2)] ?? p2;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export const MapTrendChartView: React.FC<MapTrendChartViewProps> = ({
  propertyType = "houses",
  selectedYear = "2026",
  stateStats,
}) => {
  const [activeTimeframe, setActiveTimeframe] = useState<TimeframeKey>("3Y");
  const [activeSeriesIds, setActiveSeriesIds] = useState<Set<string>>(
    () => new Set(ALL_SERIES_CONFIG.filter((s) => s.defaultActive).map((s) => s.id)),
  );
  const [historicalData, setHistoricalData] = useState<HistoricalYearRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const chartSvgRef = useRef<SVGSVGElement | null>(null);

  // Fetch real database historical trends on mount and propertyType change
  useEffect(() => {
    let isCancelled = false;
    setIsLoading(true);

    fetch(`/api/suburbs/states/trends?property_type=${propertyType}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!isCancelled) {
          if (json?.data && Array.isArray(json.data)) {
            setHistoricalData(json.data);
          }
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!isCancelled) {
          console.warn("Could not load dynamic state historical trends:", err);
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [propertyType]);

  // Build timeline ticks based on active timeframe and available DB years
  const timelineTicks: TimelineTick[] = useMemo(() => {
    const range = TIMEFRAME_RANGES[activeTimeframe];
    if (activeTimeframe === "1Y") {
      // 8 quarterly points across 2025 - 2026 (matching Figma 873:39609)
      return [
        { label: "Jan", subLabel: "2025", tooltipTitle: "Jan 2025", fraction: 0.0, year: 2025, yearFraction: 0.0 },
        { label: "Apr", subLabel: "", tooltipTitle: "Apr 2025", fraction: 1 / 7, year: 2025, yearFraction: 0.25 },
        { label: "Jul", subLabel: "", tooltipTitle: "Jul 2025", fraction: 2 / 7, year: 2025, yearFraction: 0.5 },
        { label: "Oct", subLabel: "", tooltipTitle: "Oct 2025", fraction: 3 / 7, year: 2025, yearFraction: 0.75 },
        { label: "Jan", subLabel: "2026", tooltipTitle: "Jan 2026", fraction: 4 / 7, year: 2026, yearFraction: 0.0 },
        { label: "Apr", subLabel: "", tooltipTitle: "Apr 2026", fraction: 5 / 7, year: 2026, yearFraction: 0.35 },
        { label: "Jul", subLabel: "", tooltipTitle: "Jul 2026", fraction: 6 / 7, year: 2026, yearFraction: 0.7 },
        { label: "Oct", subLabel: "", tooltipTitle: "Oct 2026", fraction: 1.0, year: 2026, yearFraction: 1.0 },
      ];
    }

    const years: number[] = [];
    for (let y = range.startYear; y <= range.endYear; y++) {
      years.push(y);
    }

    if (years.length === 3) {
      // 3Y (2024 - 2026): semi-annual points for smooth 5-6 point curve
      return [
        { label: "Jan", subLabel: "2024", tooltipTitle: "Jan 2024", fraction: 0.0, year: 2024, yearFraction: 0.0 },
        { label: "Jul", subLabel: "", tooltipTitle: "Jul 2024", fraction: 0.2, year: 2024, yearFraction: 0.5 },
        { label: "Jan", subLabel: "2025", tooltipTitle: "Jan 2025", fraction: 0.4, year: 2025, yearFraction: 0.0 },
        { label: "Jul", subLabel: "", tooltipTitle: "Jul 2025", fraction: 0.6, year: 2025, yearFraction: 0.5 },
        { label: "Jan", subLabel: "2026", tooltipTitle: "Jan 2026", fraction: 0.8, year: 2026, yearFraction: 0.0 },
        { label: "Dec", subLabel: "", tooltipTitle: "Dec 2026", fraction: 1.0, year: 2026, yearFraction: 1.0 },
      ];
    }

    // 5Y or 10Y: one point per database year
    return years.map((yr, idx) => ({
      label: String(yr),
      subLabel: "",
      tooltipTitle: String(yr),
      fraction: years.length > 1 ? idx / (years.length - 1) : 1,
      year: yr,
      yearFraction: 0,
    }));
  }, [activeTimeframe]);

  // Default hover index near the right-most historical focus point
  const effectiveHoverIndex =
    hoverIndex !== null && hoverIndex < timelineTicks.length
      ? hoverIndex
      : Math.max(0, timelineTicks.length - 2);

  // Map state codes to their current live prices (in thousands) and YoY change from DB
  const stateDataMap = useMemo(() => {
    const map = new Map<string, { price: number; yoy: number | null }>();
    const statsByState = new Map((stateStats ?? []).map((s) => [s.code, s]));

    const targetYearNum = Number(selectedYear) || 2026;
    const latestDbRecord =
      historicalData.find((d) => d.periodYear === targetYearNum) ??
      historicalData[historicalData.length - 1];
    const prevDbRecord = historicalData.find(
      (d) => d.periodYear === (latestDbRecord?.periodYear ?? targetYearNum) - 1,
    );

    // National benchmark from DB historical data or average of stateStats
    let nationalPrice = 0;
    let nationalYoy: number | null = null;

    if (latestDbRecord?.national?.avgPrice) {
      nationalPrice = Math.round(latestDbRecord.national.avgPrice / 1000);
      if (prevDbRecord?.national?.avgPrice && prevDbRecord.national.avgPrice > 0) {
        nationalYoy = Number(
          (
            ((latestDbRecord.national.avgPrice - prevDbRecord.national.avgPrice) /
              prevDbRecord.national.avgPrice) *
            100
          ).toFixed(1),
        );
      }
    } else if (stateStats && stateStats.length > 0) {
      const valid = stateStats.filter((s) => s.medianPrice > 0);
      if (valid.length > 0) {
        nationalPrice = Math.round(
          valid.reduce((acc, s) => acc + s.medianPrice, 0) / valid.length / 1000,
        );
      }
      const validYoy = stateStats.filter((s) => s.yoyChange != null);
      if (validYoy.length > 0) {
        nationalYoy = Number(
          (
            validYoy.reduce((acc, s) => acc + (s.yoyChange ?? 0), 0) / validYoy.length
          ).toFixed(1),
        );
      }
    }

    ALL_SERIES_CONFIG.forEach((series) => {
      if (series.id === "AUS") {
        map.set("AUS", { price: nationalPrice, yoy: nationalYoy });
        return;
      }

      const stat = statsByState.get(series.id as AustralianStateStat["code"]);
      const dbState = latestDbRecord?.states?.[series.id];
      const prevDbState = prevDbRecord?.states?.[series.id];

      const price =
        stat && stat.medianPrice > 0
          ? Math.round(stat.medianPrice / 1000)
          : dbState?.avgPrice
            ? Math.round(dbState.avgPrice / 1000)
            : 0;

      let yoy: number | null = stat?.yoyChange != null ? Number(stat.yoyChange.toFixed(1)) : null;
      if (yoy == null && dbState?.avgPrice && prevDbState?.avgPrice && prevDbState.avgPrice > 0) {
        yoy = Number(
          (((dbState.avgPrice - prevDbState.avgPrice) / prevDbState.avgPrice) * 100).toFixed(1),
        );
      }

      map.set(series.id, { price, yoy });
    });

    return map;
  }, [stateStats, historicalData, selectedYear]);

  // Compute timeline price trajectories strictly from database historical records
  const seriesTrajectoryMap = useMemo(() => {
    const trajectories = new Map<string, number[]>();
    const byYear = new Map(historicalData.map((d) => [d.periodYear, d]));

    ALL_SERIES_CONFIG.forEach((series) => {
      const latestPrice = stateDataMap.get(series.id)?.price ?? 0;

      const getYearPrice = (yr: number): number => {
        const rec = byYear.get(yr);
        if (!rec) return latestPrice;
        if (series.id === "AUS") {
          return rec.national?.avgPrice ? Math.round(rec.national.avgPrice / 1000) : latestPrice;
        }
        const st = rec.states?.[series.id];
        return st?.avgPrice ? Math.round(st.avgPrice / 1000) : latestPrice;
      };

      const points = timelineTicks.map((tick) => {
        const pCurrent = getYearPrice(tick.year);
        const pNext = getYearPrice(Math.min(2026, tick.year + 1));
        if (tick.yearFraction === 0 || tick.year >= 2026) {
          return pCurrent;
        }
        return Math.round(pCurrent * (1 - tick.yearFraction) + pNext * tick.yearFraction);
      });

      trajectories.set(series.id, points);
    });

    return trajectories;
  }, [historicalData, stateDataMap, timelineTicks]);

  // Dynamically calculate Y-axis range from active series values
  const { yMin, yMax, yTicks } = useMemo(() => {
    const activeValues: number[] = [];
    ALL_SERIES_CONFIG.forEach((series) => {
      if (!activeSeriesIds.has(series.id)) return;
      const pts = seriesTrajectoryMap.get(series.id) ?? [];
      pts.forEach((v) => {
        if (v > 0) activeValues.push(v);
      });
    });

    if (activeValues.length === 0) {
      return {
        yMin: 600,
        yMax: 1400,
        yTicks: [1400, 1200, 1000, 800, 600],
      };
    }

    const rawMin = Math.min(...activeValues);
    const rawMax = Math.max(...activeValues);
    const step = rawMax - rawMin > 600 ? 150 : 100;
    const minVal = Math.max(0, Math.floor((rawMin - step * 0.4) / 50) * 50);
    const maxVal = Math.ceil((rawMax + step * 0.4) / 50) * 50;
    const safeMax = maxVal <= minVal ? minVal + 200 : maxVal;

    const span = safeMax - minVal;
    const ticks = [
      safeMax,
      Math.round(minVal + span * 0.75),
      Math.round(minVal + span * 0.5),
      Math.round(minVal + span * 0.25),
      minVal,
    ];

    return { yMin: minVal, yMax: safeMax, yTicks: ticks };
  }, [activeSeriesIds, seriesTrajectoryMap]);

  // SVG Coordinate dimensions: plotWidth 440 inside viewBox 560 -> 120px clean margin for end labels
  const plotWidth = 440;
  const plotHeight = 340;
  const topPad = 12;

  const scalePoint = useCallback(
    (ptIdx: number, price: number) => {
      const pt = timelineTicks[ptIdx] ?? timelineTicks[0]!;
      const x = pt.fraction * plotWidth;
      const denom = yMax - yMin || 1;
      const normalizedY = (price - yMin) / denom;
      const y = plotHeight - Math.max(0, Math.min(1, normalizedY)) * (plotHeight - topPad);
      return { x, y };
    },
    [timelineTicks, plotWidth, plotHeight, topPad, yMin, yMax],
  );

  // Compute SVG Bézier paths + non-overlapping end label Y offsets
  const seriesPaths = useMemo(() => {
    const rawItems: Array<{
      id: string;
      linePath: string;
      areaPath: string;
      endX: number;
      endY: number;
      labelY: number;
    }> = [];

    ALL_SERIES_CONFIG.forEach((series) => {
      const prices = seriesTrajectoryMap.get(series.id) ?? [];
      const coords = prices.map((price, idx) => scalePoint(idx, price));
      const linePath = generateSplinePath(coords);
      const lastCoord = coords[coords.length - 1] ?? { x: plotWidth, y: plotHeight };
      const firstCoord = coords[0] ?? { x: 0, y: plotHeight };
      const areaPath = `${linePath} L ${lastCoord.x.toFixed(1)} ${plotHeight} L ${firstCoord.x.toFixed(1)} ${plotHeight} Z`;

      rawItems.push({
        id: series.id,
        linePath,
        areaPath,
        endX: lastCoord.x,
        endY: lastCoord.y,
        labelY: lastCoord.y + 4,
      });
    });

    // Prevent label overlap for active series at the right endpoint
    const activeItems = rawItems
      .filter((item) => activeSeriesIds.has(item.id))
      .sort((a, b) => a.labelY - b.labelY);

    for (let i = 1; i < activeItems.length; i++) {
      const prev = activeItems[i - 1]!;
      const curr = activeItems[i]!;
      if (curr.labelY - prev.labelY < 14) {
        curr.labelY = prev.labelY + 14;
      }
    }

    return new Map(rawItems.map((item) => [item.id, item]));
  }, [seriesTrajectoryMap, scalePoint, plotWidth, plotHeight, activeSeriesIds]);

  const toggleSeries = useCallback((id: string) => {
    setActiveSeriesIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        if (next.size > 1) next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleSelectAll = useCallback(() => {
    setActiveSeriesIds((prev) => {
      if (prev.size === ALL_SERIES_CONFIG.length) {
        return new Set(ALL_SERIES_CONFIG.filter((s) => s.defaultActive).map((s) => s.id));
      }
      return new Set(ALL_SERIES_CONFIG.map((s) => s.id));
    });
  }, []);

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!chartSvgRef.current) return;
    const rect = chartSvgRef.current.getBoundingClientRect();
    const plotPixelWidth = rect.width * (plotWidth / 560);
    const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / plotPixelWidth));

    let closestIdx = 0;
    let minDiff = Number.POSITIVE_INFINITY;
    timelineTicks.forEach((pt, idx) => {
      const diff = Math.abs(pt.fraction - relX);
      if (diff < minDiff) {
        minDiff = diff;
        closestIdx = idx;
      }
    });
    setHoverIndex(closestIdx);
  };

  const currentHoverTick = timelineTicks[effectiveHoverIndex] ?? timelineTicks[0]!;
  const hoverXCoord = currentHoverTick.fraction * plotWidth;
  const hoverPercent = (hoverXCoord / 560) * 100;
  const flipTooltipLeft = currentHoverTick.fraction > 0.65;

  const accentColorVar =
    propertyType === "units" ? "var(--color-secondary-900)" : "var(--color-primary-900)";
  const accentBgVar =
    propertyType === "units" ? "var(--color-secondary-50)" : "var(--color-primary-50)";

  return (
    <div
      className="animate-panel-fade"
      style={{
        display: "flex",
        flexDirection: "column",
        flex: 1,
        minHeight: 0,
        width: "100%",
        fontFamily: "var(--font-sans)",
      }}
      data-testid="map-trend-chart-view"
      data-node-id="876:40677"
    >
      {/* 1) Filter Toolbar: Underline tabs left | Period & Filters buttons right */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottom: "1px solid var(--color-neutral-50)",
          padding: "var(--space-12) var(--space-24) var(--space-12)",
          gap: "var(--space-16)",
        }}
        data-node-id="876:40228"
      >
        {/* Left: Timeframe tabs */}
        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-16)" }} role="tablist">
          {(["1Y", "3Y", "5Y", "10Y"] as TimeframeKey[]).map((tf) => {
            const isActive = activeTimeframe === tf;
            return (
              <button
                key={tf}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActiveTimeframe(tf);
                  setHoverIndex(null);
                }}
                style={{
                  background: "transparent",
                  border: "none",
                  borderBottom: isActive
                    ? `2px solid ${accentColorVar}`
                    : "2px solid transparent",
                  paddingBottom: 8,
                  fontSize: "var(--font-size-12)",
                  fontWeight: "var(--font-weight-semibold)",
                  color: isActive ? "var(--color-text)" : "var(--color-neutral-500)",
                  cursor: "pointer",
                  letterSpacing: "0.6px",
                  transition: "all var(--transition-fast)",
                }}
              >
                {tf}
              </button>
            );
          })}
        </div>

        {/* Right: Date range pill & Filters count badge */}
        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-8)" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--space-8)",
              height: 36,
              padding: "0 14px",
              background: "var(--color-bg)",
              border: "1px solid var(--color-neutral-50)",
              borderRadius: "var(--radius-card)",
              fontSize: "var(--font-size-12)",
              fontWeight: "var(--font-weight-semibold)",
              color: "var(--color-text)",
              letterSpacing: "0.4px",
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M7.25 6V2C7.25 1.58 7.58 1.25 8 1.25C8.42 1.25 8.75 1.58 8.75 2V6C8.75 6.42 8.42 6.75 8 6.75C7.58 6.75 7.25 6.42 7.25 6Z"
                fill="currentColor"
              />
              <path
                d="M15.25 6V2C15.25 1.58 15.58 1.25 16 1.25C16.42 1.25 16.75 1.58 16.75 2V6C16.75 6.42 16.42 6.75 16 6.75C15.58 6.75 15.25 6.42 15.25 6Z"
                fill="currentColor"
              />
              <path
                d="M20.25 6C20.25 5.31 19.69 4.75 19 4.75H5C4.31 4.75 3.75 5.31 3.75 6V20C3.75 20.69 4.31 21.25 5 21.25H19C19.69 21.25 20.25 20.69 20.25 20V6ZM21.75 20C21.75 21.52 20.52 22.75 19 22.75H5C3.48 22.75 2.25 21.52 2.25 20V6C2.25 4.48 3.48 3.25 5 3.25H19C20.52 3.25 21.75 4.48 21.75 6V20Z"
                fill="currentColor"
              />
            </svg>
            <span>{TIMEFRAME_RANGES[activeTimeframe].label}</span>
          </div>

          <button
            type="button"
            onClick={handleSelectAll}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--space-8)",
              height: 36,
              padding: "0 14px",
              background: "var(--color-bg)",
              border: "1px solid var(--color-neutral-50)",
              borderRadius: "var(--radius-card)",
              fontSize: "var(--font-size-12)",
              fontWeight: "var(--font-weight-semibold)",
              color: "var(--color-text)",
              cursor: "pointer",
              letterSpacing: "0.4px",
              transition: "all var(--transition-fast)",
            }}
          >
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M8.84 9.16C8.88 8.77 9.04 8.4 9.31 8.1L14.12 2.78C14.16 2.66 14.15 2.6 14.09 2.53C14.07 2.51 14.04 2.5 14 2.5H2C1.96 2.5 1.93 2.51 1.91 2.53C1.83 2.63 1.83 2.72 1.88 2.78L6.69 8.1C7 8.44 7.17 8.88 7.17 9.33V13.33L8.83 14V9.33L8.84 9.16Z"
                fill="currentColor"
              />
            </svg>
            <span>States</span>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                minWidth: 18,
                height: 18,
                padding: "0 4px",
                borderRadius: "var(--radius-full)",
                background: accentColorVar,
                color: "var(--color-primary-contrast)",
                fontSize: "var(--font-size-10)",
                fontWeight: "var(--font-weight-bold)",
              }}
            >
              {activeSeriesIds.size}
            </span>
          </button>
        </div>
      </div>

      {/* 2) Main Chart Area (2 Columns) */}
      <div
        style={{
          display: "flex",
          flex: 1,
          minHeight: 0,
          width: "100%",
          padding: "var(--space-16) 20px var(--space-16)",
          gap: "var(--space-16)",
        }}
      >
        {/* Left Column (~75% Width): Interactive Chart */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            position: "relative",
            minWidth: 0,
            justifyContent: "space-between",
          }}
        >
          {isLoading && historicalData.length === 0 ? (
            <div
              style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--color-text-muted)",
                fontSize: "var(--font-size-14)",
              }}
              role="status"
            >
              Loading historical price trends from database…
            </div>
          ) : (
            <>
              <div style={{ display: "flex", flex: 1, position: "relative", minHeight: 280 }}>
                {/* Y-Axis Labels */}
                <div
                  style={{
                    width: 52,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    paddingTop: 6,
                    paddingBottom: 16,
                    textAlign: "right",
                    fontSize: "var(--font-size-12)",
                    color: "var(--color-neutral-500)",
                    fontWeight: "var(--font-weight-regular)",
                    paddingRight: 10,
                    userSelect: "none",
                    flexShrink: 0,
                  }}
                >
                  {yTicks.map((tick, idx) => (
                    <div key={idx}>{formatAxisTick(tick)}</div>
                  ))}
                </div>

                {/* Plot Area SVG */}
                <div
                  style={{
                    flex: 1,
                    position: "relative",
                    display: "flex",
                    flexDirection: "column",
                    minWidth: 0,
                  }}
                >
                  <svg
                    ref={chartSvgRef}
                    viewBox="0 0 560 360"
                    preserveAspectRatio="none"
                    style={{
                      width: "100%",
                      height: "100%",
                      minHeight: 280,
                      maxHeight: 380,
                      overflow: "visible",
                      cursor: "crosshair",
                      display: "block",
                    }}
                    onPointerMove={handlePointerMove}
                  >
                    <defs>
                      <linearGradient
                        id="trendAreaGradient"
                        x1="0"
                        y1="12"
                        x2="0"
                        y2={plotHeight}
                        gradientUnits="userSpaceOnUse"
                      >
                        <stop offset="0%" stopColor={accentColorVar} stopOpacity="0.16" />
                        <stop offset="100%" stopColor={accentBgVar} stopOpacity="0.01" />
                      </linearGradient>
                    </defs>

                    {/* Horizontal Gridlines + Baseline */}
                    {[0, 0.25, 0.5, 0.75].map((ratio, idx) => {
                      const y = topPad + ratio * (plotHeight - topPad);
                      return (
                        <line
                          key={idx}
                          x1="0"
                          y1={y}
                          x2={plotWidth}
                          y2={y}
                          stroke="var(--color-neutral-50)"
                          strokeWidth="1"
                        />
                      );
                    })}
                    <line
                      x1="0"
                      y1={plotHeight}
                      x2={plotWidth}
                      y2={plotHeight}
                      stroke="var(--color-neutral-100)"
                      strokeWidth="1"
                    />

                    {/* Primary Area Gradient Fill (NSW when active) */}
                    {activeSeriesIds.has("NSW") && seriesPaths.has("NSW") && (
                      <path
                        d={seriesPaths.get("NSW")!.areaPath}
                        fill="url(#trendAreaGradient)"
                        style={{ transition: "opacity var(--transition-base)" }}
                      />
                    )}

                    {/* Render Active Series Lines */}
                    {ALL_SERIES_CONFIG.map((series) => {
                      const isActive = activeSeriesIds.has(series.id);
                      const pData = seriesPaths.get(series.id);
                      if (!isActive || !pData) return null;

                      return (
                        <g key={series.id} style={{ transition: "opacity var(--transition-base)" }}>
                          <path
                            d={pData.linePath}
                            stroke={series.colorVar}
                            strokeWidth={series.id === "NSW" ? 2.8 : 2.1}
                            strokeDasharray={series.isDashed ? "4 3" : undefined}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            fill="none"
                            style={{ transition: "all var(--transition-base)" }}
                          />
                          <circle
                            cx={pData.endX}
                            cy={pData.endY}
                            r="4"
                            fill={series.colorVar}
                            stroke="var(--color-bg)"
                            strokeWidth="2"
                          />
                          <text
                            x={pData.endX + 10}
                            y={pData.labelY}
                            fill={series.colorVar}
                            fontSize="11"
                            fontWeight="700"
                            fontFamily="var(--font-sans)"
                          >
                            {series.shortLabel}
                          </text>
                        </g>
                      );
                    })}

                    {/* Vertical Hover Guideline */}
                    <line
                      x1={hoverXCoord}
                      y1={topPad}
                      x2={hoverXCoord}
                      y2={plotHeight}
                      stroke="var(--color-neutral-500)"
                      strokeWidth="1.2"
                      strokeDasharray="3 3"
                      style={{ transition: "x1 var(--transition-fast), x2 var(--transition-fast)" }}
                    />

                    {/* Intersecting Dots on Hover Guideline */}
                    {ALL_SERIES_CONFIG.map((series) => {
                      if (!activeSeriesIds.has(series.id)) return null;
                      const prices = seriesTrajectoryMap.get(series.id);
                      if (!prices) return null;
                      const priceAtHover = prices[effectiveHoverIndex] ?? 0;
                      const pt = scalePoint(effectiveHoverIndex, priceAtHover);

                      return (
                        <circle
                          key={`hover-dot-${series.id}`}
                          cx={hoverXCoord}
                          cy={pt.y}
                          r="4.5"
                          fill={series.colorVar}
                          stroke="var(--color-bg)"
                          strokeWidth="2"
                          style={{ transition: "all var(--transition-fast)" }}
                        />
                      );
                    })}
                  </svg>

                  {/* Floating Dark Popover Tooltip */}
                  <div
                    style={{
                      position: "absolute",
                      left: `${hoverPercent}%`,
                      top: "26%",
                      transform: flipTooltipLeft
                        ? "translateX(calc(-100% - 12px))"
                        : "translateX(12px)",
                      display: "flex",
                      flexDirection: flipTooltipLeft ? "row-reverse" : "row",
                      alignItems: "center",
                      zIndex: "var(--z-popover)",
                      pointerEvents: "none",
                      transition: "left var(--transition-fast), transform var(--transition-fast)",
                    }}
                  >
                    {/* Pointer Arrow */}
                    <div
                      style={{
                        width: 6,
                        height: 12,
                        flexShrink: 0,
                        transform: flipTooltipLeft ? "rotate(180deg)" : undefined,
                      }}
                    >
                      <svg width="6" height="12" viewBox="0 0 6 12" fill="none">
                        <path d="M0 6L6 0V12L0 6Z" fill="var(--color-neutral-900)" />
                      </svg>
                    </div>

                    {/* Tooltip Card Body */}
                    <div
                      style={{
                        background: "var(--color-neutral-900)",
                        borderRadius: "var(--radius-card)",
                        padding: "8px 12px",
                        boxShadow: "var(--shadow-floating)",
                        display: "flex",
                        flexDirection: "column",
                        gap: 5,
                        minWidth: 132,
                      }}
                    >
                      <div
                        style={{
                          borderBottom: "1px solid var(--color-neutral-700)",
                          paddingBottom: 4,
                          fontSize: "var(--font-size-10)",
                          fontWeight: "var(--font-weight-bold)",
                          color: "var(--color-primary-contrast)",
                        }}
                      >
                        {currentHoverTick.tooltipTitle}
                      </div>

                      {ALL_SERIES_CONFIG.filter((s) => activeSeriesIds.has(s.id)).map((series) => {
                        const trajectory = seriesTrajectoryMap.get(series.id);
                        const priceAtHover = trajectory?.[effectiveHoverIndex] ?? 0;

                        return (
                          <div
                            key={series.id}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: 10,
                              fontSize: "var(--font-size-10)",
                              color: "var(--color-primary-contrast)",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <span
                                style={{
                                  width: 6,
                                  height: 6,
                                  borderRadius: "var(--radius-full)",
                                  background:
                                    series.id === "AUS"
                                      ? "var(--color-primary-contrast)"
                                      : series.colorVar,
                                  flexShrink: 0,
                                }}
                              />
                              <span>{series.label}</span>
                            </div>
                            <span style={{ fontWeight: "var(--font-weight-semibold)" }}>
                              {formatPrice(priceAtHover)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* X-Axis Timeline Labels */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginLeft: 52,
                  paddingRight: "21%",
                  paddingTop: 8,
                  fontSize: "var(--font-size-12)",
                  color: "var(--color-neutral-500)",
                  userSelect: "none",
                }}
              >
                {timelineTicks.map((pt, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      minWidth: 28,
                    }}
                  >
                    <span>{pt.label}</span>
                    {pt.subLabel && (
                      <span
                        style={{
                          fontSize: "var(--font-size-10)",
                          color: "var(--color-neutral-400)",
                          marginTop: 2,
                        }}
                      >
                        {pt.subLabel}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Right Column (~25% Width): State Series Selector Aside */}
        <aside
          style={{
            width: 204,
            borderLeft: "1px solid var(--color-neutral-50)",
            paddingLeft: 14,
            display: "flex",
            flexDirection: "column",
            gap: 4,
            overflowY: "auto",
            flexShrink: 0,
          }}
          data-name="Aside - State series selector"
        >
          {/* Top row: Select all / Reset button */}
          <div style={{ display: "flex", justifyContent: "flex-end", paddingBottom: 4 }}>
            <button
              type="button"
              onClick={handleSelectAll}
              style={{
                background: "none",
                border: "none",
                color: accentColorVar,
                fontSize: "var(--font-size-12)",
                fontWeight: "var(--font-weight-medium)",
                cursor: "pointer",
                padding: "2px 4px",
                transition: "color var(--transition-fast)",
              }}
            >
              {activeSeriesIds.size === ALL_SERIES_CONFIG.length ? "Reset" : "Select all"}
            </button>
          </div>

          {/* Series Items List */}
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {ALL_SERIES_CONFIG.map((series) => {
              const isActive = activeSeriesIds.has(series.id);
              const data = stateDataMap.get(series.id) ?? { price: 0, yoy: null };

              return (
                <div
                  key={series.id}
                  onClick={() => toggleSeries(series.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    height: 40,
                    padding: "0 10px",
                    borderRadius: "var(--radius-card)",
                    background:
                      isActive && series.id === "NSW"
                        ? accentBgVar
                        : isActive
                          ? "var(--color-surface)"
                          : "transparent",
                    cursor: "pointer",
                    transition: "all var(--transition-fast)",
                  }}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isActive}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggleSeries(series.id);
                    }
                  }}
                >
                  {/* Left: Circle Checkbox + Line indicator + State Label */}
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div
                      style={{
                        width: 16,
                        height: 16,
                        borderRadius: "var(--radius-full)",
                        background: isActive ? series.colorVar : "transparent",
                        border: isActive ? "none" : "1.5px solid var(--color-neutral-200)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                        transition: "all var(--transition-fast)",
                      }}
                    >
                      {isActive && (
                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                          <path
                            d="M8.33 2.5L3.75 7.08L1.67 5"
                            stroke="var(--color-primary-contrast)"
                            strokeWidth="1.25"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </div>

                    <div
                      style={{
                        width: 12,
                        height: 2,
                        borderRadius: "var(--radius-full)",
                        background: isActive ? series.colorVar : "var(--color-neutral-100)",
                        borderTop:
                          series.isDashed && isActive
                            ? "2px dashed var(--color-neutral-900)"
                            : undefined,
                        flexShrink: 0,
                        transition: "all var(--transition-fast)",
                      }}
                    />

                    <span
                      style={{
                        fontSize: "var(--font-size-12)",
                        fontWeight: isActive ? 600 : 500,
                        color: isActive ? "var(--color-text)" : "var(--color-text-muted)",
                        letterSpacing: "0.3px",
                      }}
                    >
                      {series.label}
                    </span>
                  </div>

                  {/* Right: Live DB Price + YoY Change */}
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
                    <span
                      style={{
                        fontSize: "var(--font-size-12)",
                        fontWeight: isActive ? 600 : 500,
                        color: isActive ? "var(--color-text)" : "var(--color-neutral-400)",
                      }}
                    >
                      {formatPrice(data.price)}
                    </span>
                    {isActive && data.yoy != null && (
                      <span
                        style={{
                          fontSize: "var(--font-size-10)",
                          fontWeight: "var(--font-weight-bold)",
                          color:
                            data.yoy >= 0
                              ? "var(--color-success-900)"
                              : "var(--color-danger-900)",
                        }}
                      >
                        {data.yoy >= 0 ? `+${data.yoy}%` : `${data.yoy}%`}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
};
