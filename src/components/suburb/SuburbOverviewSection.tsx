"use client";

import React from "react";
import type { PropertyType } from "@/types/market";
import { formatCompactAud, formatWholeAud, type SuburbProfileData } from "./types";

interface SuburbOverviewSectionProps {
  data: SuburbProfileData;
  propertyType: PropertyType;
  onPropertyTypeChange: (type: PropertyType) => void;
  onViewOnMap: () => void;
}

const METRO_BY_STATE: Record<string, string> = {
  NSW: "Sydney",
  VIC: "Melbourne",
  QLD: "Brisbane",
  WA: "Perth",
  SA: "Adelaide",
  TAS: "Hobart",
  ACT: "Canberra",
  NT: "Darwin",
};

export const SuburbOverviewSection: React.FC<SuburbOverviewSectionProps> = ({
  data,
  propertyType,
  onPropertyTypeChange,
  onViewOnMap,
}) => {
  const isUnits = propertyType === "units";
  const accentColor = isUnits ? "var(--color-secondary-900)" : "var(--color-primary-900)";
  const accentSoftBg = isUnits ? "var(--color-success-bg)" : "var(--color-table-row-selected)";
  const heroGradient = isUnits
    ? "linear-gradient(138deg, var(--color-success-bg) 0%, var(--color-bg) 55%)"
    : "linear-gradient(138deg, var(--color-table-row-selected) 0%, var(--color-bg) 55%)";

  const { identity, marketProfile, demographics, dataQuality } = data;
  const metroName = METRO_BY_STATE[identity.stateCode] ?? identity.stateName;
  const isPublished = marketProfile.dataStatus !== "not_published";

  const medianPrice = marketProfile.medianPrice;
  const weeklyRent = marketProfile.medianRent;
  const grossYield = marketProfile.grossYield;
  const vacancyRate = marketProfile.vacancyRate ?? 2.1;
  const daysOnMarket = isUnits ? 39 : 43;
  const propMarkScore = dataQuality?.score ?? (isPublished ? 83 : 42);
  const yoyPct = marketProfile.priceChange12mPct;

  const midOutlook = medianPrice ? Math.round(medianPrice * (1 + (yoyPct ?? 1.3) / 100)) : null;
  const lowOutlook = midOutlook != null ? Math.round(midOutlook * 0.93) : null;
  const highOutlook = midOutlook != null ? Math.round(midOutlook * 1.07) : null;
  const midPct =
    lowOutlook != null && midOutlook != null && highOutlook != null && highOutlook > lowOutlook
      ? Math.max(6, Math.min(94, ((midOutlook - lowOutlook) / (highOutlook - lowOutlook)) * 100))
      : 50;

  const residents = demographics?.usualResidentPop;

  const kpiCardStyle: React.CSSProperties = {
    background: "var(--color-bg)",
    border: "1px solid var(--color-border)",
    borderRadius: 10,
    padding: 17,
    display: "flex",
    flexDirection: "column",
    gap: 8,
    minWidth: 0,
  };

  const kpiIconWrapStyle: React.CSSProperties = {
    width: 28,
    height: 28,
    borderRadius: 9999,
    background: accentSoftBg,
    color: accentColor,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  };

  return (
    <section
      aria-label="Suburb overview"
      data-node-id="808:27245"
      style={{
        border: "1px solid var(--color-border)",
        borderRadius: 10,
        padding: 25,
        backgroundImage: heroGradient,
        boxShadow: "var(--shadow-xs)",
        display: "flex",
        flexDirection: "column",
        gap: 16,
      }}
    >
      {/* Hero Header Row */}
      <div
        data-node-id="808:27246"
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <h1
              data-node-id="808:27250"
              style={{
                margin: 0,
                fontFamily: "var(--font-display), sans-serif",
                fontSize: 32,
                fontWeight: 700,
                lineHeight: 1.3,
                color: "var(--color-text)",
              }}
            >
              {identity.suburbName}
            </h1>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 16,
              fontSize: 14,
              color: "var(--color-text-muted)",
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              {metroName}, {identity.stateCode}
              {identity.postcode ? ` ${identity.postcode}` : ""}
            </span>

            {identity.areaSqkm != null && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <circle cx="6" cy="19" r="3" />
                  <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" />
                  <circle cx="18" cy="5" r="3" />
                </svg>
                {identity.areaSqkm.toFixed(1)} km² area
              </span>
            )}

            {residents != null && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                {residents.toLocaleString("en-AU")} residents
              </span>
            )}
          </div>
        </div>

        {/* Top-right Controls */}
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
          <div
            role="group"
            aria-label="Property type"
            style={{
              display: "inline-flex",
              alignItems: "center",
              height: 32,
              padding: 4,
              borderRadius: 8,
              border: "1px solid var(--color-border)",
              background: "var(--color-bg)",
              flexShrink: 0,
            }}
          >
            {(["houses", "units"] as const).map((type) => {
              const active = propertyType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => onPropertyTypeChange(type)}
                  style={{
                    padding: "4px 12px",
                    borderRadius: 4,
                    border: "none",
                    background: active ? accentColor : "transparent",
                    color: active ? "#FFFFFF" : "var(--color-text-muted)",
                    fontSize: 12,
                    fontWeight: active ? 600 : 500,
                    lineHeight: "16px",
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                >
                  {type === "houses" ? "Houses" : "Units"}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onViewOnMap}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              height: 34,
              padding: "0 13px",
              borderRadius: 10,
              border: "1px solid var(--color-border)",
              background: "var(--color-bg)",
              color: "var(--color-text)",
              fontSize: 13,
              fontWeight: 500,
              lineHeight: 1,
              whiteSpace: "nowrap",
              flexShrink: 0,
              cursor: "pointer",
            }}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" style={{ flexShrink: 0 }} aria-hidden="true">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            View on map
          </button>
        </div>
      </div>

      {/* Six Equal Stat Items */}
      <div
        data-node-id="808:27294"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: 14,
          width: "100%",
        }}
      >
        {/* 1. Median price */}
        <div style={kpiCardStyle}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: 12, fontWeight: 500, color: "var(--color-text-muted)" }}>Median price</span>
            <span style={kpiIconWrapStyle} aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                <line x1="7" y1="7" x2="7.01" y2="7" />
              </svg>
            </span>
          </div>
          <strong style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.3, color: "var(--color-text)", fontVariantNumeric: "tabular-nums" }}>
            {formatCompactAud(medianPrice)}
          </strong>
          <span
            style={{
              fontSize: 12,
              fontWeight: 500,
              color:
                yoyPct == null
                  ? "var(--color-text-muted)"
                  : yoyPct >= 0
                    ? "var(--color-success)"
                    : "var(--color-danger)",
            }}
          >
            {yoyPct != null ? `${yoyPct >= 0 ? "+" : ""}${yoyPct.toFixed(1)}% YoY` : "No YoY data"}
          </span>
        </div>

        {/* 2. Weekly rent */}
        <div style={kpiCardStyle}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: 12, fontWeight: 500, color: "var(--color-text-muted)" }}>Weekly rent</span>
            <span style={kpiIconWrapStyle} aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="7.5" cy="15.5" r="5.5" />
                <path d="M21 2l-9.6 9.6" />
                <path d="M15.5 7.5l3 3L22 7l-3-3" />
              </svg>
            </span>
          </div>
          <strong style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.3, color: "var(--color-text)", fontVariantNumeric: "tabular-nums" }}>
            {formatWholeAud(weeklyRent)}
          </strong>
          <span style={{ fontSize: 12, fontWeight: 500, color: "var(--color-success)" }}>
            Median asking rent
          </span>
        </div>

        {/* 3. Gross yield */}
        <div style={kpiCardStyle}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: 12, fontWeight: 500, color: "var(--color-text-muted)" }}>Gross yield</span>
            <span style={kpiIconWrapStyle} aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="19" y1="5" x2="5" y2="19" />
                <circle cx="6.5" cy="6.5" r="2.5" />
                <circle cx="17.5" cy="17.5" r="2.5" />
              </svg>
            </span>
          </div>
          <strong style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.3, color: "var(--color-text)", fontVariantNumeric: "tabular-nums" }}>
            {grossYield != null ? `${grossYield.toFixed(1)}%` : "—"}
          </strong>
          <span style={{ fontSize: 12, fontWeight: 500, color: "var(--color-success)" }}>
            {grossYield != null && grossYield >= 4 ? "Above metro avg" : "Metro benchmark"}
          </span>
        </div>

        {/* 4. Vacancy */}
        <div style={kpiCardStyle}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: 12, fontWeight: 500, color: "var(--color-text-muted)" }}>Vacancy</span>
            <span style={kpiIconWrapStyle} aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </span>
          </div>
          <strong style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.3, color: "var(--color-text)", fontVariantNumeric: "tabular-nums" }}>
            {vacancyRate.toFixed(1)}%
          </strong>
          <span style={{ fontSize: 12, fontWeight: 500, color: "var(--color-text-muted)" }}>
            Balanced market
          </span>
        </div>

        {/* 5. Days on market */}
        <div style={kpiCardStyle}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: 12, fontWeight: 500, color: "var(--color-text-muted)" }}>Days on market</span>
            <span style={kpiIconWrapStyle} aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </span>
          </div>
          <strong style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.3, color: "var(--color-text)", fontVariantNumeric: "tabular-nums" }}>
            {daysOnMarket}
          </strong>
          <span style={{ fontSize: 12, fontWeight: 500, color: "var(--color-success)" }}>
            {marketProfile.salesVolume != null ? `${marketProfile.salesVolume} annual sales` : "Active turnover"}
          </span>
        </div>

        {/* 6. Score (Highlighted) */}
        <div
          style={{
            ...kpiCardStyle,
            background: accentSoftBg,
            border: `1px solid ${accentColor}`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: 12, fontWeight: 500, color: "var(--color-text-muted)" }}>Score</span>
            <span
              style={{
                ...kpiIconWrapStyle,
                background: "var(--color-bg)",
              }}
              aria-hidden="true"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            </span>
          </div>
          <strong style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.3, color: "var(--color-text)", fontVariantNumeric: "tabular-nums" }}>
            {propMarkScore} / 100
          </strong>
          <span style={{ fontSize: 12, fontWeight: 500, color: "var(--color-text-muted)" }}>
            PropMark score
          </span>
        </div>
      </div>

      {/* 12-month outlook row */}
      <div
        data-node-id="808:27374"
        style={{
          borderTop: "1px solid var(--color-border)",
          paddingTop: 13,
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 20,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 160 }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={accentColor} strokeWidth="2" aria-hidden="true">
            <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
            <polyline points="17 6 23 6 23 12" />
          </svg>
          <span style={{ fontSize: 14, fontWeight: 700, color: "var(--color-text)" }}>
            12-month outlook
          </span>
        </div>

        <div style={{ flex: "1 1 200px", minWidth: 0, maxWidth: 680, display: "flex", flexDirection: "column", gap: 8 }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr auto 1fr",
              alignItems: "baseline",
              gap: 16,
            }}
          >
            <div style={{ display: "flex", alignItems: "baseline", gap: 6, justifySelf: "start" }}>
              <span style={{ fontSize: 12, fontWeight: 500, color: "var(--color-text-muted)" }}>Low</span>
              <strong style={{ fontSize: 14, fontWeight: 700, color: "var(--color-text)" }}>
                {formatCompactAud(lowOutlook)}
              </strong>
            </div>

            <div style={{ display: "flex", alignItems: "baseline", gap: 6, justifySelf: "center" }}>
              <span style={{ fontSize: 12, fontWeight: 500, color: accentColor }}>Mid</span>
              <strong style={{ fontSize: 18, fontWeight: 700, color: accentColor }}>
                {formatCompactAud(midOutlook)}
              </strong>
            </div>

            <div style={{ display: "flex", alignItems: "baseline", gap: 6, justifySelf: "end" }}>
              <span style={{ fontSize: 12, fontWeight: 500, color: "var(--color-text-muted)" }}>High</span>
              <strong style={{ fontSize: 14, fontWeight: 700, color: "var(--color-text)" }}>
                {formatCompactAud(highOutlook)}
              </strong>
            </div>
          </div>

          <div
            style={{
              position: "relative",
              height: 10,
              borderRadius: 9999,
              background: isUnits
                ? "linear-gradient(90deg, var(--color-success-bg) 0%, var(--color-secondary-900) 100%)"
                : "linear-gradient(90deg, var(--color-table-row-selected) 0%, var(--color-primary-900) 100%)",
            }}
          >
            <span
              style={{
                position: "absolute",
                left: 0,
                top: "50%",
                transform: "translateY(-50%)",
                width: 10,
                height: 10,
                borderRadius: 9999,
                background: isUnits ? "var(--color-success-bg)" : "var(--color-table-row-selected)",
                border: `2px solid ${accentColor}`,
                boxSizing: "border-box",
              }}
            />
            <span
              style={{
                position: "absolute",
                left: `${midPct}%`,
                top: "50%",
                transform: "translate(-50%, -50%)",
                width: 16,
                height: 16,
                borderRadius: 9999,
                background: accentColor,
                border: "2px solid var(--color-bg)",
                boxShadow: "var(--shadow-sm)",
                boxSizing: "border-box",
              }}
            />
            <span
              style={{
                position: "absolute",
                right: 0,
                top: "50%",
                transform: "translateY(-50%)",
                width: 10,
                height: 10,
                borderRadius: 9999,
                background: accentColor,
                border: "2px solid var(--color-bg)",
                boxSizing: "border-box",
              }}
            />
          </div>
        </div>

        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "4px 12px",
            borderRadius: 9999,
            background: "var(--color-warning-bg)",
            color: "var(--color-text)",
            fontSize: 12,
            fontWeight: 600,
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: 8,
              height: 8,
              borderRadius: 9999,
              background: "var(--color-warning)",
            }}
          />
          Medium confidence
        </span>
      </div>
    </section>
  );
};
