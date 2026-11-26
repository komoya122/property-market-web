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
  onPointerEnter?: () => void;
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
  onPointerEnter,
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
  const changeColor = isNegative
    ? "var(--color-danger-900)"
    : item.yoyChange != null && item.yoyChange > 0
      ? "var(--color-success-900)"
      : "var(--color-text-muted)";

  return (
    <button
      type="button"
      aria-label={`Open detailed market profile for ${item.suburb}`}
      onClick={onOpenDetails}
      onPointerEnter={onPointerEnter}
      data-node-id="602:16756"
      data-name="Tooltip"
      style={{
        position: "absolute",
        zIndex: 5,
        left,
        top,
        display: "flex",
        width: suburbLevel ? 239 : 297,
        height: suburbLevel ? 118 : 128,
        flexDirection: "column",
        gap: 8,
        overflow: "hidden",
        boxSizing: "border-box",
        padding: "12px 14px",
        border: "1px solid var(--color-neutral-50)",
        borderRadius: 8,
        background: "var(--color-bg)",
        boxShadow: "var(--shadow-floating)",
        color: "var(--color-neutral-900)",
        cursor: "pointer",
        fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
        textAlign: "left",
      }}
    >
      <span
        data-node-id="I602:16756;612:16821"
        data-name="Header"
        style={{
          display: "flex",
          width: "100%",
          flexShrink: 0,
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          lineHeight: "normal",
        }}
      >
        <strong
          data-node-id="I602:16756;612:16822"
          style={{
            overflow: "hidden",
            fontSize: 14,
            fontWeight: "var(--font-weight-bold, 700)",
            color: "var(--color-neutral-900)",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {item.suburb}
        </strong>
        <span
          data-node-id="I602:16756;612:16823"
          data-name="State Badge"
          style={{
            display: "inline-flex",
            flexShrink: 0,
            alignItems: "center",
            padding: "2px 6px",
            borderRadius: 4,
            border: `1px solid ${propertyType === "units" ? "var(--color-secondary-900)" : "var(--color-primary-900)"}`,
            background: "var(--color-bg)",
            color: propertyType === "units" ? "var(--color-secondary-900)" : "var(--color-primary-900)",
            fontSize: 10,
            fontWeight: "var(--font-weight-bold, 700)",
            lineHeight: "normal",
            textAlign: "center",
            whiteSpace: "nowrap",
          }}
        >
          {badgeLabel}
        </span>
      </span>

      <span
        data-node-id="I602:16756;612:16825"
        data-name="Price Section"
        style={{
          display: "flex",
          flexShrink: 0,
          flexDirection: "column",
          gap: 2,
          whiteSpace: "nowrap",
        }}
      >
        <span
          data-node-id="I602:16756;612:16826"
          style={{
            color: "var(--color-neutral-500)",
            fontSize: 10,
            fontWeight: "var(--font-weight-medium, 500)",
            lineHeight: "16px",
          }}
        >
          {suburbLevel
            ? `${propertyType === "houses" ? "MEDIAN HOUSE" : "MEDIAN UNIT"} SALE PRICE`
            : metricLabel}
        </span>
        <strong
          data-node-id="I602:16756;612:16827"
          style={{
            color: "var(--color-neutral-900)",
            fontSize: 18,
            fontWeight: "var(--font-weight-bold, 700)",
            lineHeight: 1.3,
          }}
        >
          {formatCurrency(item.medianPrice)}
        </strong>
      </span>

      <span
        data-node-id="I602:16756;612:16828"
        data-name="Stats Row"
        style={{
          display: "flex",
          height: 14,
          flexShrink: 0,
          alignItems: "center",
          gap: 10,
          overflow: "hidden",
          lineHeight: "14px",
          whiteSpace: "nowrap",
          fontSize: 11,
        }}
      >
        <span
          data-node-id="I602:16756;612:16829"
          style={{ color: changeColor, fontSize: 11, fontWeight: "var(--font-weight-bold, 700)" }}
        >
          {formatChange(item.yoyChange)}
        </span>
        <span
          data-node-id="I602:16756;612:16830"
          aria-hidden="true"
          style={{ color: "var(--color-neutral-50)", fontSize: 10 }}
        >
          •
        </span>
        <span
          data-node-id="I602:16756;612:16831"
          style={{
            overflow: "hidden",
            color: "var(--color-neutral-900)",
            fontSize: 11,
            textOverflow: "ellipsis",
          }}
        >
          <span style={{ fontWeight: "var(--font-weight-medium, 500)" }}>
            Rank #{item.rank > 0 ? item.rank : "—"} ·{" "}
          </span>
          <span style={{ fontWeight: "var(--font-weight-bold, 700)" }}>
            {suburbLevel ? irsadLabel : `IRSAD ${item.seifaDecile ?? "—"}`}
          </span>
        </span>
      </span>
    </button>
  );
}
