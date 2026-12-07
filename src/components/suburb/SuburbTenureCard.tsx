"use client";

import React from "react";
import type { SuburbSectionBaseProps } from "./types";
import { SuburbInfoIcon } from "./SuburbInfoIcon";

export const SuburbTenureCard: React.FC<SuburbSectionBaseProps> = ({ data, propertyType }) => {
  const isUnits = propertyType === "units";
  const primaryColor = isUnits ? "var(--color-secondary-900)" : "var(--color-primary-900)";
  const softColor = isUnits ? "var(--color-secondary-200, #a7dad4)" : "var(--color-primary-200, #fcd1bd)";

  const tenure = data.demographics?.tenure;
  const owned = Math.round(tenure?.pctOwnedOutright ?? 28);
  const mortgage = Math.round(tenure?.pctMortgaged ?? 41);
  const rented = Math.round(tenure?.pctRented ?? 27);
  const other = Math.max(0, 100 - owned - mortgage - rented);

  const items = [
    { label: "Owned", pct: owned, color: primaryColor },
    { label: "Mortgage", pct: mortgage, color: softColor },
    { label: "Rented", pct: rented, color: "var(--color-success-900)" },
    { label: "Other", pct: other, color: "var(--color-neutral-200, #bcbcbc)" },
  ];

  return (
    <article
      data-node-id="813:28132"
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
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--color-neutral-900)" }}>
          Tenure
        </h3>
        <SuburbInfoIcon title="Census dwelling tenure distribution" />
      </div>

      {/* Stacked Bar */}
      <div style={{ display: "flex", gap: 2, height: 10, width: "100%", borderRadius: 5, overflow: "hidden" }}>
        {items.map((item) => (
          <div
            key={item.label}
            style={{
              width: `${Math.max(item.pct, 0)}%`,
              height: "100%",
              background: item.color,
            }}
          />
        ))}
      </div>

      {/* Legend */}
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 14, flex: 1 }}>
        {items.map((item) => (
          <div key={item.label} style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ width: 8, height: 8, borderRadius: 9999, background: item.color, flexShrink: 0 }} />
            <span style={{ flex: 1, fontSize: 14, color: "var(--color-neutral-600)" }}>{item.label}</span>
            <strong style={{ fontSize: 14, fontWeight: 600, color: "var(--color-neutral-900)" }}>
              {item.pct}%
            </strong>
          </div>
        ))}
      </div>
    </article>
  );
};
