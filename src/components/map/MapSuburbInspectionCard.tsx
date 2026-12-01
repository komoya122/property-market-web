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
  onClose?: () => void;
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

function formatPercent(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

function SparklinePreview({
  yoyChange,
  accentColor,
}: {
  yoyChange: number | null;
  accentColor: string;
}) {
  const isNegative = yoyChange != null && yoyChange < 0;
  const strokeColor = isNegative ? "var(--color-danger-900)" : accentColor;
  const linePath = isNegative
    ? "M 2 14 C 48 12, 82 22, 130 28 C 178 34, 218 44, 268 48"
    : "M 2 48 C 36 38, 62 46, 98 38 C 148 26, 206 10, 246 8 C 256 8, 263 11, 268 13";
  const areaPath = `${linePath} L 268 58 L 2 58 Z`;
  const gradientId = isNegative ? "suburb-spark-neg" : "suburb-spark-pos";

  return (
    <div
      data-node-id="870:39021"
      data-name="Price Trend Sparkline"
      style={{
        width: "100%",
        paddingTop: 4,
      }}
    >
      <svg
        width="100%"
        height="60"
        viewBox="0 0 270 60"
        fill="none"
        preserveAspectRatio="none"
        aria-hidden="true"
        style={{ display: "block" }}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.22" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill={`url(#${gradientId})`} />
        <path
          d={linePath}
          stroke={strokeColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function MapSuburbInspectionCard({
  item,
  postcode,
  propertyType,
  left,
  top,
  suburbLevel = false,
  onOpenDetails,
  onClose,
  onPointerEnter,
}: MapSuburbInspectionCardProps) {
  const accentColor =
    propertyType === "units" ? "var(--color-secondary-900)" : "var(--color-primary-900)";
  const stateLabel = postcode ? `${item.state} ${postcode}` : item.state;
  const isCoogee = item.suburb.toLowerCase() === "coogee";
  const regionLabel = isCoogee ? "Eastern Suburbs" : null;
  const locationParts = [
    suburbLevel
      ? `${item.state} ${postcode ?? (isCoogee ? "2034" : "")}${regionLabel ? ` · ${regionLabel}` : ""}`.trim()
      : stateLabel,
    item.rank > 0 ? `Rank #${item.rank}` : null,
  ].filter(Boolean);
  const subtitleLabel = locationParts.join(" · ");

  const isNegative = item.yoyChange != null && item.yoyChange < 0;
  const isPositive = item.yoyChange != null && item.yoyChange > 0;
  const changeColor = isNegative
    ? "var(--color-danger-900)"
    : isPositive
      ? "var(--color-success-900)"
      : "var(--color-text-muted)";

  const isNotPublished = item.dataStatus === "not_published";
  const qualityPillBg = isNotPublished
    ? "var(--color-surface-subtle, #f6f6f7)"
    : "var(--color-success-50, #e8f2ec)";
  const qualityPillColor = isNotPublished
    ? "var(--color-neutral-500)"
    : "var(--color-success-900)";
  const qualityPillText = isNotPublished ? "Limited data" : "High quality";

  return (
    <div
      role="region"
      aria-label={`Suburb detail card for ${item.suburb}`}
      onPointerEnter={onPointerEnter}
      data-node-id="870:38988"
      data-name="detail"
      style={{
        position: "absolute",
        zIndex: 5,
        left,
        top,
        display: "flex",
        width: 312,
        flexDirection: "column",
        gap: 16,
        boxSizing: "border-box",
        padding: 21,
        border: "1px solid var(--color-neutral-50)",
        borderRadius: 16,
        background: "var(--color-bg)",
        boxShadow: "0px 8px 14px rgba(33, 33, 33, 0.08)",
        color: "var(--color-neutral-900)",
        fontFamily: "var(--font-body), sans-serif",
        textAlign: "left",
      }}
    >
      {/* Header */}
      <div
        data-node-id="870:38989"
        data-name="Header"
        style={{
          display: "flex",
          width: "100%",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 12,
        }}
      >
        <div
          data-node-id="870:38990"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 4,
            minWidth: 0,
            flex: 1,
          }}
        >
          <h3
            data-node-id="870:38992"
            style={{
              margin: 0,
              fontSize: 20,
              fontWeight: 700,
              lineHeight: 1.3,
              color: "var(--color-neutral-900)",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
            title={item.suburb}
          >
            {item.suburb}
          </h3>
          <p
            data-node-id="870:38994"
            style={{
              margin: 0,
              fontSize: 12,
              fontWeight: 500,
              lineHeight: "18px",
              color: "var(--color-neutral-500)",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {subtitleLabel}
          </p>
        </div>

        {onClose && (
          <button
            type="button"
            aria-label={`Close ${item.suburb} detail`}
            onClick={onClose}
            data-node-id="870:38995"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 4,
              borderRadius: 8,
              border: "none",
              background: "var(--color-neutral-50)",
              color: "var(--color-neutral-700, #4a4a4a)",
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M18 6L6 18" />
              <path d="M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Metric Tiles: Median, YoY, IRSAD */}
      <div
        data-node-id="870:38997"
        data-name="Metric Tiles"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: 12,
          width: "100%",
        }}
      >
        <div
          data-node-id="870:38998"
          style={{
            background: "var(--color-surface-subtle, #f6f6f7)",
            borderRadius: 10,
            padding: "12px 14px",
            display: "flex",
            flexDirection: "column",
            gap: 4,
          }}
        >
          <span
            style={{
              fontSize: 12,
              fontWeight: 500,
              lineHeight: "18px",
              color: "var(--color-neutral-500)",
            }}
          >
            Median
          </span>
          <strong
            style={{
              fontSize: 18,
              fontWeight: 700,
              lineHeight: 1.3,
              color: "var(--color-neutral-900)",
              fontVariantNumeric: "tabular-nums",
              whiteSpace: "nowrap",
            }}
          >
            {formatCurrency(item.medianPrice)}
          </strong>
        </div>

        <div
          data-node-id="870:39003"
          style={{
            background: "var(--color-surface-subtle, #f6f6f7)",
            borderRadius: 10,
            padding: "12px 14px",
            display: "flex",
            flexDirection: "column",
            gap: 4,
          }}
        >
          <span
            style={{
              fontSize: 12,
              fontWeight: 500,
              lineHeight: "18px",
              color: "var(--color-neutral-500)",
            }}
          >
            YoY
          </span>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              fontSize: 18,
              fontWeight: 700,
              lineHeight: 1.3,
              color: changeColor,
              fontVariantNumeric: "tabular-nums",
              whiteSpace: "nowrap",
            }}
          >
            {isPositive && (
              <span aria-hidden="true" style={{ fontSize: 11 }}>
                ▲
              </span>
            )}
            {isNegative && (
              <span aria-hidden="true" style={{ fontSize: 11 }}>
                ▼
              </span>
            )}
            <span>{formatPercent(item.yoyChange)}</span>
          </div>
        </div>

        <div
          data-node-id="870:39011"
          style={{
            gridColumn: "1 / -1",
            background: "var(--color-surface-subtle, #f6f6f7)",
            borderRadius: 10,
            padding: "12px 14px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <span
            style={{
              fontSize: 12,
              fontWeight: 500,
              lineHeight: "18px",
              color: "var(--color-neutral-500)",
            }}
          >
            IRSAD
          </span>
          <strong
            style={{
              fontSize: 18,
              fontWeight: 700,
              lineHeight: 1.3,
              color: "var(--color-neutral-900)",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {item.seifaDecile != null ? `Decile ${item.seifaDecile} / 10` : "—"}
          </strong>
        </div>
      </div>

      <SparklinePreview yoyChange={item.yoyChange} accentColor={accentColor} />

      {/* Data Quality Pill */}
      <div data-node-id="870:39025" style={{ display: "flex", alignItems: "center" }}>
        <div
          data-node-id="870:39026"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "4px 12px",
            borderRadius: 9999,
            background: qualityPillBg,
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: 8,
              height: 8,
              borderRadius: 9999,
              background: qualityPillColor,
              flexShrink: 0,
            }}
          />
          <span
            style={{
              fontSize: 12,
              fontWeight: 500,
              lineHeight: "18px",
              color: qualityPillColor,
              whiteSpace: "nowrap",
            }}
          >
            {qualityPillText}
          </span>
        </div>
      </div>

      {/* Primary CTA Button */}
      <button
        type="button"
        aria-label={`View Suburb Profile for ${item.suburb}`}
        onClick={onOpenDetails}
        data-node-id="870:39030"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          width: "100%",
          minHeight: 36,
          padding: "8px 16px",
          borderRadius: 8,
          border: "none",
          background: accentColor,
          color: "#fafafa",
          fontFamily: "var(--font-body), sans-serif",
          fontSize: 14,
          fontWeight: 500,
          lineHeight: "20px",
          cursor: "pointer",
        }}
      >
        <span>View Suburb Profile</span>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M9 18l6-6-6-6" />
        </svg>
      </button>
    </div>
  );
}
