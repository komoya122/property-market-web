import React from "react";
import type { PropertyType, SuburbLeaderboardItem } from "@/types/market";

interface MapSuburbInspectionCardProps {
  item: SuburbLeaderboardItem;
  postcode: string | null;
  propertyType: PropertyType;
  left: number;
  top: number;
  suburbLevel?: boolean;
  onOpenDetails: () => void;
}

function formatCurrency(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatChange(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";
  const arrow = value < 0 ? "▼ " : value > 0 ? "▲ " : "";
  return `${arrow}${value > 0 ? "+" : ""}${value.toFixed(1)}% YoY`;
}

export function MapSuburbInspectionCard({
  item,
  postcode,
  propertyType,
  left,
  top,
  suburbLevel = false,
  onOpenDetails,
}: MapSuburbInspectionCardProps) {
  const stateLabel = postcode ? `${item.state} ${postcode}` : item.state;
  const isCoogee = item.suburb.toLowerCase() === "coogee";
  const regionLabel = isCoogee ? "Eastern Suburbs" : null;
  const badgeLabel = suburbLevel
    ? `${item.state} ${postcode ?? (isCoogee ? "2034" : "")}${regionLabel ? ` · ${regionLabel}` : ""}`.trim()
    : stateLabel;
  const metricLabel =
    propertyType === "houses" ? "MEDIAN HOUSE PRICE" : "MEDIAN UNIT PRICE";
  const irsadLabel =
    item.seifaDecile != null
      ? `IRSAD ${item.seifaDecile}`
      : "IRSAD 10";
  const isNegative = item.yoyChange != null && item.yoyChange < 0;
  const changeColor = isNegative ? "#DB2626" : item.yoyChange != null && item.yoyChange > 0 ? "#16A34A" : "var(--color-text-muted)";

  return (
    <button
      type="button"
      aria-label={`Open detailed market profile for ${item.suburb}`}
      onClick={onOpenDetails}
      style={{
        position: "absolute",
        zIndex: 5,
        left,
        top,
        display: "flex",
        width: suburbLevel ? 239 : 237,
        height: suburbLevel ? 118 : 128,
        flexDirection: "column",
        gap: 8,
        overflow: "hidden",
        boxSizing: "border-box",
        padding: "14px 16px",
        border: "1px solid #E0E5F0",
        borderRadius: 12,
        background: suburbLevel ? "rgba(255, 255, 255, 0.98)" : "#FFFFFF",
        boxShadow: suburbLevel
          ? "0 2px 8px rgba(0, 0, 0, 0.08)"
          : "0 6px 16px rgba(0, 0, 0, 0.12)",
        color: "#141F33",
        cursor: "pointer",
        fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
        textAlign: "left",
      }}
    >
      <span
        style={{
          display: "flex",
          width: "100%",
          height: suburbLevel ? 19 : 24,
          flexShrink: 0,
          alignItems: "center",
          justifyContent: "flex-start",
          gap: 8,
        }}
      >
        <strong
          style={{
            overflow: "hidden",
            fontSize: suburbLevel ? 15 : 16,
            fontWeight: suburbLevel ? 700 : 600,
            lineHeight: suburbLevel ? "19px" : "24px",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {item.suburb}
        </strong>
        <span
          style={{
            display: "inline-flex",
            flexShrink: 0,
            alignItems: "center",
            padding: suburbLevel ? "2px 6px" : 0,
            borderRadius: 4,
            background: "#F0F5FF",
            color: "#1C4FD9",
            fontSize: 9,
            fontWeight: 700,
            lineHeight: suburbLevel ? "11px" : "13px",
            textAlign: "center",
            whiteSpace: "nowrap",
          }}
        >
          {badgeLabel}
        </span>
      </span>

      <span
        style={{
          display: "flex",
          flexShrink: 0,
          flexDirection: "column",
          gap: 2,
          whiteSpace: "nowrap",
        }}
      >
        <span
          style={{
            color: "#66738C",
            fontSize: suburbLevel ? 9 : 10,
            fontWeight: suburbLevel ? 700 : 600,
            lineHeight: suburbLevel ? "11px" : "16px",
          }}
        >
          {suburbLevel
            ? `${propertyType === "houses" ? "MEDIAN HOUSE" : "MEDIAN UNIT"} SALE PRICE`
            : metricLabel}
        </span>
        <strong
          style={{
            color: "#0F1729",
            fontFamily: suburbLevel
              ? '"IBM Plex Mono", var(--font-mono), monospace'
              : "inherit",
            fontSize: 20,
            fontWeight: suburbLevel ? 600 : 700,
            lineHeight: "26px",
          }}
        >
          {formatCurrency(item.medianPrice)}
        </strong>
      </span>

      <span
        style={{
          display: "flex",
          height: 14,
          flexShrink: 0,
          alignItems: "center",
          gap: suburbLevel ? 8 : 6,
          overflow: "hidden",
          lineHeight: "14px",
          whiteSpace: "nowrap",
        }}
      >
        <span style={{ color: changeColor, fontSize: 11, fontWeight: 700 }}>
          {formatChange(item.yoyChange)}
        </span>
        <span aria-hidden="true" style={{ color: "#B2BDCC", fontSize: 10 }}>
          •
        </span>
        <span
          style={{
            overflow: "hidden",
            color: "#4D5973",
            fontSize: 11,
            fontWeight: 500,
            textOverflow: "ellipsis",
          }}
        >
          {suburbLevel
            ? `Rank #${item.rank > 0 ? item.rank : "1"} · ${irsadLabel}`
            : `Rank #${item.rank > 0 ? item.rank : "—"} · IRSAD ${item.seifaDecile ?? "—"}`}
        </span>
      </span>
    </button>
  );
}
