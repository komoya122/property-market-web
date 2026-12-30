"use client";

import React, { useMemo, useState } from "react";
import { formatCompactAud, type SuburbSectionBaseProps } from "./types";
import { SuburbInfoIcon } from "./SuburbInfoIcon";

type RangeOption = "3Y" | "5Y" | "10Y";

const METRO_BY_STATE: Record<string, string> = {
  NSW: "Sydney metro",
  VIC: "Melbourne metro",
  QLD: "Brisbane metro",
  WA: "Perth metro",
  SA: "Adelaide metro",
  TAS: "Hobart metro",
  ACT: "Canberra metro",
  NT: "Darwin metro",
};

export const SuburbPriceTrendCard: React.FC<SuburbSectionBaseProps> = ({
  data,
  propertyType,
}) => {
  const [range, setRange] = useState<RangeOption>("10Y");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const isUnits = propertyType === "units";
  const accentColor = isUnits ? "var(--color-secondary-900)" : "var(--color-primary-900)";
  const accentSoftBg = isUnits ? "var(--color-success-bg)" : "var(--color-table-row-selected)";

  const currentMedian = data.marketProfile.medianPrice ?? 862_000;
  const latestMetroFromDb =
    data.stateBenchmarkHistory && data.stateBenchmarkHistory.length > 0
      ? data.stateBenchmarkHistory[data.stateBenchmarkHistory.length - 1]!.medianPrice
      : null;
  const metroMedian = latestMetroFromDb ?? Math.round(currentMedian * 1.35);
  const growthPa = data.marketProfile.priceChange12mPct ?? 3.7;
  const metroLabel = METRO_BY_STATE[data.identity.stateCode] ?? "State metro";

  const series = useMemo(() => {
    const dbSales = data.salesHistory ?? [];
    const dbMetroMap = new Map((data.stateBenchmarkHistory ?? []).map((m) => [m.year, m.medianPrice]));
    if (dbSales.length >= 2) {
      const maxCount = range === "3Y" ? 3 : range === "5Y" ? 5 : 10;
      const sliced = dbSales.slice(-maxCount);
      return sliced.map((row) => ({
        year: String(row.year),
        suburb: row.medianPrice,
        metro: dbMetroMap.get(row.year) ?? metroMedian,
      }));
    }

    const years =
      range === "3Y"
        ? ["2024", "2025", "2026"]
        : range === "5Y"
          ? ["2022", "2023", "2024", "2025", "2026"]
          : ["2016", "2018", "2020", "2022", "2024", "2026"];
    const step = growthPa / 100;
    return years.map((year, idx) => {
      const yearsBack = years.length - 1 - idx;
      const factor = Math.pow(1 + Math.max(-0.08, Math.min(0.12, step * 0.65)), -yearsBack);
      const wave = idx % 2 === 0 ? 1 : 1.02;
      return {
        year,
        suburb: Math.round(currentMedian * factor * wave),
        metro: Math.round(metroMedian * factor * (idx % 2 === 0 ? 1.01 : 0.99)),
      };
    });
  }, [range, currentMedian, metroMedian, growthPa, data.salesHistory, data.stateBenchmarkHistory]);

  const width = 800;
  const height = 220;
  const pad = { top: 14, right: 16, bottom: 26, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const allVals = series.flatMap((p) => [p.suburb, p.metro]);
  const minVal = Math.min(...allVals) * 0.9;
  const maxVal = Math.max(...allVals) * 1.06;

  const toX = (i: number) =>
    pad.left + (series.length > 1 ? (i / (series.length - 1)) * plotW : plotW / 2);
  const toY = (v: number) =>
    pad.top + plotH - ((v - minVal) / Math.max(1, maxVal - minVal)) * plotH;

  const suburbPts = series.map((p, i) => ({ x: toX(i), y: toY(p.suburb) }));
  const metroPts = series.map((p, i) => ({ x: toX(i), y: toY(p.metro) }));

  const buildPath = (pts: { x: number; y: number }[]) =>
    pts.map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`).join(" ");

  const suburbLine = buildPath(suburbPts);
  const suburbArea = `${suburbLine} L ${suburbPts[suburbPts.length - 1]!.x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${suburbPts[0]!.x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`;
  const metroLine = buildPath(metroPts);

  const activeIdx = hoverIdx ?? Math.max(0, series.length - 2);
  const activePoint = series[activeIdx];
  const activeX = toX(activeIdx);

  return (
    <article
      data-node-id="813:27468"
      style={{
        background: "var(--color-bg)",
        border: "1px solid var(--color-border)",
        borderRadius: 10,
        padding: 20,
        display: "flex",
        flexDirection: "column",
        gap: 16,
        minWidth: 0,
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 24, alignItems: "flex-end", flexWrap: "wrap" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--color-text-muted)" }}>
              <span style={{ width: 8, height: 8, borderRadius: 9999, background: accentColor }} />
              Median price
            </span>
            <strong style={{ fontSize: 20, fontWeight: 700, color: "var(--color-text)" }}>
              {formatCompactAud(currentMedian)}
            </strong>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--color-text-muted)" }}>
              <span style={{ width: 8, height: 8, borderRadius: 9999, background: "var(--color-text)" }} />
              {metroLabel}
            </span>
            <strong style={{ fontSize: 20, fontWeight: 700, color: "var(--color-text)" }}>
              {formatCompactAud(metroMedian)}
            </strong>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontSize: 12, color: "var(--color-text-muted)" }}>Growth p.a. (5y)</span>
            <strong
              style={{
                fontSize: 20,
                fontWeight: 700,
                color: growthPa >= 0 ? "var(--color-success)" : "var(--color-danger)",
              }}
            >
              {growthPa >= 0 ? "▲ +" : "▼ "}
              {growthPa.toFixed(1)}%
            </strong>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {(["3Y", "5Y", "10Y"] as const).map((opt) => {
            const active = range === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setRange(opt)}
                style={{
                  padding: "3px 10px",
                  borderRadius: 6,
                  border: "none",
                  background: active ? accentSoftBg : "transparent",
                  color: active ? accentColor : "var(--color-text-muted)",
                  fontSize: 12,
                  fontWeight: 500,
                  cursor: "pointer",
                }}
              >
                {opt}
              </button>
            );
          })}
          <SuburbInfoIcon title="Suburb median price vs metro benchmark" />
        </div>
      </div>

      {/* Chart */}
      <div style={{ position: "relative", width: "100%", marginTop: "auto" }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          width="100%"
          style={{ display: "block", height: "auto", maxHeight: 230, overflow: "visible" }}
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id="suburbPriceGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accentColor} stopOpacity="0.16" />
              <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
            </linearGradient>
          </defs>

          {[0, 0.33, 0.66, 1].map((t, i) => {
            const y = pad.top + plotH * t;
            const val = maxVal - (maxVal - minVal) * t;
            return (
              <g key={i}>
                <line x1={pad.left} y1={y} x2={width - pad.right} y2={y} stroke="var(--color-border)" strokeWidth="1" />
                <text x={pad.left - 8} y={y + 4} textAnchor="end" fontSize="10" fill="var(--color-text-muted)">
                  {formatCompactAud(val)}
                </text>
              </g>
            );
          })}

          <path d={suburbArea} fill="url(#suburbPriceGrad)" />
          <path d={suburbLine} fill="none" stroke={accentColor} strokeWidth="2.2" />
          <path d={metroLine} fill="none" stroke="var(--color-text)" strokeWidth="1.8" />

          {hoverIdx !== null && (
            <line
              x1={activeX}
              y1={pad.top}
              x2={activeX}
              y2={pad.top + plotH}
              stroke="var(--color-border)"
              strokeDasharray="3 3"
            />
          )}

          {series.map((p, i) => {
            const bandStart = i === 0 ? pad.left : (toX(i - 1) + toX(i)) / 2;
            const bandEnd = i === series.length - 1 ? width - pad.right : (toX(i) + toX(i + 1)) / 2;
            return (
              <g key={p.year}>
                {hoverIdx === i && (
                  <>
                    <circle
                      cx={toX(i)}
                      cy={toY(p.suburb)}
                      r={5}
                      fill={accentColor}
                      stroke="var(--color-bg)"
                      strokeWidth="2"
                    />
                    <circle
                      cx={toX(i)}
                      cy={toY(p.metro)}
                      r={5}
                      fill="var(--color-text)"
                      stroke="var(--color-bg)"
                      strokeWidth="2"
                    />
                  </>
                )}
                <text x={toX(i)} y={height - 6} textAnchor="middle" fontSize="10" fill="var(--color-text-muted)">
                  {p.year}
                </text>
                <rect
                  x={bandStart}
                  y={pad.top}
                  width={Math.max(24, bandEnd - bandStart)}
                  height={plotH}
                  fill="transparent"
                  style={{ cursor: "pointer" }}
                  onMouseEnter={() => setHoverIdx(i)}
                />
              </g>
            );
          })}
        </svg>

        {hoverIdx !== null && activePoint && (
          <div
            style={{
              position: "absolute",
              right: 16,
              bottom: 34,
              background: "var(--color-bg)",
              border: "1px solid var(--color-border)",
              borderRadius: 10,
              padding: "10px 12px",
              boxShadow: "var(--shadow-floating)",
              fontSize: 12,
              minWidth: 175,
              pointerEvents: "none",
            }}
          >
            <div style={{ fontWeight: 600, color: "var(--color-text)", marginBottom: 8 }}>
              {activePoint.year}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 6 }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "var(--color-text-muted)" }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: accentColor, flexShrink: 0 }} />
                Median Price
              </span>
              <strong style={{ color: "var(--color-text)" }}>{formatCompactAud(activePoint.suburb)}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "var(--color-text-muted)" }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: "var(--color-text)", flexShrink: 0 }} />
                {metroLabel}
              </span>
              <strong style={{ color: "var(--color-text)" }}>{formatCompactAud(activePoint.metro)}</strong>
            </div>
          </div>
        )}
      </div>
    </article>
  );
};
