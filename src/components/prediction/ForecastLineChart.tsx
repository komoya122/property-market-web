"use client";

import React, { useMemo, useRef, useState } from "react";
import type { ForecastSeriesResult } from "./predictionCalculators";
import { formatCurrencyCompact } from "./types";

interface ForecastLineChartProps {
  forecastModel: ForecastSeriesResult;
  accentColor: string;
}

export const ForecastLineChart: React.FC<ForecastLineChartProps> = ({
  forecastModel,
  accentColor,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const chartW = 856;
  const chartH = 296;
  const padLeft = 60;
  const padRight = 46;
  const padTop = 26;
  const padBottom = 36;
  const plotW = chartW - padLeft - padRight;
  const plotH = chartH - padTop - padBottom;

  const { minY, maxY, yTicks } = useMemo(() => {
    const vals = forecastModel.allPoints.flatMap((p) => [p.low, p.mid, p.high]);
    const rawMin = Math.min(...vals);
    const rawMax = Math.max(...vals);
    const step = 100_000;
    const min = Math.floor((rawMin - 40_000) / step) * step;
    const max = Math.ceil((rawMax + 50_000) / step) * step;
    const ticks: number[] = [];
    for (let v = max; v >= min; v -= (max - min) / 4) {
      ticks.push(Math.round(v));
    }
    return { minY: min, maxY: max, yTicks: ticks };
  }, [forecastModel.allPoints]);

  const toX = (idx: number) =>
    padLeft + (idx / Math.max(1, forecastModel.allPoints.length - 1)) * plotW;
  const toY = (val: number) =>
    padTop + ((maxY - val) / Math.max(1, maxY - minY)) * plotH;

  const todayIdx = forecastModel.allPoints.findIndex((p) => p.year === 2026);
  const todayX = toX(todayIdx >= 0 ? todayIdx : 6);

  const histPoints = forecastModel.allPoints.slice(0, todayIdx + 1);
  const histPath = histPoints
    .map((pt, i) => {
      const x = toX(i);
      const y = toY(pt.mid);
      if (i === 0) return `M ${x} ${y}`;
      const prevX = toX(i - 1);
      const prevY = toY(histPoints[i - 1]!.mid);
      const cx1 = prevX + (x - prevX) * 0.45;
      const cx2 = prevX + (x - prevX) * 0.55;
      return `C ${cx1} ${prevY}, ${cx2} ${y}, ${x} ${y}`;
    })
    .join(" ");

  const fcPoints = forecastModel.allPoints.slice(todayIdx);
  const fcPath = fcPoints
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${toX(todayIdx + i)} ${toY(pt.mid)}`)
    .join(" ");

  const areaPath = [
    ...fcPoints.map((pt, i) => `${i === 0 ? "M" : "L"} ${toX(todayIdx + i)} ${toY(pt.high)}`),
    ...[...fcPoints]
      .reverse()
      .map((pt, revIdx) => {
        const i = fcPoints.length - 1 - revIdx;
        return `L ${toX(todayIdx + i)} ${toY(pt.low)}`;
      }),
    "Z",
  ].join(" ");

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * chartW;
    let closest = 0;
    let minDiff = Number.POSITIVE_INFINITY;
    forecastModel.allPoints.forEach((_, idx) => {
      const diff = Math.abs(toX(idx) - relX);
      if (diff < minDiff) {
        minDiff = diff;
        closest = idx;
      }
    });
    setHoverIdx(closest);
  };

  const activePoint =
    hoverIdx !== null && forecastModel.allPoints[hoverIdx]
      ? forecastModel.allPoints[hoverIdx]!
      : null;
  const hoverXPercent = hoverIdx !== null ? (toX(hoverIdx) / chartW) * 100 : 0;
  const flipLeft = hoverIdx !== null && hoverIdx >= forecastModel.allPoints.length - 2;

  return (
    <div style={{ position: "relative", width: "100%", minHeight: 280 }}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${chartW} ${chartH}`}
        style={{
          width: "100%",
          height: "auto",
          display: "block",
          cursor: "crosshair",
          overflow: "visible",
        }}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setHoverIdx(null)}
      >
        {yTicks.map((tick) => {
          const y = toY(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={chartW - padRight}
                y2={y}
                stroke="var(--color-border)"
                strokeWidth="1"
              />
              <text
                x={padLeft - 10}
                y={y + 4}
                textAnchor="end"
                fill="var(--color-text-muted)"
                fontSize="11"
                fontFamily="var(--font-sans)"
              >
                {formatCurrencyCompact(tick)}
              </text>
            </g>
          );
        })}

        <line
          x1={todayX}
          y1={padTop}
          x2={todayX}
          y2={chartH - padBottom}
          stroke="var(--color-border)"
          strokeWidth="1.2"
          strokeDasharray="4 4"
        />
        <rect
          x={todayX - 22}
          y={4}
          width={44}
          height={20}
          rx={10}
          fill="var(--color-surface)"
          stroke="var(--color-border)"
          strokeWidth="1"
        />
        <text
          x={todayX}
          y={17.5}
          textAnchor="middle"
          fill="var(--color-text)"
          fontSize="10"
          fontWeight="600"
          fontFamily="var(--font-sans)"
        >
          Today
        </text>

        <path d={areaPath} fill={accentColor} fillOpacity="0.14" />

        <path
          d={histPath}
          fill="none"
          stroke="var(--color-neutral-500)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        <path
          d={fcPath}
          fill="none"
          stroke={accentColor}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {fcPoints.map((pt, i) => (
          <circle
            key={pt.year}
            cx={toX(todayIdx + i)}
            cy={toY(pt.mid)}
            r={i === 0 ? 4 : 3.5}
            fill={i === 0 ? "var(--color-bg)" : accentColor}
            stroke={i === 0 ? "var(--color-neutral-500)" : "var(--color-bg)"}
            strokeWidth="2"
          />
        ))}

        <text
          x={toX(forecastModel.allPoints.length - 1) - 6}
          y={toY(forecastModel.lastForecast.mid) - 10}
          textAnchor="end"
          fill={accentColor}
          fontSize="11"
          fontWeight="700"
          fontFamily="var(--font-sans)"
        >
          Forecast
        </text>
        <text
          x={toX(Math.max(todayIdx + 1, forecastModel.allPoints.length - 2))}
          y={toY(forecastModel.lastForecast.low) + 14}
          textAnchor="middle"
          fill={accentColor}
          fontSize="11"
          fontWeight="600"
          fontFamily="var(--font-sans)"
        >
          80% range
        </text>

        {activePoint && hoverIdx !== null && (
          <>
            <line
              x1={toX(hoverIdx)}
              y1={padTop}
              x2={toX(hoverIdx)}
              y2={chartH - padBottom}
              stroke="var(--color-neutral-400)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <circle
              cx={toX(hoverIdx)}
              cy={toY(activePoint.mid)}
              r="5"
              fill={activePoint.isForecast ? accentColor : "var(--color-neutral-500)"}
              stroke="var(--color-bg)"
              strokeWidth="2"
            />
          </>
        )}

        {forecastModel.allPoints.map((pt, idx) => (
          <text
            key={pt.year}
            x={toX(idx)}
            y={chartH - 10}
            textAnchor="middle"
            fill={pt.year === 2026 ? "var(--color-text)" : "var(--color-text-muted)"}
            fontSize="11"
            fontWeight={pt.year === 2026 ? "700" : "400"}
            fontFamily="var(--font-sans)"
          >
            {pt.year}
          </text>
        ))}
      </svg>

      {activePoint && (
        <div
          style={{
            position: "absolute",
            left: `${hoverXPercent}%`,
            top: "22%",
            transform: flipLeft ? "translateX(calc(-100% - 10px))" : "translateX(10px)",
            background: "var(--color-neutral-900)",
            color: "var(--color-neutral-50)",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius-card)",
            padding: "8px 10px",
            boxShadow: "var(--shadow-floating)",
            pointerEvents: "none",
            zIndex: "var(--z-popover)",
            minWidth: 112,
            display: "flex",
            flexDirection: "column",
            gap: 2,
            fontSize: "var(--font-size-10)",
          }}
        >
          <div
            style={{
              borderBottom: "1px solid var(--color-border)",
              paddingBottom: 3,
              marginBottom: 2,
              fontWeight: 700,
            }}
          >
            {activePoint.year}
          </div>
          <div style={{ color: accentColor, fontWeight: 600 }}>
            {activePoint.isForecast ? "Forecast" : "Median"}{" "}
            {formatCurrencyCompact(activePoint.mid)}
          </div>
          {activePoint.isForecast && (
            <>
              <div>Low {formatCurrencyCompact(activePoint.low)}</div>
              <div>High {formatCurrencyCompact(activePoint.high)}</div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
