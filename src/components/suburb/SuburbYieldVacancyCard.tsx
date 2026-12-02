"use client";

import React, { useMemo, useState } from "react";
import type { SuburbSectionBaseProps } from "./types";
import { SuburbInfoIcon } from "./SuburbInfoIcon";

export const SuburbYieldVacancyCard: React.FC<SuburbSectionBaseProps> = ({ data }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const grossYield = data.marketProfile.grossYield ?? 4.7;
  const vacancy = data.marketProfile.vacancyRate ?? 2.1;

  const series = useMemo(() => {
    const labels = ["'16", "'18", "'20", "'22", "'24", "'26"];
    return labels.map((label, i) => ({
      label,
      yieldVal: Number((grossYield + (i === 1 ? 0.2 : i === 2 ? -0.1 : i === 3 ? 0.2 : 0)).toFixed(1)),
      vacancyVal: Number((vacancy + (i === 2 ? 1.9 : i === 1 ? 1.4 : i === 0 ? 1.6 : 0)).toFixed(1)),
    }));
  }, [grossYield, vacancy]);

  const width = 420;
  const height = 220;
  const pad = { top: 14, right: 14, bottom: 26, left: 42 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const allVals = series.flatMap((p) => [p.yieldVal, p.vacancyVal]);
  const minVal = Math.max(0, Math.min(...allVals) - 0.5);
  const maxVal = Math.max(...allVals) + 0.5;

  const toX = (i: number) => pad.left + (i / (series.length - 1)) * plotW;
  const toY = (v: number) =>
    pad.top + plotH - ((v - minVal) / Math.max(0.5, maxVal - minVal)) * plotH;

  const yieldLine = series
    .map((p, i) => `${i === 0 ? "M" : "L"} ${toX(i).toFixed(1)} ${toY(p.yieldVal).toFixed(1)}`)
    .join(" ");
  const vacancyLine = series
    .map((p, i) => `${i === 0 ? "M" : "L"} ${toX(i).toFixed(1)} ${toY(p.vacancyVal).toFixed(1)}`)
    .join(" ");

  const activeIdx = hoverIdx ?? 2;
  const activePoint = series[activeIdx];

  return (
    <article
      data-node-id="813:27515"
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
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--color-neutral-600)" }}>
              <span style={{ width: 8, height: 8, borderRadius: 9999, background: "var(--color-success-900)" }} />
              Gross yield
            </span>
            <strong style={{ fontSize: 20, fontWeight: 700, color: "var(--color-neutral-900)" }}>
              {grossYield.toFixed(1)}%
            </strong>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--color-neutral-600)" }}>
              <span style={{ width: 8, height: 8, borderRadius: 9999, background: "var(--color-primary-300, #f99d73)" }} />
              Vacancy
            </span>
            <strong style={{ fontSize: 20, fontWeight: 700, color: "var(--color-neutral-900)" }}>
              {vacancy.toFixed(1)}%
            </strong>
          </div>
        </div>
        <SuburbInfoIcon title="Gross rental yield and vacancy rate" />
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
                  {val.toFixed(1)}%
                </text>
              </g>
            );
          })}

          <path d={yieldLine} fill="none" stroke="var(--color-success-900)" strokeWidth="2" />
          <path d={vacancyLine} fill="none" stroke="var(--color-primary-300, #f99d73)" strokeWidth="2" />

          {series.map((p, i) => (
            <g key={p.label}>
              <circle
                cx={toX(i)}
                cy={toY(p.yieldVal)}
                r={i === activeIdx ? 4.5 : 2.5}
                fill="var(--color-success-900)"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <circle
                cx={toX(i)}
                cy={toY(p.vacancyVal)}
                r={i === activeIdx ? 4.5 : 2.5}
                fill="var(--color-primary-300, #f99d73)"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
              <text x={toX(i)} y={height - 6} textAnchor="middle" fontSize="10" fill="var(--color-neutral-400)">
                {p.label}
              </text>
              <rect
                x={toX(i) - 22}
                y={pad.top}
                width={44}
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
              right: 12,
              bottom: 34,
              background: "var(--color-bg)",
              border: "1px solid var(--color-neutral-50)",
              borderRadius: 10,
              padding: "10px 12px",
              boxShadow: "0px 4px 10px rgba(0,0,0,0.08)",
              fontSize: 12,
              minWidth: 150,
              pointerEvents: "none",
            }}
          >
            <div style={{ fontWeight: 600, color: "var(--color-neutral-900)", marginBottom: 6 }}>
              {activePoint.label}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, marginBottom: 4 }}>
              <span style={{ color: "var(--color-neutral-600)" }}>Gross yield</span>
              <strong style={{ color: "var(--color-neutral-900)" }}>{activePoint.yieldVal.toFixed(1)}%</strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <span style={{ color: "var(--color-neutral-600)" }}>Vacancy</span>
              <strong style={{ color: "var(--color-neutral-900)" }}>{activePoint.vacancyVal.toFixed(1)}%</strong>
            </div>
          </div>
        )}
      </div>
    </article>
  );
};
