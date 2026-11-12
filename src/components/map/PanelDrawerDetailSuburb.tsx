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

function DecileScale({ value }: { value: number | null | undefined }) {
  const active = value == null ? 0 : Math.max(0, Math.min(10, value));
  return (
    <span style={{ display: "grid", gridTemplateColumns: "repeat(10, minmax(0, 1fr))", gap: 3 }}>
      {Array.from({ length: 10 }, (_, index) => (
        <span
          key={index}
          style={{
            height: 10,
            borderRadius: 2,
            background: index < active ? "var(--color-primary-900)" : "var(--color-primary-100)",
          }}
        />
      ))}
    </span>
  );
}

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
  const metrics = [
    { label: "IRSAD", score: seifa?.irsadScore, decile: seifa?.irsadDecile ?? suburb.seifaDecile },
    { label: "IER", score: seifa?.ierScore, decile: seifa?.ierDecile },
    { label: "IEO", score: seifa?.ieoScore, decile: seifa?.ieoDecile },
  ];

  const sectionStyle: React.CSSProperties = {
    display: "flex",
    flexDirection: "column",
    gap: "var(--space-8)",
    paddingTop: "var(--space-12)",
    borderTop: "1px solid var(--color-neutral-100)",
  };
  const rowStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "var(--space-8)",
    fontSize: "var(--font-size-12)",
  };

  return (
    <aside style={homeStyles.drawer} aria-label={`Quick inspect ${suburb.suburb}`}>
      <header style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "var(--space-8)" }}>
        <div>
          <h3 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "var(--font-size-16)" }}>
            {identity?.suburbName ?? suburb.suburb}
          </h3>
          <div style={{ color: "var(--color-text-muted)", fontSize: "var(--font-size-12)" }}>
            {identity?.stateName ?? suburb.state}　•　{suburb.state}　•　Sample ID {suburb.id}
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close quick inspect" style={closeButtonStyle}>
          <img src="/icons/icon-close.svg" width="18" height="18" alt="" />
        </button>
      </header>

      {loading && <p role="status" style={messageStyle}>Loading suburb profile…</p>}
      {error && <p role="alert" style={messageStyle}>{error}</p>}

      <section style={sectionStyle}>
        <span style={eyebrowStyle}>Market liquidity</span>
        <div style={rowStyle}>
          <span>Median {propertyType === "houses" ? "House" : "Unit"}</span>
          <strong>{formatCurrency(market?.medianPrice ?? suburb.medianPrice)}</strong>
        </div>
        {market?.medianRent != null && (
          <div style={rowStyle}><span>Median rent</span><strong>{formatCurrency(market.medianRent)}</strong></div>
        )}
        <div style={rowStyle}>
          <span>Sales volume</span>
          <strong>{market?.salesVolume ?? suburb.volume ?? "—"}</strong>
        </div>
        <div style={rowStyle}>
          <span>YoY ({propertyType})</span>
          <strong style={suburb.yoyChange != null && suburb.yoyChange < 0 ? negativeStyle : undefined}>
            {suburb.yoyChange == null ? "—" : `${suburb.yoyChange > 0 ? "+" : ""}${suburb.yoyChange}%`}
          </strong>
        </div>
        <div style={rowStyle}>
          <span>Gross rental yield</span>
          <strong>{market?.grossYield == null ? "—" : `${market.grossYield}%`}</strong>
        </div>
      </section>

      <section style={sectionStyle}>
        <span style={eyebrowStyle}>Socio economic profile (SEIFA 2021)</span>
        {metrics.map((metric) => (
          <div key={metric.label} style={{ display: "grid", gap: "var(--space-4)" }}>
            <div style={rowStyle}>
              <span>{metric.label}</span>
              <span>
                {metric.score ?? "—"}　•　{metric.decile == null ? "No data" : `Decile ${metric.decile}`}
              </span>
            </div>
            <DecileScale value={metric.decile} />
          </div>
        ))}
      </section>

      <section style={sectionStyle}>
        <span style={eyebrowStyle}>Community and education</span>
        <div style={rowStyle}>
          <span>AVG school ICSEA (catchment)</span>
          <strong>{details?.schools.averageIcseaScore ?? "—"}</strong>
        </div>
        <div style={rowStyle}>
          <span>Nearest elite school</span>
          <strong>—</strong>
        </div>
      </section>

      <p style={{ ...messageStyle, margin: 0, paddingTop: "var(--space-12)", borderTop: "1px solid var(--color-neutral-100)" }}>
        {details?.disclaimer ?? "Transaction data is a market indicator and does not constitute an official property valuation."}
      </p>
    </aside>
  );
}

const eyebrowStyle: React.CSSProperties = {
  color: "var(--color-text-muted)",
  fontSize: "var(--font-size-12)",
  textTransform: "uppercase",
};

const messageStyle: React.CSSProperties = {
  color: "var(--color-text-muted)",
  fontSize: "var(--font-size-12)",
  lineHeight: "var(--line-height-18)",
};

const closeButtonStyle: React.CSSProperties = {
  display: "grid",
  width: 28,
  height: 28,
  flex: "0 0 auto",
  placeItems: "center",
  padding: 0,
  border: "1px solid var(--color-neutral-100)",
  borderRadius: "var(--radius-input)",
  background: "var(--color-bg)",
  cursor: "pointer",
};

const negativeStyle: React.CSSProperties = {
  color: "var(--color-danger-900)",
};
