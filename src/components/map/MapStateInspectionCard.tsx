import React from "react";
import type { PropertyType } from "@/types/market";

export interface MapStateInspectionCardProps {
  stateName: string;
  stateCode: string;
  medianPrice: number | null;
  yoyChange: number | null;
  rank: number;
  irsadDecile?: number | null;
  suburbCount?: number | null;
  selectedYear?: string;
  propertyType?: PropertyType;
  featuredSuburb?: {
    suburb: string;
    medianPrice: number | null;
    yoyChange: number | null;
    rank?: number;
    seifaDecile?: number | null;
  } | null;
  left: number;
  top: number;
  onExploreSuburbs?: () => void;
  onPointerEnter?: () => void;
}

function formatPrice(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatYoY(value: number | null | undefined): { text: string; isNegative: boolean } {
  if (value == null || !Number.isFinite(value)) return { text: "— YoY", isNegative: false };
  const isNegative = value < 0;
  const arrow = isNegative ? "▼ " : value > 0 ? "▲ " : "";
  const sign = value > 0 ? "+" : "";
  return {
    text: `${arrow}${sign}${value.toFixed(1)}% YoY`,
    isNegative,
  };
}

export function MapStateInspectionCard({
  stateName,
  stateCode,
  medianPrice,
  yoyChange,
  rank,
  irsadDecile,
  suburbCount,
  selectedYear = "2026",
  propertyType = "houses",
  featuredSuburb,
  left,
  top,
  onExploreSuburbs,
  onPointerEnter,
}: MapStateInspectionCardProps) {
  const isSuburbMode = Boolean(featuredSuburb);
  const displayTitle = featuredSuburb?.suburb ?? stateName;
  const displayBadge = isSuburbMode ? stateCode : `${stateCode} ${selectedYear}`;
  const displayPrice = isSuburbMode ? featuredSuburb?.medianPrice : medianPrice;
  const displayYoY = isSuburbMode ? featuredSuburb?.yoyChange : yoyChange;
  const priceLabel = isSuburbMode ? "Median Sale Price" : "STATE MEDIAN PRICE";
  const yoyInfo = formatYoY(displayYoY);
  const isUnits = propertyType === "units";
  const badgeColor = isUnits ? "var(--color-secondary-900)" : "var(--color-primary-900)";

  return (
    <div
      role="region"
      aria-label={`${displayTitle} market summary`}
      onPointerEnter={onPointerEnter}
      data-node-id="602:16756"
      data-name="Tooltip"
      onClick={onExploreSuburbs}
      title={onExploreSuburbs ? `Click to view suburbs in ${stateName}` : undefined}
      style={{
        position: "absolute",
        zIndex: 5,
        left,
        top,
        display: "flex",
        width: 297,
        height: 116,
        flexDirection: "column",
        gap: 8,
        overflow: "hidden",
        boxSizing: "border-box",
        padding: "13px 15px",
        border: "1px solid var(--color-neutral-50)",
        borderRadius: 8,
        background: "var(--color-bg)",
        boxShadow: "var(--shadow-floating)",
        fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
        cursor: onExploreSuburbs ? "pointer" : "default",
        textAlign: "left",
      }}
    >
      {/* Header: Title and State Badge (Figma 612:16821) */}
      <div
        data-node-id="I602:16756;612:16821"
        data-name="Header"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
          lineHeight: "normal",
        }}
      >
        <span
          data-node-id="I602:16756;612:16822"
          style={{
            fontSize: 14,
            fontWeight: "var(--font-weight-bold, 700)",
            color: "var(--color-neutral-900)",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
          title={displayTitle}
        >
          {displayTitle}
        </span>
        <div
          data-node-id="I602:16756;612:16823"
          data-name="State Badge"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "2px 6px",
            borderRadius: 4,
            border: `1px solid ${badgeColor}`,
            background: "var(--color-bg)",
            flexShrink: 0,
          }}
        >
          <span
            data-node-id="I602:16756;612:16824"
            style={{
              fontSize: 10,
              fontWeight: "var(--font-weight-bold, 700)",
              color: badgeColor,
              lineHeight: "normal",
              whiteSpace: "nowrap",
            }}
          >
            {displayBadge}
          </span>
        </div>
      </div>

      {/* Price Section (Figma 612:16825) */}
      <div
        data-node-id="I602:16756;612:16825"
        data-name="Price Section"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 2,
          width: "100%",
          whiteSpace: "nowrap",
        }}
      >
        <span
          data-node-id="I602:16756;612:16826"
          style={{
            fontSize: 10,
            fontWeight: "var(--font-weight-medium, 500)",
            color: "var(--color-neutral-500)",
            lineHeight: "16px",
          }}
        >
          {priceLabel}
        </span>
        <strong
          data-node-id="I602:16756;612:16827"
          style={{
            fontSize: 18,
            fontWeight: "var(--font-weight-bold, 700)",
            color: "var(--color-neutral-900)",
            lineHeight: 1.3,
          }}
        >
          {formatPrice(displayPrice)}
        </strong>
      </div>

      {/* Stats Row: YoY • Rank #X · SEIFA / Suburbs (Figma 612:16828) */}
      <div
        data-node-id="I602:16756;612:16828"
        data-name="Stats Row"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          fontSize: 11,
          whiteSpace: "nowrap",
          overflow: "hidden",
        }}
      >
        <span
          data-node-id="I602:16756;612:16829"
          style={{
            color: yoyInfo.isNegative
              ? "var(--color-danger-900)"
              : "var(--color-success-900)",
            fontWeight: "var(--font-weight-bold, 700)",
            lineHeight: "normal",
            flexShrink: 0,
          }}
        >
          {yoyInfo.text}
        </span>
        <span
          data-node-id="I602:16756;612:16830"
          aria-hidden="true"
          style={{
            color: "var(--color-neutral-50)",
            fontSize: 10,
            lineHeight: "normal",
            flexShrink: 0,
          }}
        >
          •
        </span>
        <span
          data-node-id="I602:16756;612:16831"
          style={{
            color: "var(--color-neutral-900)",
            overflow: "hidden",
            textOverflow: "ellipsis",
            fontSize: 11,
          }}
        >
          {isSuburbMode ? (
            <>
              <span style={{ fontWeight: "var(--font-weight-medium, 500)", lineHeight: "normal" }}>
                Rank #{featuredSuburb?.rank && featuredSuburb.rank > 0 ? featuredSuburb.rank : "—"} ·{" "}
              </span>
              <span style={{ fontWeight: "var(--font-weight-bold, 700)", lineHeight: "normal" }}>
                SEIFA {featuredSuburb?.seifaDecile ?? irsadDecile ?? "—"}
              </span>
            </>
          ) : (
            <>
              <span style={{ fontWeight: "var(--font-weight-medium, 500)", lineHeight: "normal" }}>
                State Rank #{rank > 0 ? rank : "—"} ·{" "}
              </span>
              <span style={{ fontWeight: "var(--font-weight-bold, 700)", lineHeight: "normal" }}>
                {suburbCount != null
                  ? `${suburbCount.toLocaleString("en-AU")} Suburbs`
                  : irsadDecile != null
                    ? `IRSAD ${irsadDecile}`
                    : "— Suburbs"}
              </span>
            </>
          )}
        </span>
      </div>
    </div>
  );
}
