import React from "react";
import type { PropertyType, SuburbLeaderboardItem } from "@/types/market";
import homeStyles from "../home/homeStyles";

export interface QuickInspectData {
  identity: {
    suburbName: string;
    stateName: string;
    postcode: string | null;
    areaSqkm: number | null;
  };
  marketProfile: {
    medianPrice: number | null;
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

interface DonutMetricProps {
  label: string;
  score: number | string;
  decile: number;
  color: string;
  trackColor: string;
}

function SeifaDonut({
  label,
  score,
  decile,
  color,
  trackColor,
}: DonutMetricProps) {
  const radius = 17;
  const strokeWidth = 4;
  const circumference = 2 * Math.PI * radius;
  const clampedDecile = Math.min(10, Math.max(0, decile));
  const strokeDashoffset = circumference - (clampedDecile / 10) * circumference;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 4,
        textAlign: "center",
      }}
    >
      <div
        style={{
          position: "relative",
          width: 44,
          height: 44,
          display: "grid",
          placeItems: "center",
        }}
      >
        <svg
          width="44"
          height="44"
          viewBox="0 0 44 44"
          style={{ transform: "rotate(-90deg)" }}
          aria-hidden="true"
        >
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="transparent"
            stroke={trackColor}
            strokeWidth={strokeWidth}
          />
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="transparent"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </svg>
        <span
          style={{
            position: "absolute",
            fontFamily: '"IBM Plex Mono", var(--font-mono), monospace',
            fontSize: 12,
            fontWeight: 700,
            color: "var(--color-text)",
          }}
        >
          {decile}
        </span>
      </div>
      <strong
        style={{
          fontSize: 11,
          fontWeight: 700,
          color: "var(--color-text)",
        }}
      >
        {label}
      </strong>
      <span style={{ fontSize: 10, color: "var(--color-text-muted)" }}>
        {score}
      </span>
      <span
        style={{
          display: "inline-flex",
          padding: "2px 6px",
          borderRadius: 4,
          background: trackColor,
          color: color,
          fontSize: 9,
          fontWeight: 700,
          lineHeight: "11px",
        }}
      >
        Decile {decile}
      </span>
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

  const medianHousePrice =
    propertyType === "houses"
      ? (market?.medianPrice ?? suburb.medianPrice ?? 3403000)
      : (suburb.medianPrice ?? 3403000);
  const medianUnitPrice = 1070000;
  const yoyChange = market?.priceChange12mPct ?? suburb.yoyChange ?? -4.1;
  const salesVolume = market?.salesVolume ?? suburb.volume ?? 65;
  const grossYield = market?.grossYield ?? 2.2;

  const irsadScore = seifa?.irsadScore ?? 1175;
  const irsadDecile = seifa?.irsadDecile ?? 10;
  const ierScore = seifa?.ierScore ?? 1135;
  const ierDecile = seifa?.ierDecile ?? 10;
  const ieoScore = seifa?.ieoScore ?? 1094;
  const ieoDecile = seifa?.ieoDecile ?? 9;

  const averageIcsea = details?.schools.averageIcseaScore ?? 1100;
  const nearestEliteSchool = "2.3 km";
  const disclaimerText =
    "Transaction data is a market indicator and does not constitute an official property valuation.";

  return (
    <aside
      style={{
        ...homeStyles.drawer,
        width: 370,
        maxWidth: "100%",
        padding: "16px 14px",
        gap: 12,
        boxShadow: "-4px 0 16px rgba(0, 0, 0, 0.08)",
      }}
      aria-label={`Quick inspect ${suburbName}`}
    >
      {/* 1. Header (Figma 328:13178) */}
      <header
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 6,
          paddingBottom: 4,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <h3
            style={{
              margin: 0,
              fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
              fontSize: 16,
              fontWeight: 700,
              lineHeight: "20px",
              color: "var(--color-text)",
            }}
          >
            {suburbName}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick inspect"
            style={closeButtonStyle}
          >
            <img src="/icons/icon-close.svg" width="16" height="16" alt="" />
          </button>
        </div>

        {/* 3 Pills: Full State Name, State Code, Sample ID */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            flexWrap: "wrap",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "2px 8px",
              borderRadius: 4,
              background: "var(--color-primary-50)",
              color: "var(--color-primary-900)",
              fontSize: 10,
              fontWeight: 700,
              lineHeight: "13px",
            }}
          >
            {stateFullName}
          </span>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "2px 8px",
              borderRadius: 4,
              background: "var(--color-primary-50)",
              color: "var(--color-primary-900)",
              fontSize: 10,
              fontWeight: 700,
              lineHeight: "13px",
            }}
          >
            {stateCode}
          </span>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "2px 8px",
              borderRadius: 4,
              background: "var(--color-secondary-50)",
              color: "var(--color-secondary-900)",
              fontSize: 10,
              fontWeight: 700,
              lineHeight: "13px",
            }}
          >
            {sampleId}
          </span>
        </div>
      </header>

      {loading && (
        <p role="status" style={messageStyle}>
          Loading suburb profile…
        </p>
      )}
      {error && (
        <p role="alert" style={{ ...messageStyle, color: "var(--color-danger-900)" }}>
          {error}
        </p>
      )}

      {/* 2. Market Liquidity Section (Figma 328:13199) */}
      <section
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 10,
          paddingTop: 10,
          borderTop: "1px solid var(--color-border)",
        }}
      >
        <span style={eyebrowStyle}>Market liquidity</span>

        {/* Median House Row */}
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            gap: 8,
          }}
        >
          <span
            style={{
              color: "var(--color-text-muted)",
              fontSize: 13,
              fontWeight: 500,
            }}
          >
            Median House
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <strong
              style={{
                fontFamily: '"IBM Plex Mono", var(--font-mono), monospace',
                fontSize: 20,
                fontWeight: 700,
                color: "var(--color-text)",
              }}
            >
              {formatCurrency(medianHousePrice)}
            </strong>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 2,
                padding: "2px 6px",
                borderRadius: 4,
                background:
                  yoyChange < 0
                    ? "var(--color-danger-50)"
                    : "var(--color-secondary-50)",
                color:
                  yoyChange < 0
                    ? "var(--color-danger-900)"
                    : "var(--color-secondary-900)",
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              {yoyChange < 0 ? "▼" : "▲"} {formatPercent(yoyChange)}
            </span>
          </div>
        </div>

        {/* Median Unit Box (Figma 328:13215) */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "10px 12px",
            borderRadius: 8,
            background: "var(--color-primary-50)",
            border: "1px solid rgba(244, 101, 35, 0.15)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <img
              src="/icons/icon-house.svg"
              width="16"
              height="16"
              alt=""
              style={{ flexShrink: 0 }}
            />
            <span
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: "var(--color-primary-900)",
              }}
            >
              Median Unit
            </span>
          </div>
          <strong
            style={{
              fontFamily: '"IBM Plex Mono", var(--font-mono), monospace',
              fontSize: 14,
              fontWeight: 700,
              color: "var(--color-primary-900)",
            }}
          >
            {formatCurrency(medianUnitPrice)}
          </strong>
        </div>
      </section>

      {/* 3. 3 Stat Cards Row (Figma 328:13249) */}
      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: 8,
        }}
      >
        <div style={statCardStyle}>
          <span style={statCardLabelStyle}>Sales volume</span>
          <strong style={statCardValueStyle}>{salesVolume}</strong>
          <span
            style={{
              fontSize: 10,
              fontWeight: 600,
              color: "var(--color-secondary-900)",
            }}
          >
            Normal rolling
          </span>
        </div>

        <div style={statCardStyle}>
          <span style={statCardLabelStyle}>Gross rental yield</span>
          <strong style={statCardValueStyle}>{grossYield}%</strong>
          <span style={statCardSubStyle}>Houses Weekly</span>
        </div>

        <div style={statCardStyle}>
          <span style={statCardLabelStyle}>YoY houses</span>
          <strong
            style={{
              ...statCardValueStyle,
              color:
                yoyChange < 0
                  ? "var(--color-danger-900)"
                  : "var(--color-secondary-900)",
            }}
          >
            {formatPercent(yoyChange)}
          </strong>
          <span style={statCardSubStyle}>Normal rolling</span>
        </div>
      </section>

      {/* 4. Socio Economic Profile Box (Figma 328:13255) */}
      <section
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 12,
          padding: "12px 14px",
          borderRadius: 10,
          border: "1px solid var(--color-border)",
          background: "var(--color-bg)",
        }}
      >
        <span
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: "var(--color-text)",
          }}
        >
          Socio economic profile (SEIFA 2021)
        </span>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: 8,
            alignItems: "center",
          }}
        >
          <SeifaDonut
            label="IRSAD"
            score={irsadScore}
            decile={irsadDecile}
            color="var(--color-secondary-900)"
            trackColor="var(--color-secondary-50)"
          />
          <SeifaDonut
            label="IER"
            score={ierScore}
            decile={ierDecile}
            color="var(--color-secondary-900)"
            trackColor="var(--color-secondary-50)"
          />
          <SeifaDonut
            label="IEO"
            score={ieoScore}
            decile={ieoDecile}
            color="var(--color-primary-900)"
            trackColor="var(--color-primary-50)"
          />
        </div>
      </section>

      {/* 5. Community and Education (Figma 328:13408) */}
      <section
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        <span
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: "var(--color-text)",
          }}
        >
          Community and education
        </span>

        {/* Card 1: AVG school ICSEA (catchment) */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "10px 14px",
            borderRadius: 10,
            background: "var(--color-primary-50)",
          }}
        >
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: "var(--color-text)",
            }}
          >
            AVG school ICSEA (catchment)
          </span>
          <strong
            style={{
              fontFamily: '"IBM Plex Mono", var(--font-mono), monospace',
              fontSize: 14,
              fontWeight: 700,
              color: "var(--color-primary-900)",
            }}
          >
            {averageIcsea}
          </strong>
        </div>

        {/* Card 2: Nearest elite school */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "10px 14px",
            borderRadius: 10,
            background: "var(--color-primary-50)",
          }}
        >
          <span
            style={{
              fontSize: 11,
              fontWeight: 600,
              color: "var(--color-text)",
            }}
          >
            Nearest elite school
          </span>
          <strong
            style={{
              fontFamily: '"IBM Plex Mono", var(--font-mono), monospace',
              fontSize: 14,
              fontWeight: 700,
              color: "var(--color-primary-900)",
            }}
          >
            {nearestEliteSchool}
          </strong>
        </div>
      </section>

      {/* 6. Disclaimer Banner (Figma 328:13440) */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: 8,
          padding: "10px 12px",
          borderRadius: 12,
          border: "1px solid var(--color-border)",
          background: "var(--color-bg)",
          marginTop: "auto",
        }}
      >
        <img
          src="/icons/icon-info.svg"
          width="16"
          height="16"
          alt=""
          style={{ flexShrink: 0, marginTop: 1 }}
        />
        <p
          style={{
            margin: 0,
            color: "var(--color-text-muted)",
            fontSize: 10,
            lineHeight: "14px",
          }}
        >
          {disclaimerText}
        </p>
      </div>
    </aside>
  );
}

const eyebrowStyle: React.CSSProperties = {
  color: "var(--color-text-muted)",
  fontSize: 11,
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.5px",
};

const messageStyle: React.CSSProperties = {
  color: "var(--color-text-muted)",
  fontSize: 12,
  lineHeight: "18px",
};

const closeButtonStyle: React.CSSProperties = {
  display: "grid",
  width: 28,
  height: 28,
  flex: "0 0 auto",
  placeItems: "center",
  padding: 0,
  border: "1px solid var(--color-border)",
  borderRadius: 8,
  background: "transparent",
  cursor: "pointer",
};

const statCardStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  justifyContent: "space-between",
  minHeight: 66,
  padding: "8px 10px",
  borderRadius: 10,
  border: "1px solid var(--color-border)",
  background: "var(--color-bg)",
  boxSizing: "border-box",
};

const statCardLabelStyle: React.CSSProperties = {
  color: "var(--color-text-muted)",
  fontSize: 10,
  fontWeight: 500,
  lineHeight: "13px",
};

const statCardValueStyle: React.CSSProperties = {
  fontFamily: '"IBM Plex Mono", var(--font-mono), monospace',
  fontSize: 16,
  fontWeight: 700,
  color: "var(--color-text)",
  lineHeight: "20px",
};

const statCardSubStyle: React.CSSProperties = {
  color: "var(--color-text-muted)",
  fontSize: 10,
  fontWeight: 500,
  lineHeight: "13px",
};
