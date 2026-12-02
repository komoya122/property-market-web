"use client";

import React from "react";
import type { SuburbSectionBaseProps } from "./types";
import { SuburbInfoIcon } from "./SuburbInfoIcon";

export const SuburbCrimeCard: React.FC<SuburbSectionBaseProps> = ({ data, propertyType }) => {
  const isUnits = propertyType === "units";
  const accentColor = isUnits ? "var(--color-secondary-900)" : "var(--color-primary-900)";

  const ratePer1k = data.crime?.ratePer1kPop ?? 50;
  const stateAvgTotal = 44;
  const diffPct = Number((((ratePer1k - stateAvgTotal) / stateAvgTotal) * 100).toFixed(1));
  const isHigher = diffPct > 0;

  const scaleFactor = ratePer1k / 50;
  const bars = [
    { label: "Assault", value: Number((10.5 * scaleFactor).toFixed(1)), avgPct: 38 },
    { label: "Break & enter", value: Number((4.8 * scaleFactor).toFixed(1)), avgPct: 24 },
    { label: "Car theft", value: Number((2.0 * scaleFactor).toFixed(1)), avgPct: 12 },
    { label: "Damage", value: Number((8.2 * scaleFactor).toFixed(1)), avgPct: 30 },
    { label: "Drugs", value: Number((4.2 * scaleFactor).toFixed(1)), avgPct: 18 },
    { label: "Other theft", value: Number((20.3 * scaleFactor).toFixed(1)), avgPct: 68 },
  ];
  const maxBar = Math.max(25, ...bars.map((b) => b.value * 1.15));

  return (
    <article
      data-node-id="815:28548"
      style={{
        background: "var(--color-bg)",
        border: "1px solid var(--color-neutral-50)",
        borderRadius: 10,
        padding: 25,
        boxShadow: "0px 1px 1.5px rgba(33, 33, 33, 0.04)",
        display: "flex",
        flexDirection: "column",
        gap: 16,
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 14, flexWrap: "wrap" }}>
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "var(--color-neutral-900)" }}>
            Crime rate per 1,000
          </h3>
          <strong style={{ fontSize: 24, fontWeight: 700, color: "var(--color-neutral-900)" }}>
            {Math.round(ratePer1k)}
          </strong>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12, fontWeight: 600 }}>
            <span style={{ color: "var(--color-neutral-600)" }}>vs {data.identity.stateCode}</span>
            <span style={{ color: isHigher ? "var(--color-danger-900)" : "var(--color-success-900)" }}>
              {isHigher ? "▲ +" : "▼ "}
              {diffPct}%
            </span>
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 600, color: "var(--color-neutral-600)" }}>
            <span style={{ width: 2, height: 14, background: "var(--color-neutral-900)" }} />
            {data.identity.stateCode} average
          </span>
          <SuburbInfoIcon title="State crime incident rate per 1,000 population" />
        </div>
      </div>

      {/* 6 Horizontal Bars */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          columnGap: 24,
          rowGap: 12,
        }}
      >
        {bars.map((bar) => {
          const fillPct = Math.min(100, Math.round((bar.value / maxBar) * 100));
          return (
            <div key={bar.label} style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ width: 100, fontSize: 14, fontWeight: 500, color: "var(--color-neutral-600)", flexShrink: 0 }}>
                {bar.label}
              </span>
              <div
                style={{
                  position: "relative",
                  flex: 1,
                  height: 12,
                  borderRadius: 9999,
                  background: "var(--color-neutral-50)",
                }}
              >
                <div
                  style={{
                    width: `${fillPct}%`,
                    height: "100%",
                    borderRadius: 9999,
                    background: accentColor,
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: `${bar.avgPct}%`,
                    top: -3,
                    bottom: -3,
                    width: 2,
                    background: "var(--color-neutral-900)",
                  }}
                />
              </div>
              <strong style={{ width: 40, textAlign: "right", fontSize: 12, fontWeight: 600, color: "var(--color-neutral-900)" }}>
                {bar.value.toFixed(1)}
              </strong>
            </div>
          );
        })}
      </div>
    </article>
  );
};
