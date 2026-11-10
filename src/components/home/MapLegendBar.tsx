import React from "react";
import { CHOROPLETH_COLORS } from "@/lib/geo/choropleth";

interface MapLegendBarProps {
  minimum: number | null;
  maximum: number | null;
  scaleType: "log" | "linear";
  onScaleTypeChange: (scale: "log" | "linear") => void;
}

function formatCompactCurrency(value: number | null) {
  if (value == null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
}

const scaleButton: React.CSSProperties = {
  padding: "3px 6px",
  border: 0,
  borderRadius: 3,
  background: "transparent",
  color: "var(--color-text-muted)",
  cursor: "pointer",
  font: "inherit",
  fontSize: "var(--font-size-10)",
};

export function MapLegendBar({
  minimum,
  maximum,
  scaleType,
  onScaleTypeChange,
}: MapLegendBarProps) {
  return (
    <footer style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "var(--space-12)",
      padding: "var(--space-12) var(--space-16)",
      borderTop: "1px solid var(--color-neutral-100)",
    }}>
      <div style={{
        display: "flex",
        minWidth: 0,
        alignItems: "center",
        gap: "var(--space-8)",
        color: "var(--color-text-muted)",
        fontSize: "var(--font-size-10)",
      }}>
        <span>{formatCompactCurrency(minimum)}</span>
        <div style={{ display: "flex", width: "min(220px, 24vw)", height: 6, overflow: "hidden", borderRadius: "var(--radius-full)" }}>
          {CHOROPLETH_COLORS.map((color) => (
            <span key={color} style={{ flex: 1, backgroundColor: color }} />
          ))}
        </div>
        <span>{formatCompactCurrency(maximum)}</span>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--space-4)", whiteSpace: "nowrap" }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--color-choropleth-nodata-bg)" }} />
          No published data
        </span>
        <div style={{ display: "inline-flex", gap: 2, padding: 2, border: "1px solid var(--color-neutral-100)", borderRadius: "var(--radius-input)" }} role="group" aria-label="Price scale">
          {(["log", "linear"] as const).map((scale) => (
            <button
              key={scale}
              type="button"
              style={{
                ...scaleButton,
                ...(scaleType === scale ? {
                  background: "var(--color-primary-900)",
                  color: "var(--color-primary-contrast)",
                } : {}),
              }}
              onClick={() => onScaleTypeChange(scale)}
              aria-pressed={scaleType === scale}
            >
              {scale === "log" ? "Log" : "Linear"}
            </button>
          ))}
        </div>
      </div>
      <div style={{ display: "inline-flex", alignItems: "center", gap: "var(--space-4)", color: "var(--color-text-muted)", fontSize: "var(--font-size-10)", whiteSpace: "nowrap" }}>
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
        Sample data / Commercial License Required
      </div>
    </footer>
  );
}
