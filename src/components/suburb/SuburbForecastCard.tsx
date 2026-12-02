"use client";

import React, { useMemo, useState } from "react";
import { formatCompactAud, type SuburbSectionBaseProps } from "./types";
import { SuburbInfoIcon } from "./SuburbInfoIcon";

export const SuburbForecastCard: React.FC<SuburbSectionBaseProps> = ({
  data,
  propertyType,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const isUnits = propertyType === "units";
  const accentColor = isUnits ? "var(--color-secondary-900)" : "var(--color-primary-900)";

  const currentPrice = data.marketProfile.medianPrice ?? 862_000;
  const paGrowth = Math.max(0.5, Math.min(6.5, data.marketProfile.priceChange12mPct ?? 1.3));
  const forecast3Y = Math.round(currentPrice * Math.pow(1 + paGrowth / 100, 3));

  const points = useMemo(
    () => [
      { label: "Sep 24", value: Math.round(currentPrice * 0.96), isForecast: false },
      { label: "Sep 25", value: Math.round(currentPrice * 0.98), isForecast: false },
      { label: "Sep 26", value: currentPrice, isForecast: false },
      { label: "Sep 27", value: Math.round(currentPrice * (1 + paGrowth / 100)), isForecast: true },
      { label: "Sep 28", value: Math.round(currentPrice * Math.pow(1 + paGrowth / 100, 2)), isForecast: true },
      { label: "Sep 29", value: forecast3Y, isForecast: true },
    ],
    [currentPrice, paGrowth, forecast3Y],
  );

  const width = 620;
  const height = 180;
  const pad = { top: 14, right: 16, bottom: 26, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const minVal = Math.round(currentPrice * 0.88);
  const maxVal = Math.round(forecast3Y * 1.15);

  const toX = (i: number) => pad.left + (i / (points.length - 1)) * plotW;
  const toY = (v: number) =>
    pad.top + plotH - ((v - minVal) / Math.max(1, maxVal - minVal)) * plotH;

  const splitIdx = 2; // Sep 26 ("now")
  const histLine = points
    .slice(0, splitIdx + 1)
    .map((p, i) => `${i === 0 ? "M" : "L"} ${toX(i).toFixed(1)} ${toY(p.value).toFixed(1)}`)
    .join(" ");
  const fcstLine = points
    .slice(splitIdx)
    .map((p, i) => `${i === 0 ? "M" : "L"} ${toX(i + splitIdx).toFixed(1)} ${toY(p.value).toFixed(1)}`)
    .join(" ");

  // 80% confidence band around forecast
  const upperBand = points.slice(splitIdx).map((p, i) => {
    const spread = i * 0.045;
    return `${toX(i + splitIdx).toFixed(1)} ${toY(p.value * (1 + spread)).toFixed(1)}`;
  });
  const lowerBand = points
    .slice(splitIdx)
    .reverse()
    .map((p, idx) => {
      const i = points.length - 1 - splitIdx - idx;
      const spread = i * 0.045;
      return `${toX(i + splitIdx).toFixed(1)} ${toY(p.value * (1 - spread)).toFixed(1)}`;
    });
  const bandPath = `M ${upperBand.join(" L ")} L ${lowerBand.join(" L ")} Z`;

  const activeIdx = hoverIdx ?? 4;
  const activePoint = points[activeIdx];
  const low80 = activePoint ? Math.round(activePoint.value * 0.94) : 0;
  const high80 = activePoint ? Math.round(activePoint.value * 1.07) : 0;

  return (
    <article
      data-node-id="813:27551"
      style={{
        background: "var(--color-bg)",
        border: "1px solid var(--color-neutral-50)",
        borderRadius: 10,
        padding: 20,
        display: "flex",
        flexDirection: "column",
        gap: 16,
        minWidth: 0,
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ display: "flex", gap: 24, alignItems: "flex-end" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontSize: 12, color: "var(--color-neutral-600)" }}>3-year forecast</span>
            <strong style={{ fontSize: 20, fontWeight: 700, color: "var(--color-neutral-900)" }}>
              {formatCompactAud(forecast3Y)}
            </strong>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontSize: 12, color: "var(--color-neutral-600)" }}>p.a.</span>
            <strong style={{ fontSize: 20, fontWeight: 700, color: "var(--color-success-900)" }}>
              ▲ +{paGrowth.toFixed(1)}%
            </strong>
          </div>
        </div>
        <SuburbInfoIcon title="3-year indicative price projection with 80% confidence band" />
      </div>

      {/* Chart */}
      <div style={{ position: "relative", width: "100%" }}>
        <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} style={{ display: "block", overflow: "visible" }}>
          {[0, 0.33, 0.66, 1].map((t, i) => {
            const y = pad.top + plotH * t;
            const val = maxVal - (maxVal - minVal) * t;
            return (
              <g key={i}>
                <line x1={pad.left} y1={y} x2={width - pad.right} y2={y} stroke="var(--color-neutral-50)" strokeDasharray="3 3" />
                <text x={pad.left - 8} y={y + 4} textAnchor="end" fontSize="10" fill="var(--color-neutral-400)">
                  {formatCompactAud(val)}
                </text>
              </g>
            );
          })}

          <path d={bandPath} fill={accentColor} fillOpacity="0.14" />
          <line
            x1={toX(splitIdx)}
            y1={pad.top}
            x2={toX(splitIdx)}
            y2={pad.top + plotH}
            stroke="var(--color-neutral-300, #bdbdbd)"
            strokeDasharray="3 3"
          />
          <path d={histLine} fill="none" stroke="var(--color-neutral-700, #4d4d4d)" strokeWidth="2" />
          <path d={fcstLine} fill="none" stroke={accentColor} strokeWidth="2.2" />

          {points.map((p, i) => (
            <g key={p.label}>
              <circle
                cx={toX(i)}
                cy={toY(p.value)}
                r={i === activeIdx ? 4.5 : 2.5}
                fill={p.isForecast ? accentColor : "var(--color-neutral-700, #4d4d4d)"}
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <text x={toX(i)} y={height - 6} textAnchor="middle" fontSize="10" fill="var(--color-neutral-400)">
                {p.label}
              </text>
              <rect
                x={toX(i) - 24}
                y={pad.top}
                width={48}
                height={plotH}
                fill="transparent"
                style={{ cursor: "pointer" }}
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
              />
            </g>
          ))}
        </svg>

        {activePoint && (
          <div
            style={{
              position: "absolute",
              left: "52%",
              bottom: 32,
              background: "var(--color-bg)",
              border: "1px solid var(--color-neutral-50)",
              borderRadius: 10,
              padding: "10px 12px",
              boxShadow: "0px 4px 10px rgba(0,0,0,0.08)",
              fontSize: 12,
              minWidth: 195,
              pointerEvents: "none",
            }}
          >
            <div style={{ fontWeight: 600, color: "var(--color-neutral-900)", marginBottom: 6 }}>
              {activePoint.label}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, marginBottom: 4 }}>
              <span style={{ color: "var(--color-neutral-600)" }}>Forecast</span>
              <strong style={{ color: "var(--color-neutral-900)" }}>{formatCompactAud(activePoint.value)}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <span style={{ color: "var(--color-neutral-600)" }}>80% range</span>
              <strong style={{ color: "var(--color-neutral-900)" }}>
                {formatCompactAud(low80)} – {formatCompactAud(high80)}
              </strong>
            </div>
          </div>
        )}
      </div>
    </article>
  );
};
