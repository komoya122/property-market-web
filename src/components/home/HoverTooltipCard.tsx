import React from "react";
import { SuburbLeaderboardItem } from "@/types/market";
import homeStyles from "./homeStyles";

interface HoverTooltipCardProps {
  suburb: string;
  state: string;
  item: SuburbLeaderboardItem;
  x: number;
  y: number;
  maxX: number;
  onQuickInspect: () => void;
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
  onQuickInspect,
}: HoverTooltipCardProps) {
  const changeColor = item.yoyChange == null
    ? "var(--color-text-muted)"
    : item.yoyChange < 0
      ? "var(--color-danger-900)"
      : "var(--color-secondary-900)";
  return (
    <div
      role="tooltip"
      style={{
        ...homeStyles.tooltip,
        left: Math.min(x + 14, Math.max(8, maxX - 242)),
        top: Math.max(8, y - 20),
      }}
    >
      <div style={homeStyles.tooltipHeader}>
        <strong>{suburb}</strong>
        <span style={{
          padding: "2px 5px",
          border: "1px solid var(--color-primary-700)",
          borderRadius: 4,
          color: "var(--color-primary-900)",
          fontSize: "var(--font-size-10)",
        }}>{state}</span>
      </div>
      <span style={homeStyles.tooltipLabel}>Median Sale Price</span>
      <strong style={homeStyles.tooltipPrice}>{formatCurrency(item.medianPrice)}</strong>
      <div style={homeStyles.tooltipMetrics}>
        <span style={{ color: changeColor }}>
          {item.yoyChange != null && item.yoyChange < 0 ? "▼ " : ""}
          {formatPercent(item.yoyChange)} YoY
        </span>
        <span>Rank #{item.rank} · SEIFA {item.seifaDecile ?? "—"}</span>
      </div>
      <button
        type="button"
        style={{
          width: "100%",
          marginTop: "var(--space-8)",
          padding: "var(--space-8)",
          border: 0,
          borderRadius: "var(--radius-input)",
          background: "var(--color-primary-900)",
          color: "var(--color-primary-contrast)",
          cursor: "pointer",
          font: "inherit",
          fontSize: "var(--font-size-12)",
        }}
        onClick={onQuickInspect}
      >
        Quick inspect
      </button>
    </div>
  );
}

function formatPercent(value: number | null) {
  return value == null ? "—" : `${value > 0 ? "+" : ""}${value}%`;
}
