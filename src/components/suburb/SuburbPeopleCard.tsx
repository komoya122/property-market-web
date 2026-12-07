"use client";

import React from "react";
import { formatWholeAud, type SuburbSectionBaseProps } from "./types";

export const SuburbPeopleCard: React.FC<SuburbSectionBaseProps> = ({ data, propertyType }) => {
  const isUnits = propertyType === "units";
  const primaryColor = isUnits ? "var(--color-secondary-900)" : "var(--color-primary-900)";
  const softColor = isUnits ? "var(--color-secondary-200, #a7dad4)" : "var(--color-primary-200, #fcd1bd)";

  const residents = data.demographics?.usualResidentPop;
  const medianAge = data.demographics?.medianAge;
  const weeklyIncome = data.demographics?.medianTotHhdIncWeekly;

  const segments = [
    { label: "0–14", pct: 17, color: primaryColor },
    { label: "15–64", pct: 68, color: softColor },
    { label: "65+", pct: 15, color: "var(--color-success-900)" },
  ];

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let cumulativePct = 0;

  return (
    <article
      data-node-id="813:28015"
      style={{
        background: "var(--color-bg)",
        border: "1px solid var(--color-neutral-50)",
        borderRadius: 10,
        padding: "28px 22px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-start",
        gap: 24,
        minWidth: 0,
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--color-neutral-900)" }}>
          People
        </h3>

        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 12, color: "var(--color-neutral-600)" }}>
          <span>
            Median age{" "}
            <strong style={{ color: "var(--color-neutral-900)", fontWeight: 700 }}>
              {medianAge != null ? medianAge : "—"}
            </strong>
          </span>
          <span>
            Household income{" "}
            <strong style={{ color: "var(--color-neutral-900)", fontWeight: 700 }}>
              {weeklyIncome != null ? `${formatWholeAud(weeklyIncome)}/wk` : "—"}
            </strong>
          </span>
        </div>
      </div>

      {/* Donut + Legend */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20, flexWrap: "wrap", margin: "auto 0" }}>
        <div style={{ position: "relative", width: 144, height: 144, flexShrink: 0 }}>
          <svg viewBox="0 0 144 144" width="144" height="144" style={{ transform: "rotate(-61deg)", display: "block" }}>
            {segments.map((seg) => {
              const dashLength = (seg.pct / 100) * circumference;
              const dashOffset = -(cumulativePct / 100) * circumference;
              cumulativePct += seg.pct;
              return (
                <circle
                  key={seg.label}
                  cx="72"
                  cy="72"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="22"
                  strokeDasharray={`${dashLength} ${circumference}`}
                  strokeDashoffset={dashOffset}
                />
              );
            })}
          </svg>
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
            }}
          >
            <strong style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.2, color: "var(--color-neutral-900)" }}>
              {residents != null ? residents.toLocaleString("en-AU") : "—"}
            </strong>
            <span style={{ fontSize: 12, color: "var(--color-neutral-500)" }}>residents</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12, flex: "1 1 130px", minWidth: 130 }}>
          {segments.map((seg) => (
            <div key={seg.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 13, color: "var(--color-neutral-600)" }}>
                <span style={{ width: 12, height: 12, borderRadius: 9999, background: seg.color }} />
                {seg.label}
              </span>
              <strong style={{ fontSize: 13, fontWeight: 700, color: "var(--color-neutral-900)" }}>
                {seg.pct}%
              </strong>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
};
