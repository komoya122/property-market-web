import React from "react";
import type { PropertyType, SuburbLeaderboardItem } from "@/types/market";

interface HoverTooltipCardProps {
  suburb: string;
  state: string;
  item: SuburbLeaderboardItem;
  x: number;
  y: number;
  maxX: number;
  propertyType?: PropertyType;
}

function formatCurrency(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatPercent(value: number | null): string {
  if (value == null) return "—";
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

export function HoverTooltipCard({
  suburb,
  state,
  item,
  x,
  y,
  maxX,
  propertyType = "houses",
}: HoverTooltipCardProps) {
  const isUnits = propertyType === "units";
  const badgeColor = isUnits ? "var(--color-secondary-900)" : "var(--color-primary-900)";
  const isNegative = item.yoyChange != null && item.yoyChange < 0;
  const changeColor =
    item.yoyChange == null
      ? "var(--color-text-muted)"
      : isNegative
        ? "var(--color-danger-900)"
        : "var(--color-success-900)";

  return (
    <div
      role="tooltip"
      data-node-id="602:16756"
      data-name="Tooltip"
      style={{
        position: "absolute",
        zIndex: 700,
        left: Math.min(x + 14, Math.max(8, maxX - 310)),
        top: Math.max(8, y - 20),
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
        pointerEvents: "none",
        textAlign: "left",
      }}
    >
      {/* Header: Suburb Name and State Badge (Figma 612:16821) */}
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
          title={suburb}
        >
          {suburb}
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
            {state}
          </span>
        </div>
      </div>

      {/* Price Section: Median Sale Price (Figma 612:16825) */}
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
          Median Sale Price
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
          {formatCurrency(item.medianPrice)}
        </strong>
      </div>

      {/* Stats Row: YoY • Rank #X · SEIFA Y (Figma 612:16828) */}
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
            color: changeColor,
            fontWeight: "var(--font-weight-bold, 700)",
            lineHeight: "normal",
            flexShrink: 0,
          }}
        >
          {item.yoyChange != null && item.yoyChange < 0
            ? "▼ "
            : item.yoyChange != null && item.yoyChange > 0
              ? "▲ "
              : ""}
          {formatPercent(item.yoyChange)} YoY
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
          <span style={{ fontWeight: "var(--font-weight-medium, 500)", lineHeight: "normal" }}>
            Rank #{item.rank > 0 ? item.rank : "—"} ·{" "}
          </span>
          <span style={{ fontWeight: "var(--font-weight-bold, 700)", lineHeight: "normal" }}>
            {item.seifaDecile != null ? `SEIFA ${item.seifaDecile}` : "IRSAD —"}
          </span>
        </span>
      </div>
    </div>
  );
}
