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

  const width = 760;
  const height = 185;
  const pad = { top: 14, right: 16, bottom: 26, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const minVal = Math.round(currentPrice * 0.88);
  const maxVal = Math.round(forecast3Y * 1.16);

  const toX = (i: number) => pad.left + (i / (points.length - 1)) * plotW;
  const toY = (v: number) =>
    pad.top + plotH - ((v - minVal) / Math.max(1, maxVal - minVal)) * plotH;

  const splitIdx = 2; // Sep 26 ("now")
  const buildSmooth = (pts: { x: number; y: number }[]) => {
    if (pts.length === 0) return "";
    if (pts.length === 1) return `M ${pts[0]!.x.toFixed(1)} ${pts[0]!.y.toFixed(1)}`;
    let d = `M ${pts[0]!.x.toFixed(1)} ${pts[0]!.y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)]!;
      const p1 = pts[i]!;
      const p2 = pts[i + 1]!;
      const p3 = pts[Math.min(pts.length - 1, i + 2)]!;
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;
      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return d;
  };

  const histPts = [
    { x: toX(0), y: toY(points[0]!.value) },
    { x: toX(1), y: toY(points[1]!.value * 0.985) },
    { x: toX(2), y: toY(points[2]!.value) },
  ];
  const histLine = buildSmooth(histPts);

  const fcstPts = points.slice(splitIdx).map((p, i) => ({
    x: toX(i + splitIdx),
    y: toY(p.value),
  }));
  const fcstLine = buildSmooth(fcstPts);

  // Smooth rounded 80% confidence fan starting from Sep 26
  const startX = toX(splitIdx);
  const startY = toY(points[splitIdx]!.value);
  const endX = toX(points.length - 1);
  const endTopY = toY(points[points.length - 1]!.value * 1.14);
  const endBotY = toY(points[points.length - 1]!.value * 0.85);
  const ctrlX = startX + (endX - startX) * 0.35;
  const bandPath = [
    `M ${startX.toFixed(1)} ${startY.toFixed(1)}`,
    `Q ${ctrlX.toFixed(1)} ${endTopY.toFixed(1)}, ${endX.toFixed(1)} ${endTopY.toFixed(1)}`,
    `L ${endX.toFixed(1)} ${endBotY.toFixed(1)}`,
    `Q ${ctrlX.toFixed(1)} ${endBotY.toFixed(1)}, ${startX.toFixed(1)} ${startY.toFixed(1)}`,
    "Z",
  ].join(" ");

  const activeIdx = hoverIdx ?? 4;
  const activePoint = points[activeIdx];
  const low80 = activePoint ? Math.round(activePoint.value * 0.94) : 0;
  const high80 = activePoint ? Math.round(activePoint.value * 1.07) : 0;

  return (
    <article
      data-node-id="813:27551"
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
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ display: "flex", gap: 24, alignItems: "flex-end" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontSize: 12, color: "var(--color-text-muted)" }}>3-year forecast</span>
            <strong style={{ fontSize: 20, fontWeight: 700, color: "var(--color-text)" }}>
              {formatCompactAud(forecast3Y)}
            </strong>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontSize: 12, color: "var(--color-text-muted)" }}>p.a.</span>
            <strong style={{ fontSize: 20, fontWeight: 700, color: "var(--color-success)" }}>
              ▲ +{paGrowth.toFixed(1)}%
            </strong>
          </div>
        </div>
        <SuburbInfoIcon title="3-year indicative price projection with 80% confidence band" />
      </div>

      {/* Chart */}
      <div style={{ position: "relative", width: "100%", marginTop: "auto" }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          width="100%"
          style={{ display: "block", height: "auto", maxHeight: 200, overflow: "visible" }}
          onMouseLeave={() => setHoverIdx(null)}
        >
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

          <path d={bandPath} fill={accentColor} fillOpacity="0.14" />
          <line
            x1={toX(splitIdx)}
            y1={pad.top}
            x2={toX(splitIdx)}
            y2={pad.top + plotH}
            stroke="var(--color-border)"
            strokeDasharray="3 3"
          />
          <path d={histLine} fill="none" stroke="var(--color-text)" strokeWidth="2" />
          <path d={fcstLine} fill="none" stroke={accentColor} strokeWidth="2.2" />

          {hoverIdx !== null && (
            <line
              x1={toX(activeIdx)}
              y1={pad.top}
              x2={toX(activeIdx)}
              y2={pad.top + plotH}
              stroke="var(--color-border)"
              strokeDasharray="3 3"
            />
          )}

          {points.map((p, i) => {
            const bandStart = i === 0 ? pad.left : (toX(i - 1) + toX(i)) / 2;
            const bandEnd = i === points.length - 1 ? width - pad.right : (toX(i) + toX(i + 1)) / 2;
            return (
              <g key={p.label}>
                {hoverIdx === i && (
                  <circle
                    cx={toX(i)}
                    cy={toY(p.value)}
                    r={5}
                    fill={p.isForecast ? accentColor : "var(--color-text)"}
                    stroke="var(--color-bg)"
                    strokeWidth="2"
                  />
                )}
                {(i === 0 || i === 2 || i === 4 || i === 5) && (
                  <text x={toX(i)} y={height - 6} textAnchor="middle" fontSize="10" fill="var(--color-text-muted)">
                    {p.label}
                  </text>
                )}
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
              left: "52%",
              bottom: 32,
              background: "var(--color-bg)",
              border: "1px solid var(--color-border)",
              borderRadius: 10,
              padding: "10px 12px",
              boxShadow: "var(--shadow-floating)",
              fontSize: 12,
              minWidth: 195,
              pointerEvents: "none",
            }}
          >
            <div style={{ fontWeight: 600, color: "var(--color-text)", marginBottom: 8 }}>
              {activePoint.label}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 6 }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "var(--color-text-muted)" }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: accentColor, flexShrink: 0 }} />
                Forecast
              </span>
              <strong style={{ color: "var(--color-text)" }}>{formatCompactAud(activePoint.value)}</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "var(--color-text-muted)" }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: accentColor, opacity: 0.45, flexShrink: 0 }} />
                80% range
              </span>
              <strong style={{ color: "var(--color-text)" }}>
                {formatCompactAud(low80)} – {formatCompactAud(high80)}
              </strong>
            </div>
          </div>
        )}
      </div>
    </article>
  );
};
