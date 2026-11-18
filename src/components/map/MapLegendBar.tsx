import React from "react";
import type { PropertyType } from "@/types/market";

interface MapLegendBarProps {
  minimum: number | null;
  maximum: number | null;
  viewportCount?: number;
  propertyType?: PropertyType;
}

const LEGEND_COLORS_HOUSES = [
  "var(--color-primary-300)",
  "var(--color-primary-400)",
  "var(--color-primary-500)",
  "var(--color-primary-600)",
  "var(--color-primary-700)",
  "var(--color-primary-800)",
  "var(--color-primary-900)",
] as const;

const LEGEND_COLORS_UNITS = [
  "var(--color-secondary-300)",
  "var(--color-secondary-400)",
  "var(--color-secondary-500)",
  "var(--color-secondary-600)",
  "var(--color-secondary-700)",
  "var(--color-secondary-800)",
  "var(--color-secondary-900)",
] as const;

const LEGEND_COLORS = LEGEND_COLORS_HOUSES;

function formatCompactCurrency(value: number | null) {
  if (value == null || !Number.isFinite(value)) return "—";
  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(2)}m`;
  }
  if (value >= 1_000) return `$${Math.round(value / 1_000)}k`;
  return `$${Math.round(value)}`;
}

export function MapLegendBar({
  minimum,
  maximum,
  viewportCount,
  propertyType = "houses",
}: MapLegendBarProps) {
  const legendColors = propertyType === "units" ? LEGEND_COLORS_UNITS : LEGEND_COLORS_HOUSES;
  return (
    <footer
      style={{
        display: "flex",
        flexShrink: 0,
        alignItems: "center",
        margin: "16px 20px 20px",
        fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
      }}
      data-node-id="621:22902"
      data-name="Legend"
    >
      <div
        role="img"
        aria-label={`Price range ${formatCompactCurrency(minimum)} to ${formatCompactCurrency(maximum)}; no published data shown in grey`}
        style={{
          display: "flex",
          flexWrap: "wrap",
          minHeight: 18,
          alignItems: "center",
          gap: 24,
        }}
        data-node-id="235:11087"
        data-name="Scale"
      >
        <div
          style={{ display: "flex", alignItems: "center", gap: 12 }}
          data-node-id="235:11071"
          data-name="Ramp Scale"
        >
          <span
            style={{ color: "var(--color-neutral-400)", fontSize: "var(--font-size-12)", lineHeight: "var(--line-height-18)" }}
            data-node-id="235:11072"
          >
            {formatCompactCurrency(minimum)}
          </span>
          <span
            aria-hidden="true"
            style={{
              display: "flex",
              width: 308,
              height: 8,
              overflow: "hidden",
              borderRadius: "var(--radius-full, 9999px)",
            }}
            data-node-id="235:11073"
            data-name="Colour ramp"
          >
            {legendColors.map((color, idx) => (
              <span
                key={color}
                style={{
                  width: 44,
                  height: 8,
                  flexShrink: 0,
                  background: color,
                }}
                data-name={`step-${idx + 1}`}
              />
            ))}
          </span>
          <span
            style={{ color: "var(--color-neutral-400)", fontSize: "var(--font-size-12)", lineHeight: "var(--line-height-18)" }}
            data-node-id="235:11081"
          >
            {formatCompactCurrency(maximum)}
          </span>
        </div>

        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            color: "var(--color-neutral-400)",
            fontSize: "var(--font-size-12)",
            lineHeight: "var(--line-height-16)",
            whiteSpace: "nowrap",
          }}
          data-node-id="235:11082"
          data-name="No data"
        >
          <span
            style={{
              display: "inline-block",
              width: 8,
              height: 8,
              background: "var(--color-neutral-200)",
              borderRadius: 1,
              flexShrink: 0,
            }}
            aria-hidden="true"
          />
          No published data
        </span>
      </div>
    </footer>
  );
}
