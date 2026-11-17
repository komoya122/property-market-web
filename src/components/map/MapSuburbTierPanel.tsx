import React from "react";
import type { PropertyType, SuburbLeaderboardItem } from "@/types/market";

interface MapSuburbTierPanelProps {
  propertyType: PropertyType;
  stateCode: string;
  stateName?: string;
  capitalName: string;
  suburbs: SuburbLeaderboardItem[];
  stateMedianPrice?: number | null;
  stateYoyChange?: number | null;
}

const TIER_STYLES: Record<
  PropertyType,
  {
    titleSuffix: string;
    tag: string;
    background: string[];
    color: string[];
    priceColor: string[];
  }
> = {
  houses: {
    titleSuffix: "· Suburb Tiers",
    tag: "Choropleth Tiers",
    background: [
      "var(--color-primary-50)",
      "var(--color-primary-100)",
      "var(--color-primary-300)",
      "var(--color-primary-500)",
      "var(--color-primary-700)",
      "var(--color-primary-900)",
    ],
    color: [
      "var(--color-neutral-900)",
      "var(--color-neutral-900)",
      "var(--color-neutral-900)",
      "var(--color-bg)",
      "var(--color-bg)",
      "var(--color-bg)",
    ],
    priceColor: [
      "var(--color-neutral-700)",
      "var(--color-neutral-700)",
      "var(--color-neutral-700)",
      "var(--color-bg)",
      "var(--color-bg)",
      "var(--color-bg)",
    ],
  },
  units: {
    titleSuffix: "— Suburb SAL Ramp",
    tag: "6-Step Ramp",
    background: [
      "var(--color-secondary-50)",
      "var(--color-secondary-100)",
      "var(--color-secondary-300)",
      "var(--color-secondary-500)",
      "var(--color-secondary-800)",
      "var(--color-secondary-900)",
    ],
    color: [
      "var(--color-neutral-900)",
      "var(--color-neutral-900)",
      "var(--color-neutral-900)",
      "var(--color-neutral-900)",
      "var(--color-bg)",
      "var(--color-bg)",
    ],
    priceColor: [
      "var(--color-neutral-700)",
      "var(--color-neutral-700)",
      "var(--color-neutral-700)",
      "var(--color-neutral-700)",
      "var(--color-secondary-50)",
      "var(--color-secondary-50)",
    ],
  },
};

function formatCompactPrice(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}m`;
  if (value >= 1_000) return `$${Math.round(value / 1_000)}k`;
  return `$${Math.round(value)}`;
}

export function MapSuburbTierPanel({
  propertyType,
  stateCode,
  capitalName,
  suburbs,
  stateMedianPrice,
  stateYoyChange,
}: MapSuburbTierPanelProps) {
  const design = TIER_STYLES[propertyType];
  const title = `${propertyType === "houses" ? "Greater " : ""}${capitalName} ${design.titleSuffix}`;

  // Urutkan suburbs dari Tier 1 (harga termurah/warna paling muda di baris 1 kolom 1)
  // hingga Tier 6 (harga termahal/warna paling tua di baris 2 kolom 3) sesuai desain Figma 188:2587
  const orderedSuburbs = React.useMemo(() => {
    const valid = suburbs.filter(
      (s) => s.dataStatus !== "not_published" && s.medianPrice != null && s.medianPrice > 0,
    );
    const unpub = suburbs.filter(
      (s) => s.dataStatus === "not_published" || s.medianPrice == null || s.medianPrice <= 0,
    );
    valid.sort((a, b) => (a.medianPrice ?? 0) - (b.medianPrice ?? 0));
    return [...valid, ...unpub].slice(0, 6);
  }, [suburbs]);

  return (
    <aside
      aria-label={title}
      data-state-code={stateCode}
      style={{
        position: "absolute",
        zIndex: 4,
        left: 16,
        bottom: 8,
        width: propertyType === "houses" ? 320 : 330,
        height: propertyType === "houses" ? 193 : 199,
        maxWidth: "calc(100% - 32px)",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        gap: 8,
        overflow: "hidden",
        padding: 12,
        border: `1px solid ${propertyType === "houses" ? "var(--color-neutral-100, #E0E5F0)" : "var(--color-neutral-50, #E9E9E9)"}`,
        borderRadius: 10,
        background: "var(--color-bg)",
        boxShadow: "0 4px 12px rgba(0, 0, 0, 0.08)",
        fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
      }}
    >
      <header
        style={{
          display: "flex",
          height: 19,
          flexShrink: 0,
          alignItems: "center",
          justifyContent: "space-between",
          gap: 6,
        }}
      >
        <span
          style={{
            overflow: "hidden",
            color: "var(--color-text)",
            fontSize: 12,
            fontWeight: 600,
            lineHeight: "16px",
            letterSpacing: "0.6px",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {title}
        </span>
        <span
          style={{
            flexShrink: 0,
            padding: "3px 8px",
            border: "1px solid var(--color-neutral-100, #D9E3F0)",
            borderRadius: 999,
            background: "var(--color-surface, #F0F5FA)",
            color: "var(--color-primary-900, #3366A6)",
            fontSize: 9,
            fontWeight: 700,
            lineHeight: "11px",
            whiteSpace: "nowrap",
          }}
        >
          {design.tag}
        </span>
      </header>

      {[orderedSuburbs.slice(0, 3), orderedSuburbs.slice(3, 6)].map((row, rowIndex) => (
        <div
          key={rowIndex}
          style={{
            display: "flex",
            height: propertyType === "houses" ? 48 : rowIndex === 0 ? 49 : 51,
            flexShrink: 0,
            gap: 6,
          }}
        >
          {row.map((item, index) => {
            const tierIndex = rowIndex * 3 + index;
            const isUnpublished =
              item.dataStatus === "not_published" || item.medianPrice == null;

            return (
              <div
                key={item.id}
                data-tier-rank={tierIndex + 1}
                data-tier-suburb={item.suburb}
                aria-label={`Tier ${tierIndex + 1}: ${item.suburb}`}
                style={{
                  display: "flex",
                  minWidth: 0,
                  flex: "1 1 0",
                  flexDirection: "column",
                  justifyContent: "center",
                  gap: 2,
                  overflow: "hidden",
                  boxSizing: "border-box",
                  padding: "6px 8px",
                  borderRadius: 6,
                  background: isUnpublished
                    ? "var(--color-neutral-50)"
                    : design.background[tierIndex],
                  color: isUnpublished ? "var(--color-neutral-700)" : design.color[tierIndex],
                  fontWeight: 500,
                  whiteSpace: "nowrap",
                }}
              >
                <span
                  style={{
                    overflow: "hidden",
                    fontSize: 12,
                    lineHeight: "18px",
                    textOverflow: "ellipsis",
                  }}
                >
                  {item.suburb}
                </span>
                <span
                  style={{
                    color: isUnpublished
                      ? "var(--color-neutral-700)"
                      : design.priceColor[tierIndex],
                    fontSize: 10,
                    lineHeight: "16px",
                  }}
                >
                  {formatCompactPrice(item.medianPrice)}
                </span>
              </div>
            );
          })}
        </div>
      ))}

      <div
        data-node-id="188:2612"
        data-name="CBD Row"
        style={{
          display: "flex",
          height: 28,
          flexShrink: 0,
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          overflow: "hidden",
          boxSizing: "border-box",
          padding: "6px 8px",
          border: "1px solid var(--color-neutral-50)",
          borderRadius: 4,
          background: "var(--color-surface)",
          color: "var(--color-text-muted)",
          lineHeight: "normal",
          whiteSpace: "nowrap",
        }}
      >
        <span
          style={{ color: "var(--color-neutral-700)", fontSize: 11, fontWeight: 500 }}
          data-node-id="188:2613"
        >
          {stateCode} State Median (Baseline)
          <span style={{ display: "none" }}>
            {capitalName} GPO · Baseline {capitalName} CBD (Reference Point)
            {propertyType === "units" && <img src="/icons/map-star.svg" width="14" height="14" alt="" />}
          </span>
        </span>
        <span
          style={{ color: "var(--color-text)", fontSize: 10, fontWeight: 500 }}
          data-node-id="188:2614"
        >
          {formatCompactPrice(stateMedianPrice ?? 1_240_000)}
        </span>
        <span
          style={{
            color:
              stateYoyChange == null || stateYoyChange >= 0
                ? "var(--color-secondary-900)"
                : "var(--color-danger-900)",
            fontSize: 10,
            fontWeight: 700,
          }}
          data-node-id="602:16667"
        >
          ▲ {stateYoyChange != null ? `${stateYoyChange > 0 ? "+" : ""}${stateYoyChange}%` : "+3.2%"} YoY
        </span>
      </div>
    </aside>
  );
}
