"use client";

import React from "react";
import type { SuburbSectionBaseProps } from "./types";
import { SuburbInfoIcon } from "./SuburbInfoIcon";

export const SuburbSchoolsCard: React.FC<SuburbSectionBaseProps> = ({ data }) => {
  const schools = (data.schools.items ?? []).slice(0, 4);

  return (
    <article
      data-node-id="813:28226"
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
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--color-text)" }}>
          Schools nearby
        </h3>
        <SuburbInfoIcon title="ACARA ICSEA school profile" />
      </div>

      {schools.length > 0 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {schools.map((school, idx) => (
            <div
              key={school.schoolId ?? `${school.schoolName}-${idx}`}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                <span
                  style={{
                    fontSize: 14,
                    color: "var(--color-text)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {school.schoolName}
                </span>
                <span style={{ fontSize: 12, color: "var(--color-text-muted)", letterSpacing: "0.2px" }}>
                  {[
                    school.schoolSector || school.schoolType,
                    school.distanceKm != null ? `${school.distanceKm.toFixed(1)} km` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ") || "Local school"}
                </span>
              </div>

              <strong style={{ fontSize: 14, fontWeight: 600, color: "var(--color-text)", flexShrink: 0 }}>
                {school.icseaScore ?? "—"}
              </strong>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 6, color: "var(--color-text-muted)", fontSize: 13 }}>
          <span>
            {data.schools.nearestEliteSchool
              ? `Nearest featured school: ${data.schools.nearestEliteSchool}`
              : "No local schools recorded in ACARA dataset for this suburb."}
          </span>
          {data.schools.averageIcseaScore != null && (
            <strong style={{ color: "var(--color-text)" }}>
              Avg ICSEA: {data.schools.averageIcseaScore}
            </strong>
          )}
        </div>
      )}
    </article>
  );
};
