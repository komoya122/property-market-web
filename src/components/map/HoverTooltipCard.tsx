import React from "react";
import type { SuburbLeaderboardItem } from "@/types/market";
import homeStyles from "../home/homeStyles";

interface HoverTooltipCardProps {
  suburb: string;
  state: string;
  item: SuburbLeaderboardItem;
  x: number;
  y: number;
  maxX: number;
}

function formatCurrency(value: number | null) {
  if (value == null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function HoverTooltipCard({
  suburb,
  state,
  item,
  x,
  y,
  maxX,
}: HoverTooltipCardProps) {
  const changeColor =
    item.yoyChange == null
      ? "var(--color-text-muted)"
      : item.yoyChange < 0
        ? "#D93333"
        : "var(--color-secondary-900)";
  return (
    <div
      role="tooltip"
      style={{
        ...homeStyles.tooltip,
        width: 206,
        boxSizing: "border-box",
        padding: "12px 14px",
        borderColor: "#E0E5F0",
        borderRadius: 10,
        boxShadow: "0 6px 16px rgba(0, 0, 0, 0.12)",
        fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
        left: Math.min(x + 14, Math.max(8, maxX - 214)),
        top: Math.max(8, y - 20),
      }}
    >
      <div
        style={{
          ...homeStyles.tooltipHeader,
          width: 176,
          height: 24,
          marginBottom: 8,
          fontSize: 16,
          lineHeight: "24px",
        }}
      >
        <strong style={{ color: "#141F33", fontSize: 16, fontWeight: 600 }}>
          {suburb}
        </strong>
        <span style={{
          width: 24,
          flexShrink: 0,
          borderRadius: 4,
          background: "#EDF5FF",
          color: "#1C66D9",
          fontSize: 10,
          fontWeight: 700,
          lineHeight: "13px",
          textAlign: "center",
        }}>{state}</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 2, marginBottom: 8 }}>
        <span
          style={{
            ...homeStyles.tooltipLabel,
            color: "#738099",
            fontSize: 10,
            lineHeight: "16px",
          }}
        >
          Median Sale Price
        </span>
        <strong
          style={{
            ...homeStyles.tooltipPrice,
            marginTop: 0,
            color: "#0F1729",
            fontSize: 20,
            lineHeight: "26px",
          }}
        >
          {formatCurrency(item.medianPrice)}
        </strong>
      </div>
      <div
        style={{
          ...homeStyles.tooltipMetrics,
          marginTop: 0,
          justifyContent: "flex-start",
          alignItems: "center",
          gap: 6,
          fontSize: 11,
          lineHeight: "14px",
          whiteSpace: "nowrap",
        }}
      >
        <span style={{ color: changeColor }}>
          {item.yoyChange != null && item.yoyChange < 0
            ? "▼ "
            : item.yoyChange != null && item.yoyChange > 0
              ? "▲ "
              : ""}
          {formatPercent(item.yoyChange)} YoY
        </span>
        <span aria-hidden="true" style={{ color: "#B2BDCC", fontSize: 10 }}>
          •
        </span>
        <span style={{ color: "#4D668C" }}>
          Rank #{item.rank} · IRSAD {item.seifaDecile ?? "—"}
        </span>
      </div>
    </div>
  );
}

function formatPercent(value: number | null) {
  return value == null
    ? "—"
    : `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}
