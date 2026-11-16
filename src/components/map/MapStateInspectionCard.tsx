import React from "react";

interface MapStateInspectionCardProps {
  stateName: string;
  stateCode: string;
  medianPrice: number | null;
  yoyChange: number | null;
  rank: number;
  irsadDecile: number | null;
  left: number;
  top: number;
  onExploreSuburbs?: () => void;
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
  left,
  top,
  onExploreSuburbs,
}: MapStateInspectionCardProps) {
  const yoyInfo = formatYoY(yoyChange);

  return (
    <div
      role="region"
      aria-label={`${stateName} market summary`}
      data-node-id="188:3997"
      data-name="Hover Tooltip Card (Active on State)"
      onClick={onExploreSuburbs}
      title={onExploreSuburbs ? `Click to view suburbs in ${stateName}` : undefined}
      style={{
        position: "absolute",
        zIndex: 5,
        left,
        top,
        display: "flex",
        width: 206,
        height: 124,
        flexDirection: "column",
        gap: 8,
        overflow: "hidden",
        boxSizing: "border-box",
        padding: "12px 14px",
        border: "1px solid #E0E5F0",
        borderRadius: 10,
        background: "#FFFFFF",
        boxShadow: "0 6px 16px rgba(0, 0, 0, 0.12)",
        fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
        cursor: onExploreSuburbs ? "pointer" : "default",
        textAlign: "left",
      }}
    >
      {/* Header: State Name and State Badge (Figma 188:3998) */}
      <div
        data-node-id="188:3998"
        data-name="Header"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
          lineHeight: "24px",
        }}
      >
        <span
          data-node-id="188:3999"
          style={{
            fontSize: 16,
            fontWeight: 600,
            color: "#141F33",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
          title={stateName}
        >
          {stateName}
        </span>
        <div
          data-node-id="188:4000"
          data-name="State Badge"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "2px 6px",
            borderRadius: 4,
            background: "#EDF5FF",
            flexShrink: 0,
          }}
        >
          <span
            data-node-id="188:4001"
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: "#1C66D9",
              lineHeight: "normal",
            }}
          >
            {stateCode}
          </span>
        </div>
      </div>

      {/* Price Section: Median Sale Price (Figma 188:4002) */}
      <div
        data-node-id="188:4002"
        data-name="Price Section"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 2,
          whiteSpace: "nowrap",
        }}
      >
        <span
          data-node-id="188:4003"
          style={{
            fontSize: 10,
            fontWeight: 500,
            color: "#738099",
            lineHeight: "16px",
          }}
        >
          Median Sale Price
        </span>
        <strong
          data-node-id="188:4004"
          style={{
            fontSize: 20,
            fontWeight: 700,
            color: "#0F1729",
            lineHeight: "26px",
          }}
        >
          {formatPrice(medianPrice)}
        </strong>
      </div>

      {/* Stats Row: YoY • Rank #X · IRSAD Y (Figma 188:4005) */}
      <div
        data-node-id="188:4005"
        data-name="Stats Row"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          fontSize: 11,
          fontWeight: 500,
          whiteSpace: "nowrap",
          overflow: "hidden",
        }}
      >
        <span
          data-node-id="188:4006"
          style={{
            color: yoyInfo.isNegative ? "#D93333" : "#16A34A",
            flexShrink: 0,
          }}
        >
          {yoyInfo.text}
        </span>
        <span
          data-node-id="188:4007"
          aria-hidden="true"
          style={{ color: "#B2BDCC", fontSize: 10, flexShrink: 0 }}
        >
          •
        </span>
        <span
          data-node-id="188:4008"
          style={{
            color: "#4D668C",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          Rank #{rank > 0 ? rank : 1} · IRSAD {irsadDecile ?? "—"}
        </span>
      </div>
    </div>
  );
}
