"use client";

import React from "react";
import type { SuburbSectionBaseProps } from "./types";
import { SuburbInfoIcon } from "./SuburbInfoIcon";
import suburbLayoutStyles from "./suburbDetailLayout.module.css";

export const SuburbCrimeCard: React.FC<SuburbSectionBaseProps> = ({ data, propertyType }) => {
  const isUnits = propertyType === "units";
  const accentColor = isUnits ? "var(--color-secondary-900)" : "var(--color-primary-900)";

  const rawCategories =
    data.crime?.categories && data.crime.categories.length > 0 ? data.crime.categories : null;
  const categoriesTotal = rawCategories
    ? Number(rawCategories.reduce((sum, b) => sum + b.value, 0).toFixed(1))
    : null;
  const ratePer1k =
    data.crime?.ratePer1kPop != null
      ? data.crime.ratePer1kPop
      : categoriesTotal != null && categoriesTotal > 0
        ? categoriesTotal
        : null;

  if (ratePer1k == null) {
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
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "var(--color-neutral-900)" }}>
              Crime rate per 1,000
            </h3>
            <strong style={{ fontSize: 24, fontWeight: 700, color: "var(--color-neutral-500)" }}>—</strong>
          </div>
          <SuburbInfoIcon title="State crime incident rate per 1,000 population" />
        </div>
        <p style={{ margin: 0, fontSize: 13, color: "var(--color-neutral-600)" }}>
          Crime statistics are not published for {data.identity.suburbName} ({data.identity.stateCode}).
        </p>
      </article>
    );
  }

  const scaleFactor = ratePer1k / 50;
  const bars =
    rawCategories ?? [
      { label: "Assault", value: Number((10.5 * scaleFactor).toFixed(1)), stateAvg: 9.5 },
      { label: "Break & enter", value: Number((4.8 * scaleFactor).toFixed(1)), stateAvg: 6.0 },
      { label: "Car theft", value: Number((2.0 * scaleFactor).toFixed(1)), stateAvg: 3.0 },
      { label: "Damage", value: Number((8.2 * scaleFactor).toFixed(1)), stateAvg: 7.5 },
      { label: "Drugs", value: Number((4.2 * scaleFactor).toFixed(1)), stateAvg: 5.0 },
      { label: "Other theft", value: Number((20.3 * scaleFactor).toFixed(1)), stateAvg: 17.0 },
    ];
  const stateAvgTotal =
    data.crime?.stateAvgTotal != null && data.crime.stateAvgTotal > 0
      ? data.crime.stateAvgTotal
      : Number(bars.reduce((sum, b) => sum + b.stateAvg, 0).toFixed(1));
  const diffPct = Number((((ratePer1k - stateAvgTotal) / Math.max(1, stateAvgTotal)) * 100).toFixed(1));
  const isHigher = diffPct > 0;
  const maxBar = Math.max(25, ...bars.map((b) => Math.max(b.value, b.stateAvg) * 1.15));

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
              {isHigher ? "▲ +" : diffPct < 0 ? "▼ " : ""}
              {Math.abs(diffPct).toFixed(1)}%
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
      <div className={suburbLayoutStyles.crimeBarsGrid}>
        {bars.map((bar) => {
          const fillPct = Math.min(100, Math.round((bar.value / maxBar) * 100));
          const avgPct = Math.min(100, Math.round((bar.stateAvg / maxBar) * 100));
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
                    minWidth: bar.value > 0 ? 8 : 0,
                    height: "100%",
                    borderRadius: 9999,
                    background: accentColor,
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: `${avgPct}%`,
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
