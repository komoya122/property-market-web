import React from "react";

interface MapLegendBarProps {
  minimum: number | null;
  maximum: number | null;
  viewportCount?: number;
}

const LEGEND_COLORS = [
  "#FBC1A7",
  "#FAB291",
  "#F8A37B",
  "#F79365",
  "#F6844F",
  "#F57439",
  "#F46523",
] as const;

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
}: MapLegendBarProps) {
  return (
    <footer
      style={{
        display: "flex",
        flexShrink: 0,
        flexDirection: "column",
        alignItems: "flex-start",
        gap: 16,
        margin: "16px 20px 20px",
        fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
      }}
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
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ color: "#909090", fontSize: 12, lineHeight: "18px" }}>
            {formatCompactCurrency(minimum)}
          </span>
          <span
            aria-hidden="true"
            style={{
              display: "flex",
              width: 308,
              maxWidth: "32vw",
              height: 8,
              overflow: "hidden",
              borderRadius: 999,
            }}
          >
            {LEGEND_COLORS.map((color) => (
              <span
                key={color}
                style={{ flex: "1 1 0", minWidth: 0, background: color }}
              />
            ))}
          </span>
          <span style={{ color: "#909090", fontSize: 12, lineHeight: "18px" }}>
            {formatCompactCurrency(maximum)}
          </span>
        </div>

        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            color: "#909090",
            fontSize: 12,
            lineHeight: "18px",
            whiteSpace: "nowrap",
          }}
        >
          <img src="/icons/map-no-data.svg" alt="" />
          No published data
        </span>
      </div>

      {viewportCount == null ? (
        <div
          role="note"
          style={{
            display: "inline-flex",
            width: "fit-content",
            maxWidth: "100%",
            height: 36,
            minHeight: 36,
            boxSizing: "border-box",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            overflow: "hidden",
            padding: "8px 16px",
            borderRadius: 8,
            background: "#F46523",
            color: "#FFFFFF",
            fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
            whiteSpace: "nowrap",
          }}
        >
          <span
            aria-hidden="true"
            style={{
              display: "grid",
              width: 16,
              height: 16,
              flexShrink: 0,
              placeItems: "center",
            }}
          >
            <img src="/icons/sample-data-info.svg" alt="" width={16} height={16} />
          </span>
          <strong
            style={{
              flexShrink: 0,
              fontSize: 12,
              fontWeight: 600,
              lineHeight: "16px",
              letterSpacing: "0.3px",
            }}
          >
            Sample data
          </strong>
          <span style={{ color: "rgba(255, 255, 255, 0.8)", fontSize: 12, lineHeight: "16px" }}>
            /
          </span>
          <span style={{ color: "rgba(255, 255, 255, 0.95)", fontSize: 12, lineHeight: "16px" }}>
            Commercial License Required
          </span>
        </div>
      ) : (
        <div
          role="note"
          style={{
            display: "inline-flex",
            width: "fit-content",
            maxWidth: "100%",
            height: 36,
            minHeight: 36,
            boxSizing: "border-box",
            alignItems: "center",
            justifyContent: "center",
            padding: "8px 16px",
            border: "1px solid rgba(255, 255, 255, 0.2)",
            borderRadius: 8,
            background: "#F46523",
            color: "#FFFFFF",
            fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
            fontSize: 12,
            fontWeight: 400,
            lineHeight: "18px",
            whiteSpace: "nowrap",
          }}
        >
          {viewportCount.toLocaleString("en-AU")} Suburbs in Viewport · Click
          {" "}any suburb polygon to fly camera and sync leaderboard
        </div>
      )}
    </footer>
  );
}
