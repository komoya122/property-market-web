"use client";

import React from "react";
import { getDecileDescriptor } from "@/components/map/PanelDrawerDetailSuburb";
import type { SuburbSectionBaseProps } from "./types";

export const SuburbSocioEconomicCard: React.FC<SuburbSectionBaseProps> = ({
  data,
  propertyType,
}) => {
  const isUnits = propertyType === "units";
  const accentColor = isUnits ? "var(--color-secondary-900)" : "var(--color-primary-900)";
  const accentSoftBg = isUnits ? "var(--color-secondary-50)" : "var(--color-primary-50)";

  const seifa = data.seifa;
  const rings = [
    { key: "IRSAD", decile: seifa?.irsadDecile ?? 10 },
    { key: "IRSD", decile: seifa?.irsdDecile ?? seifa?.irsadDecile ?? 9 },
    { key: "IER", decile: seifa?.ierDecile ?? 5 },
    { key: "IEO", decile: seifa?.ieoDecile ?? 9 },
  ];

  const radius = 26;
  const circumference = 2 * Math.PI * radius;

  return (
    <article
      data-node-id="815:28426"
      style={{
        background: "var(--color-bg)",
        border: "1px solid var(--color-neutral-50)",
        borderRadius: 10,
        padding: "24px 18px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-start",
        gap: 20,
        minWidth: 0,
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: "0.6px", color: "var(--color-neutral-600)" }}>
          SOCIO ECONOMIC PROFILE
        </span>
        <span
          style={{
            padding: "4px 10px",
            borderRadius: 8,
            background: accentSoftBg,
            color: accentColor,
            fontSize: 10,
            fontWeight: 600,
          }}
        >
          SEIFA 2021
        </span>
      </div>

      {/* 4 Rings */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 10, alignItems: "start", margin: "auto 0" }}>
        {rings.map((ring) => {
          const decile = Math.min(10, Math.max(1, ring.decile));
          const desc = getDecileDescriptor(decile, isUnits);
          const dashLength = (decile / 10) * circumference;

          return (
            <div key={ring.key} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, textAlign: "center" }}>
              <div style={{ position: "relative", width: 64, height: 64 }}>
                <svg viewBox="0 0 64 64" width="64" height="64" style={{ transform: "rotate(-90deg)" }}>
                  <circle cx="32" cy="32" r={radius} fill="none" stroke="var(--color-neutral-50)" strokeWidth="6" />
                  <circle
                    cx="32"
                    cy="32"
                    r={radius}
                    fill="none"
                    stroke={desc.color}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={`${dashLength} ${circumference}`}
                  />
                </svg>
                <span
                  style={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 14,
                    fontWeight: 600,
                    color: "var(--color-neutral-900)",
                  }}
                >
                  {decile}
                </span>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <strong style={{ fontSize: 12, fontWeight: 600, color: "var(--color-neutral-900)" }}>
                  {ring.key}
                </strong>
                <span style={{ fontSize: 10, lineHeight: "13px", color: desc.color }}>
                  {desc.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
};
