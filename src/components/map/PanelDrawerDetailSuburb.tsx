"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { PropertyType, SuburbLeaderboardItem } from "@/types/market";

export interface QuickInspectData {
  identity: {
    suburbName: string;
    stateName: string;
    postcode: string | null;
    areaSqkm: number | null;
  };
  marketProfile: {
    medianPrice: number | null;
    secondaryMedianPrice?: number | null;
    medianRent: number | null;
    grossYield: number | null;
    salesVolume: number | null;
    priceChange12mPct: number | null;
    dataStatus: string;
  };
  seifa: {
    irsadScore: number | null;
    irsadDecile: number | null;
    ierScore: number | null;
    ierDecile: number | null;
    ieoScore: number | null;
    ieoDecile: number | null;
  } | null;
  schools: {
    totalSchools: number;
    averageIcseaScore: number | null;
    nearestEliteSchool?: string | null;
  };
  disclaimer: string;
}

interface PanelDrawerDetailSuburbProps {
  suburb: SuburbLeaderboardItem;
  propertyType: PropertyType;
  details: QuickInspectData | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onPointerEnter?: () => void;
}

function formatCurrency(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatPercent(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

export const DECILE_DESCRIPTORS: Record<number, string> = {
  1: "Most Disadvantaged",
  2: "Highly Disadvantaged",
  3: "Moderately Disadvantaged",
  4: "Below Average",
  5: "Lower Median",
  6: "Upper Median",
  7: "Above Average",
  8: "Advantaged",
  9: "Highly Advantaged",
  10: "Most Advantaged",
};

export function getDecileDescriptor(
  decile: number,
  isUnits?: boolean,
): { label: string; color: string; trackColor: string } {
  const d = Math.min(10, Math.max(1, Math.round(decile || 1)));
  const label = DECILE_DESCRIPTORS[d] ?? "Most Advantaged";

  let color = "var(--color-success-900)";
  let trackColor = "var(--color-success-100)";

  if (d >= 1 && d <= 3) {
    color = "var(--color-danger-900)";
    trackColor = "var(--color-danger-100)";
  } else if (d >= 4 && d <= 5) {
    color = isUnits ? "var(--color-secondary-900)" : "var(--color-primary-900)";
    trackColor = isUnits ? "var(--color-secondary-100)" : "var(--color-primary-100)";
  } else {
    color = "var(--color-success-900)";
    trackColor = "var(--color-success-100)";
  }

  return { label, color, trackColor };
}

export const SEIFA_DECILE_SCALE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((decile) => ({
  decile,
  label: `Decile ${decile}`,
  description: DECILE_DESCRIPTORS[decile] ?? "",
}));

interface SeifaDecileTooltipProps {
  isUnits?: boolean;
  defaultOpen?: boolean;
}

export function SeifaDecileTooltip({
  isUnits,
  defaultOpen = false,
}: SeifaDecileTooltipProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [coords, setCoords] = useState<{
    top?: number;
    bottom?: number;
    right: number;
  } | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const tooltipId = useId();

  const updatePosition = useCallback(() => {
    if (!triggerRef.current || typeof window === "undefined") return;
    const rect = triggerRef.current.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;

    const estimatedHeight = 250;
    const right = Math.max(8, window.innerWidth - rect.right);
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;

    if (spaceBelow >= estimatedHeight) {
      setCoords({ top: rect.bottom + 6, right });
    } else if (spaceAbove >= estimatedHeight) {
      setCoords({ bottom: window.innerHeight - rect.top + 6, right });
    } else {
      setCoords({
        top: Math.max(12, window.innerHeight - estimatedHeight - 12),
        right,
      });
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    window.addEventListener("scroll", updatePosition, {
      capture: true,
      passive: true,
    });
    window.addEventListener("resize", updatePosition, { passive: true });
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("scroll", updatePosition, { capture: true });
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, updatePosition]);

  const tooltipNode = open ? (
    <div
      id={tooltipId}
      role="tooltip"
      data-testid="seifa-decile-tooltip"
      style={{
        position: coords ? "fixed" : "absolute",
        zIndex: "var(--z-tooltip, 700)",
        top: coords ? coords.top : "calc(100% + 6px)",
        bottom: coords ? coords.bottom : undefined,
        right: coords ? coords.right : 0,
        width: 262,
        maxWidth: "calc(100vw - 24px)",
        padding: "10px 12px",
        borderRadius: 10,
        border: "1px solid var(--color-border)",
        background: "var(--color-bg)",
        color: "var(--color-text)",
        boxShadow: "0 8px 24px rgba(0, 0, 0, 0.14)",
        fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
        fontSize: 11,
        lineHeight: "15px",
        textAlign: "left",
        pointerEvents: "none",
        boxSizing: "border-box",
      }}
    >
      <strong
        style={{
          display: "block",
          fontSize: 11,
          fontWeight: 700,
          color: isUnits
            ? "var(--color-secondary-900)"
            : "var(--color-primary-900)",
          marginBottom: 6,
          letterSpacing: "0.2px",
        }}
      >
        SEIFA Decile Scale (1–10)
      </strong>
      <ul
        style={{
          listStyle: "none",
          margin: 0,
          padding: 0,
          display: "flex",
          flexDirection: "column",
          gap: 3.5,
        }}
      >
        {SEIFA_DECILE_SCALE.map((item) => {
          const { color } = getDecileDescriptor(item.decile, isUnits);
          return (
            <li
              key={item.decile}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                fontSize: 10.5,
                lineHeight: "14px",
                color: "var(--color-text)",
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  background: color,
                  flexShrink: 0,
                }}
              />
              <span style={{ whiteSpace: "nowrap" }}>
                <strong style={{ fontWeight: 700, color }}>{item.label}:</strong>{" "}
                <span>{item.description}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  ) : null;

  return (
    <span
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label="SEIFA decile scale explanation"
        aria-describedby={open ? tooltipId : undefined}
        onMouseEnter={() => {
          updatePosition();
          setOpen(true);
        }}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => {
          updatePosition();
          setOpen(true);
        }}
        onBlur={() => setOpen(false)}
        onClick={() => {
          updatePosition();
          setOpen((prev) => !prev);
        }}
        style={{
          width: 18,
          height: 18,
          padding: 0,
          border: "none",
          borderRadius: "50%",
          background: "transparent",
          color: "var(--color-neutral-600, #646464)",
          cursor: "help",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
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
          <path d="M12 16v-4" />
          <path d="M12 8h.01" />
        </svg>
      </button>
      {tooltipNode &&
        (typeof document !== "undefined"
          ? createPortal(tooltipNode, document.body)
          : tooltipNode)}
    </span>
  );
}

interface SeifaDonutProps {
  label: string;
  score: number | null;
  decile: number | null;
  isUnits?: boolean;
  defaultColor?: string;
  defaultTrackColor?: string;
  dataNodeId: string;
}

function SeifaDonut({
  label,
  score,
  decile,
  isUnits,
  defaultColor,
  defaultTrackColor,
  dataNodeId,
}: SeifaDonutProps) {
  const size = 65;
  const displaySize = 62;
  const radius = 28.667;
  const strokeWidth = 7.67;
  const circumference = 2 * Math.PI * radius; // ≈ 180.12

  // When no data, show empty donut track + "—"
  const hasData = decile != null && score != null;
  const clampedDecile = hasData ? Math.min(10, Math.max(0, decile!)) : 0;
  const strokeDashoffset = hasData
    ? circumference - (clampedDecile / 10) * circumference
    : circumference; // empty arc

  const descriptorInfo = hasData ? getDecileDescriptor(decile!, isUnits) : { color: "transparent", trackColor: "var(--color-border, #E9E9E9)", label: "—" };
  const color = defaultColor ?? descriptorInfo.color;
  const trackColor = defaultTrackColor ?? descriptorInfo.trackColor;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 6,
        width: "100%",
      }}
    >
      <div
        data-node-id={dataNodeId}
        data-name="Donut Chart"
        style={{
          position: "relative",
          width: displaySize,
          height: displaySize,
          display: "grid",
          placeItems: "center",
          flexShrink: 0,
        }}
        title={hasData ? `${label}: Decile ${decile} (${score}) - ${descriptorInfo.label}` : `${label}: No data`}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          style={{ width: displaySize, height: displaySize, transform: "rotate(-90deg)" }}
          aria-hidden="true"
        >
          {/* Background track circle (Default) using 100 color token */}
          <circle
            data-node-id={`${dataNodeId};default`}
            data-name="Default"
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={trackColor}
            strokeWidth={strokeWidth}
          />
          {/* Progress circle (Presentase) using decile palette color */}
          <circle
            data-node-id={`${dataNodeId};presentase`}
            data-name="Presentase"
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={hasData ? color : "transparent"}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="butt"
          />
        </svg>
        <span
          style={{
            position: "absolute",
            fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
            fontSize: 14,
            fontWeight: 600,
            lineHeight: "18px",
            color: "var(--color-text)",
          }}
          data-node-id={`${dataNodeId};328:13367`}
        >
          {hasData ? decile : "—"}
        </span>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
        }}
      >
        <span
          style={{
            fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
            fontSize: 12,
            fontWeight: 600,
            lineHeight: "16px",
            letterSpacing: "0.6px",
            color: "var(--color-text)",
          }}
        >
          {label}
        </span>
        <span
          style={{
            fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
            fontSize: 10,
            fontWeight: 400,
            lineHeight: "15px",
            color: hasData ? color : "var(--color-text-muted, #909090)",
            whiteSpace: "nowrap",
          }}
        >
          {descriptorInfo.label}
        </span>
        {/* Hidden screen-reader info for decile text and score */}
        <span style={{ position: "absolute", opacity: 0, pointerEvents: "none", width: 1, height: 1, overflow: "hidden" }}>
          {hasData ? `Decile ${decile} (${score})` : "No data"}
        </span>
      </div>
    </div>
  );
}

const STATE_FULL_NAMES: Record<string, string> = {
  NSW: "New South Wales",
  VIC: "Victoria",
  QLD: "Queensland",
  WA: "Western Australia",
  SA: "South Australia",
  TAS: "Tasmania",
  ACT: "Australian Capital Territory",
  NT: "Northern Territory",
};

export function PanelDrawerDetailSuburb({
  suburb,
  propertyType,
  details,
  loading,
  error,
  onClose,
  onPointerEnter,
}: PanelDrawerDetailSuburbProps) {
  const market = details?.marketProfile;
  const identity = details?.identity;
  const seifa = details?.seifa;

  const suburbName = identity?.suburbName ?? suburb.suburb;
  const stateCode = suburb.state;
  const stateFullName =
    identity?.stateName ?? STATE_FULL_NAMES[stateCode] ?? "New South Wales";
  const sampleIdNumber = suburb.id ? suburb.id.replace(/\D/g, "") : "1028";
  const sampleId = `Sample ID ${stateCode}${sampleIdNumber || "1028"}`;

  const isUnits = propertyType === "units";

  // Primary median price: Prioritize suburb.medianPrice (exact value from leaderboard table for selected year & propertyType)
  const primaryMedianPrice =
    suburb.medianPrice !== null && suburb.medianPrice !== undefined
      ? suburb.medianPrice
      : (market?.medianPrice ?? null);

  // Secondary median price (opposite property type for the same period)
  // Show null (renders as "—") when no data is available
  const secondaryMedianPrice =
    (market?.secondaryMedianPrice !== null && market?.secondaryMedianPrice !== undefined)
      ? market.secondaryMedianPrice
      : null;

  const yoyChange =
    suburb.yoyChange !== null && suburb.yoyChange !== undefined
      ? suburb.yoyChange
      : (market?.priceChange12mPct ?? null);
  const salesVolume =
    suburb.volume !== null && suburb.volume !== undefined
      ? suburb.volume
      : (market?.salesVolume ?? null);
  const grossYield =
    suburb.grossYield !== null && suburb.grossYield !== undefined
      ? suburb.grossYield
      : (market?.grossYield ?? null);

  const irsadScore = seifa?.irsadScore ?? null;
  const irsadDecile = seifa?.irsadDecile ?? null;
  const ierScore = seifa?.ierScore ?? null;
  const ierDecile = seifa?.ierDecile ?? null;
  const ieoScore = seifa?.ieoScore ?? null;
  const ieoDecile = seifa?.ieoDecile ?? null;

  const averageIcsea = details?.schools.averageIcseaScore ?? null;
  const nearestEliteSchool = details?.schools.nearestEliteSchool ?? null;
  const disclaimerText =
    details?.disclaimer ??
    "Transaction data: State Valuer-General & ABS 2021. This data serves as a market indicator and does not constitute an official property valuation (non-statutory valuation).";

  const isNegativeYoY = yoyChange != null && yoyChange < 0;

  return (
    <aside
      onPointerEnter={onPointerEnter}
      data-node-id="328:13158"
      data-name="Quick-Inspect Suburb Drawer"
      style={{
        position: "absolute",
        top: 0,
        right: 0,
        width: 370,
        height: "100%",
        maxHeight: "100%",
        background: "var(--color-bg)",
        border: "none",
        borderLeft: "none",
        borderRadius: "0 10px 10px 0",
        padding: "10px 12px 10px",
        display: "flex",
        flexDirection: "column",
        gap: 11,
        overflowY: "auto",
        zIndex: 10,
        boxSizing: "border-box",
        boxShadow: "-4px 0 16px rgba(0, 0, 0, 0.08)",
      }}
      aria-label={`Quick inspect ${suburbName}`}
    >
      {/* 1. Header (Figma 328:13178) */}
      <header
        data-node-id="328:13178"
        data-name="Header"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 4,
          paddingBottom: 6,
          borderBottom: "none",
          width: "100%",
          flexShrink: 0,
        }}
      >
        <div
          data-node-id="328:13177"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <h3
            data-node-id="328:13159"
            style={{
              margin: 0,
              fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
              fontSize: 16,
              fontWeight: 700,
              lineHeight: "24px",
              color: "var(--color-text)",
              width: 280,
              wordBreak: "break-word",
            }}
          >
            {suburbName}
          </h3>
          <div
            data-node-id="328:13166"
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              border: "1px solid var(--color-border)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
              overflow: "hidden",
            }}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close quick inspect"
              data-node-id="328:13167"
              data-name="Icon / x"
              style={{
                width: 28,
                height: 28,
                border: "none",
                background: "transparent",
                cursor: "pointer",
                padding: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="var(--color-text)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        {/* 3 Pills: Full State Name, State Code, Sample ID (Figma 328:13176) */}
        <div
          data-node-id="328:13176"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 4,
            flexWrap: "wrap",
          }}
        >
          <div
            data-node-id="328:13160"
            style={{
              background: isUnits ? "var(--color-secondary-50)" : "var(--color-primary-50)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "3px 10px",
              borderRadius: 10,
              flexShrink: 0,
            }}
          >
            <span
              data-node-id="328:13161"
              style={{
                fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                fontSize: 10,
                fontWeight: 500,
                lineHeight: "16px",
                color: isUnits ? "var(--color-secondary-900)" : "var(--color-primary-900)",
                whiteSpace: "nowrap",
              }}
            >
              {stateFullName}
            </span>
          </div>

          <div
            data-node-id="328:13172"
            style={{
              background: isUnits ? "var(--color-secondary-50)" : "var(--color-primary-50)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "3px 10px",
              borderRadius: 10,
              flexShrink: 0,
            }}
          >
            <span
              data-node-id="328:13173"
              style={{
                fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                fontSize: 10,
                fontWeight: 500,
                lineHeight: "16px",
                color: isUnits ? "var(--color-secondary-900)" : "var(--color-primary-900)",
                whiteSpace: "nowrap",
              }}
            >
              {stateCode}
            </span>
          </div>

          <div
            data-node-id="328:13174"
            style={{
              background: isUnits ? "var(--color-primary-50)" : "var(--color-secondary-50)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "3px 10px",
              borderRadius: 10,
              flexShrink: 0,
            }}
          >
            <span
              data-node-id="328:13175"
              style={{
                fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                fontSize: 10,
                fontWeight: 500,
                lineHeight: "16px",
                color: isUnits ? "var(--color-primary-900)" : "var(--color-secondary-900)",
                whiteSpace: "nowrap",
              }}
            >
              {sampleId}
            </span>
          </div>
        </div>
      </header>

      {loading && (
        <p role="status" style={{ margin: 0, color: "var(--color-text-muted)", fontSize: 12, lineHeight: "18px" }}>
          Loading suburb profile…
        </p>
      )}
      {error && (
        <p role="alert" style={{ margin: 0, color: "var(--color-danger-900)", fontSize: 12, lineHeight: "18px" }}>
          {error}
        </p>
      )}

      {/* 2. Market Liquidity Section (Figma 328:13199) */}
      <section
        data-node-id="328:13199"
        data-name="Market Liquidity"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 8,
          paddingBottom: 10,
          borderBottom: "1px solid var(--color-border)",
          width: "100%",
          flexShrink: 0,
        }}
      >
        <div
          data-node-id="328:13198"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 4,
            width: "100%",
          }}
        >
          <span
            data-node-id="328:13179"
            style={{
              fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
              fontSize: 12,
              fontWeight: 600,
              lineHeight: "16px",
              letterSpacing: "0.6px",
              color: "var(--color-text)",
              textTransform: "uppercase",
            }}
          >
            Market liquidity
          </span>

          <div
            data-node-id="328:13189"
            style={{
              display: "flex",
              gap: 12,
              alignItems: "flex-end",
            }}
          >
            <div
              data-node-id="328:13182"
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
              }}
            >
              <span
                data-node-id="328:13180"
                style={{
                  fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                  fontSize: 12,
                  fontWeight: 400,
                  lineHeight: "16px",
                  color: "var(--color-text)",
                }}
              >
                {isUnits ? "Median Unit" : "Median House"}
              </span>
              <span
                data-node-id="328:13181"
                style={{
                  fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                  fontSize: 20,
                  fontWeight: 700,
                  lineHeight: "1.2",
                  color: "var(--color-text)",
                  whiteSpace: "nowrap",
                }}
              >
                {formatCurrency(primaryMedianPrice)}
              </span>
            </div>

            <div
              data-node-id="328:13188"
              style={{
                background: isNegativeYoY
                  ? "var(--color-danger-50, #F8E8E8)"
                  : "var(--color-secondary-50, #E6F0ED)",
                display: "flex",
                alignItems: "center",
                gap: 2,
                padding: "3px 10px",
                borderRadius: 10,
                flexShrink: 0,
              }}
            >
              <span
                data-node-id="328:13186"
                data-name="Icon / trending-down"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 15,
                  height: 15,
                  color: isNegativeYoY
                    ? "var(--color-danger-900, #B91C1C)"
                    : "var(--color-secondary-900, #01684B)",
                }}
                aria-hidden="true"
              >
                {isNegativeYoY ? (
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="23 18 13.5 8.5 8.5 13.5 1 6" />
                    <polyline points="17 18 23 18 23 12" />
                  </svg>
                ) : (
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                    <polyline points="17 6 23 6 23 12" />
                  </svg>
                )}
              </span>
              <span
                data-node-id="328:13183"
                style={{
                  fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                  fontSize: 12,
                  fontWeight: 600,
                  lineHeight: "16px",
                  letterSpacing: "0.5px",
                  color: isNegativeYoY
                    ? "var(--color-danger-900, #B91C1C)"
                    : "var(--color-secondary-900, #01684B)",
                  whiteSpace: "nowrap",
                }}
              >
                {formatPercent(yoyChange)}
              </span>
            </div>
          </div>
        </div>

        {/* Secondary Median Box (Figma 328:13190) */}
        <div
          data-node-id="328:13190"
          style={{
            background: isUnits ? "var(--color-secondary-50)" : "var(--color-primary-50)",
            padding: "9px 12px",
            borderRadius: 10,
            overflow: "hidden",
            width: "100%",
            boxSizing: "border-box",
          }}
        >
          <div
            data-node-id="328:13196"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
            }}
          >
            <div
              data-node-id="328:13194"
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <span
                data-node-id="328:13191"
                data-name="Icon / house"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 18,
                  height: 18,
                  color: isUnits ? "var(--color-secondary-900)" : "var(--color-primary-900)",
                }}
                aria-hidden="true"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
              </span>
              <span
                data-node-id="328:13193"
                style={{
                  fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                  fontSize: 12,
                  fontWeight: 500,
                  lineHeight: "18px",
                  color: "var(--color-neutral-700, #4D4D4D)",
                  whiteSpace: "nowrap",
                }}
              >
                {isUnits ? "Median House" : "Median Unit"}
              </span>
            </div>
            <span
              data-node-id="328:13195"
              style={{
                fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                fontSize: 12,
                fontWeight: 700,
                lineHeight: "18px",
                color: "var(--color-text)",
                whiteSpace: "nowrap",
              }}
            >
              {formatCurrency(secondaryMedianPrice)}
            </span>
          </div>
        </div>
      </section>

      {/* 3. 3 Stat Cards Row (Figma 328:13249) */}
      <section
        data-node-id="328:13249"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: 8,
          width: "100%",
          flexShrink: 0,
        }}
      >
        {/* Card 1: Sales volume */}
        <div
          data-node-id="328:13200"
          style={{
            background: "var(--color-bg)",
            border: "1px solid var(--color-border)",
            borderRadius: 10,
            padding: "5px 7px",
            height: 64,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            boxSizing: "border-box",
            overflow: "hidden",
          }}
        >
          <div data-node-id="328:13243" style={{ display: "flex", flexDirection: "column", width: "100%" }}>
            <span
              data-node-id="328:13201"
              style={{
                fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                fontSize: 9.5,
                fontWeight: 500,
                lineHeight: "15px",
                letterSpacing: "-0.02em",
                color: "var(--color-neutral-700, #4D4D4D)",
                whiteSpace: "nowrap",
              }}
            >
              Sales volume
            </span>
            <span
              data-node-id="328:13241"
              style={{
                fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                fontSize: 16,
                fontWeight: 700,
                lineHeight: "20px",
                color: "var(--color-text)",
              }}
            >
              {salesVolume != null ? salesVolume : "—"}
            </span>
            <span
              data-node-id="328:13242"
              style={{
                fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                fontSize: 10,
                fontWeight: 500,
                lineHeight: "15px",
                color: "var(--color-success-900, #15803D)",
                whiteSpace: "nowrap",
              }}
            >
              Normal rolling
            </span>
          </div>
        </div>

        {/* Card 2: Gross rental yield */}
        <div
          data-node-id="328:13244"
          style={{
            background: "var(--color-bg)",
            border: "1px solid var(--color-border)",
            borderRadius: 10,
            padding: "5px 7px",
            height: 64,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            boxSizing: "border-box",
            overflow: "hidden",
          }}
        >
          <div data-node-id="328:13245" style={{ display: "flex", flexDirection: "column", width: "100%" }}>
            <span
              data-node-id="328:13246"
              style={{
                fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                fontSize: 9.5,
                fontWeight: 500,
                lineHeight: "15px",
                letterSpacing: "-0.02em",
                color: "var(--color-neutral-700, #4D4D4D)",
                whiteSpace: "nowrap",
              }}
            >
              Gross rental yield
            </span>
            <span
              data-node-id="328:13247"
              style={{
                fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                fontSize: 16,
                fontWeight: 700,
                lineHeight: "20px",
                color: "var(--color-text)",
              }}
            >
              {grossYield != null ? `${grossYield}%` : "—"}
            </span>
            <span
              data-node-id="328:13248"
              style={{
                fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                fontSize: 10,
                fontWeight: 400,
                lineHeight: "15px",
                color: "var(--color-text)",
                whiteSpace: "nowrap",
              }}
            >
              Houses Weekly
            </span>
          </div>
        </div>

        {/* Card 3: YoY */}
        <div
          data-node-id="328:13250"
          style={{
            background: "var(--color-bg)",
            border: "1px solid var(--color-border)",
            borderRadius: 10,
            padding: "5px 7px",
            height: 64,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            boxSizing: "border-box",
            overflow: "hidden",
          }}
        >
          <div data-node-id="328:13251" style={{ display: "flex", flexDirection: "column", width: "100%" }}>
            <span
              data-node-id="328:13252"
              style={{
                fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                fontSize: 9.5,
                fontWeight: 500,
                lineHeight: "15px",
                letterSpacing: "-0.02em",
                color: "var(--color-neutral-700, #4D4D4D)",
                whiteSpace: "nowrap",
              }}
            >
              YoY (houses)
            </span>
            <span
              data-node-id="328:13253"
              style={{
                fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                fontSize: 16,
                fontWeight: 700,
                lineHeight: "20px",
                color: isNegativeYoY
                  ? "var(--color-danger-900, #B91C1C)"
                  : "var(--color-secondary-900, #01684B)",
              }}
            >
              {formatPercent(yoyChange)}
            </span>
            <span
              data-node-id="328:13254"
              style={{
                fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                fontSize: 10,
                fontWeight: 400,
                lineHeight: "15px",
                color: "var(--color-text)",
                whiteSpace: "nowrap",
              }}
            >
              Normal rolling
            </span>
          </div>
        </div>
      </section>

      {/* 4. Socio Economic Profile Box (Figma 328:13255) */}
      <section
        data-node-id="328:13255"
        style={{
          border: "1px solid var(--color-border)",
          borderRadius: 10,
          padding: "10px 12px 10px",
          background: "var(--color-bg)",
          width: "100%",
          boxSizing: "border-box",
          flexShrink: 0,
        }}
      >
        <div data-node-id="328:13405" style={{ display: "flex", flexDirection: "column", gap: 6, width: "100%" }}>
          <div
            data-node-id="328:13267"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
              gap: 6,
            }}
          >
            <div data-node-id="328:13264" style={{ display: "flex", gap: 6, alignItems: "center", minWidth: 0 }}>
              <span
                data-node-id="328:13258"
                data-name="Icon / chart-no-axes-combined"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 18,
                  height: 18,
                  color: isUnits ? "var(--color-secondary-900)" : "var(--color-primary-900)",
                  flexShrink: 0,
                }}
                aria-hidden="true"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 20 20"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M9.375 17.5V13.3333C9.375 12.9882 9.65482 12.7083 10 12.7083C10.3452 12.7083 10.625 12.9882 10.625 13.3333V17.5C10.625 17.8452 10.3452 18.125 10 18.125C9.65482 18.125 9.375 17.8452 9.375 17.5Z"
                    fill="currentColor"
                  />
                  <path
                    d="M12.7083 17.5V11.6667C12.7083 11.3215 12.9882 11.0417 13.3333 11.0417C13.6785 11.0417 13.9583 11.3215 13.9583 11.6667V17.5C13.9583 17.8452 13.6785 18.125 13.3333 18.125C12.9882 18.125 12.7083 17.8452 12.7083 17.5Z"
                    fill="currentColor"
                  />
                  <path
                    d="M16.0417 17.5V8.33333C16.0417 7.98816 16.3215 7.70833 16.6667 7.70833C17.0118 7.70833 17.2917 7.98816 17.2917 8.33333V17.5C17.2917 17.8452 17.0118 18.125 16.6667 18.125C16.3215 18.125 16.0417 17.8452 16.0417 17.5Z"
                    fill="currentColor"
                  />
                  <path
                    d="M17.8914 2.05811C18.1355 1.81403 18.5311 1.81403 18.7752 2.05811C19.0193 2.30218 19.0193 2.69782 18.7752 2.94189L11.5706 10.1473L11.5698 10.1465C11.4733 10.2431 11.3591 10.3203 11.2329 10.3727C11.1064 10.4252 10.9703 10.4525 10.8333 10.4525C10.6963 10.4525 10.5603 10.4252 10.4338 10.3727C10.3074 10.3202 10.1927 10.2433 10.096 10.1465L7.5 7.55127L2.10856 12.9419C1.86448 13.1859 1.46883 13.186 1.22477 12.9419C0.980724 12.6978 0.980709 12.3022 1.22477 12.0581L6.76432 6.51937L6.84001 6.4502C7.02536 6.29834 7.2591 6.21501 7.50081 6.21501L7.60335 6.21989C7.84161 6.24354 8.06561 6.3487 8.23649 6.51937L10.8333 9.1154L17.8914 2.05811Z"
                    fill="currentColor"
                  />
                  <path
                    d="M2.70833 17.5V15C2.70833 14.6548 2.98816 14.375 3.33333 14.375C3.67851 14.375 3.95833 14.6548 3.95833 15V17.5C3.95833 17.8452 3.67851 18.125 3.33333 18.125C2.98816 18.125 2.70833 17.8452 2.70833 17.5Z"
                    fill="currentColor"
                  />
                  <path
                    d="M6.04167 17.5V11.6667C6.04167 11.3215 6.32149 11.0417 6.66667 11.0417C7.01184 11.0417 7.29167 11.3215 7.29167 11.6667V17.5C7.29167 17.8452 7.01184 18.125 6.66667 18.125C6.32149 18.125 6.04167 17.8452 6.04167 17.5Z"
                    fill="currentColor"
                  />
                </svg>
              </span>
              <span
                data-node-id="328:13263"
                style={{
                  fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                  fontSize: 11.5,
                  fontWeight: 600,
                  lineHeight: "16px",
                  letterSpacing: "0.4px",
                  color: "var(--color-neutral-600, #646464)",
                  textTransform: "uppercase",
                  whiteSpace: "nowrap",
                }}
              >
                Socio economic profile
              </span>
            </div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
              <div
                data-node-id="328:13266"
                style={{
                  background: isUnits ? "var(--color-secondary-50)" : "var(--color-primary-50)",
                  padding: "3px 8px",
                  borderRadius: 8,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <span
                  data-node-id="328:13265"
                  style={{
                    fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                    fontSize: 10,
                    fontWeight: 600,
                    lineHeight: "15px",
                    color: isUnits ? "var(--color-secondary-900)" : "var(--color-primary-900)",
                    whiteSpace: "nowrap",
                  }}
                >
                  SEIFA 2021
                </span>
              </div>
              <SeifaDecileTooltip isUnits={isUnits} />
            </div>
          </div>

          {/* 3 Donut Charts */}
          <div
            data-node-id="328:13404"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
              gap: 8,
              justifyItems: "center",
              paddingTop: 4,
              width: "100%",
            }}
          >
            <SeifaDonut
              label="IRSAD"
              score={irsadScore}
              decile={irsadDecile}
              isUnits={isUnits}
              dataNodeId="328:13378"
            />
            <SeifaDonut
              label="IER"
              score={ierScore}
              decile={ierDecile}
              isUnits={isUnits}
              dataNodeId="328:13382"
            />
            <SeifaDonut
              label="IEO"
              score={ieoScore}
              decile={ieoDecile}
              isUnits={isUnits}
              dataNodeId="328:13386"
            />
          </div>
        </div>
      </section>

      {/* 5. Community and Education (Figma 328:13408) */}
      <section
        data-node-id="328:13408"
        data-name="Community and education"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: 10,
          width: "100%",
          flexShrink: 0,
        }}
      >
        {/* Card 1: Catchment (Figma 328:13406) */}
        <div
          data-node-id="328:13406"
          style={{
            background: isUnits ? "var(--color-secondary-50)" : "var(--color-primary-50)",
            borderRadius: 10,
            padding: "9px 10px",
            display: "flex",
            flexDirection: "column",
            gap: 6,
            boxSizing: "border-box",
            overflow: "hidden",
          }}
        >
          <div
            data-node-id="328:13415"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
            }}
          >
            <div
              data-node-id="328:13413"
              style={{
                width: 26,
                height: 26,
                borderRadius: 8,
                background: "var(--color-bg)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <span
                data-node-id="328:13411"
                data-name="Icon / graduation-cap"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 15,
                  height: 15,
                  color: isUnits ? "var(--color-secondary-900)" : "var(--color-primary-900)",
                }}
                aria-hidden="true"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                  <path d="M6 12v5c3 3 9 3 12 0v-5" />
                </svg>
              </span>
            </div>
            <span
              data-node-id="328:13414"
              style={{
                fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                fontSize: 12,
                fontWeight: 400,
                lineHeight: "16px",
                color: "var(--color-neutral-800, #373737)",
              }}
            >
              Catchment
            </span>
          </div>
          <div data-node-id="328:13418" style={{ display: "flex", flexDirection: "column", gap: 2, width: "100%" }}>
            <span
              data-node-id="328:13416"
              style={{
                fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                fontSize: 10,
                fontWeight: 400,
                lineHeight: "14px",
                color: "var(--color-text)",
              }}
            >
              AVG school ICSEA (catchment)
            </span>
            <span
              data-node-id="328:13417"
              style={{
                fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                fontSize: 17,
                fontWeight: 700,
                lineHeight: "24px",
                color: "var(--color-text)",
              }}
            >
              {averageIcsea != null ? averageIcsea : "—"}
            </span>
          </div>
        </div>

        {/* Card 2: Radius (Figma 328:13407) */}
        <div
          data-node-id="328:13407"
          style={{
            background: isUnits ? "var(--color-secondary-50)" : "var(--color-primary-50)",
            borderRadius: 10,
            padding: "9px 10px",
            display: "flex",
            flexDirection: "column",
            gap: 6,
            boxSizing: "border-box",
            overflow: "hidden",
          }}
        >
          <div
            data-node-id="328:13421"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
            }}
          >
            <div
              data-node-id="328:13422"
              style={{
                width: 26,
                height: 26,
                borderRadius: 8,
                background: "var(--color-bg)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <span
                data-node-id="328:13423"
                data-name="Icon / map-pin"
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 15,
                  height: 15,
                  color: isUnits ? "var(--color-secondary-900)" : "var(--color-primary-900)",
                }}
                aria-hidden="true"
              >
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
              </span>
            </div>
            <span
              data-node-id="328:13424"
              style={{
                fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                fontSize: 12,
                fontWeight: 400,
                lineHeight: "16px",
                color: "var(--color-neutral-800, #373737)",
              }}
            >
              Radius
            </span>
          </div>
          <div data-node-id="328:13425" style={{ display: "flex", flexDirection: "column", gap: 2, width: "100%" }}>
            <span
              data-node-id="328:13426"
              style={{
                fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                fontSize: 10,
                fontWeight: 400,
                lineHeight: "14px",
                color: "var(--color-text)",
              }}
            >
              Nearest elite school
            </span>
            <span
              data-node-id="328:13427"
              style={{
                fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
                fontSize: 17,
                fontWeight: 700,
                lineHeight: "24px",
                color: "var(--color-text)",
              }}
            >
              {nearestEliteSchool != null ? nearestEliteSchool : "—"}
            </span>
          </div>
        </div>
      </section>

      {/* 6. Disclaimer Banner (Figma 328:13440) */}
      <div
        data-node-id="328:13440"
        style={{
          border: "1px solid var(--color-border)",
          borderRadius: 12,
          padding: "7px 10px",
          background: "var(--color-bg)",
          width: "100%",
          boxSizing: "border-box",
          marginTop: "auto",
          flexShrink: 0,
        }}
      >
        <div
          data-node-id="328:13439"
          style={{
            display: "flex",
            gap: 5,
            alignItems: "flex-start",
            width: "100%",
          }}
        >
          <span
            data-node-id="328:13437"
            data-name="Icon / circle-alert"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 16,
              height: 16,
              color: "var(--color-neutral-600, #646464)",
              flexShrink: 0,
              marginTop: 1,
            }}
            aria-hidden="true"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </span>
          <p
            data-node-id="328:13433"
            style={{
              margin: 0,
              flex: 1,
              fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
              fontSize: 9.5,
              fontWeight: 400,
              lineHeight: "14px",
              color: "var(--color-neutral-600, #646464)",
              textAlign: "justify",
            }}
          >
            {disclaimerText}
          </p>
        </div>
      </div>
    </aside>
  );
}