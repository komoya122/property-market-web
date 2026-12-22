"use client";

import React from "react";
import styles from "./predictionLayout.module.css";
import { ChevronRightIcon } from "./PredictionIcons";
import type { PropertyEstimateResult } from "./predictionCalculators";
import {
  formatCurrencyCompact,
  formatCurrencyFull,
  type PropertyPriceFormState,
} from "./types";

interface PropertyPriceResultProps {
  submittedForm: PropertyPriceFormState;
  estimate: PropertyEstimateResult;
  accentColor: string;
  accentSoftBg: string;
  accentMidBg: string;
  accentLightBg: string;
}

export const PropertyPriceResult: React.FC<PropertyPriceResultProps> = ({
  submittedForm,
  estimate,
  accentColor,
  accentSoftBg,
  accentMidBg,
  accentLightBg,
}) => {
  const suburbDisplay = submittedForm.suburb
    ? `${submittedForm.suburb}${submittedForm.state ? `, ${submittedForm.state}` : ""}${submittedForm.postcode ? ` ${submittedForm.postcode}` : ""}`
    : submittedForm.state || "Australia";

  const midPercent = Math.min(
    86,
    Math.max(14, ((estimate.mid - estimate.low) / Math.max(1, estimate.high - estimate.low)) * 100),
  );

  return (
    <>
      <div className={styles.cardHeader}>
        <div className={styles.cardHeaderLeft}>
          <h2 className={styles.cardTitle} style={{ fontWeight: "var(--font-weight-bold)" }}>
            Estimated price
          </h2>
          <span className={styles.metaPill} style={{ background: "var(--color-bg)" }}>
            {submittedForm.subtype}
          </span>
          <span className={styles.metaPill} style={{ background: "var(--color-bg)" }}>
            {submittedForm.state || "Australia"}
          </span>
          <span className={styles.metaPill} style={{ background: "var(--color-bg)" }}>
            2026
          </span>
        </div>
        <span className={styles.confidenceBadge}>Medium confidence</span>
      </div>

      {/* Big Number */}
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <div
          style={{
            fontSize: "var(--font-size-40)",
            fontWeight: "var(--font-weight-bold)",
            lineHeight: 1.3,
            color: "var(--color-text)",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {formatCurrencyFull(estimate.mid)}
        </div>
        <p className={styles.helperText} style={{ color: "var(--color-neutral-600)", fontWeight: 500 }}>
          Estimated sale price for {suburbDisplay}
        </p>
      </div>

      {/* 80% Range Bar */}
      <div
        style={{
          border: "1px solid var(--color-neutral-50)",
          borderRadius: "var(--radius-card)",
          padding: "15px 17px",
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 8 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <span className={styles.fieldLabel}>Low</span>
            <span style={{ fontSize: "var(--font-size-14)", fontWeight: 600, color: "var(--color-text)" }}>
              {formatCurrencyFull(estimate.low)}
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 2, alignItems: "center" }}>
            <span className={styles.fieldLabel}>Mid</span>
            <span style={{ fontSize: "var(--font-size-14)", fontWeight: 600, color: accentColor }}>
              {formatCurrencyFull(estimate.mid)}
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 2, alignItems: "flex-end" }}>
            <span className={styles.fieldLabel}>High</span>
            <span style={{ fontSize: "var(--font-size-14)", fontWeight: 600, color: "var(--color-text)" }}>
              {formatCurrencyFull(estimate.high)}
            </span>
          </div>
        </div>

        <div style={{ padding: "4px 0" }}>
          <div
            style={{
              position: "relative",
              height: 10,
              borderRadius: "var(--radius-full)",
              background: `linear-gradient(90deg, ${accentLightBg} 0%, ${accentMidBg} 50%, ${accentColor} 100%)`,
            }}
          >
            <span
              style={{
                position: "absolute",
                left: "3.2%",
                top: -1,
                width: 12,
                height: 12,
                borderRadius: "var(--radius-full)",
                background: "var(--color-bg)",
                border: `2px solid ${accentColor}`,
                boxSizing: "border-box",
              }}
            />
            <span
              style={{
                position: "absolute",
                left: `${midPercent}%`,
                top: -4,
                transform: "translateX(-50%)",
                width: 18,
                height: 18,
                borderRadius: "var(--radius-full)",
                background: "var(--color-bg)",
                border: `3px solid ${accentColor}`,
                boxShadow: `0 0 0 4px ${accentSoftBg}`,
                boxSizing: "border-box",
              }}
            />
            <span
              style={{
                position: "absolute",
                right: "3.2%",
                top: -1,
                width: 12,
                height: 12,
                borderRadius: "var(--radius-full)",
                background: "var(--color-bg)",
                border: `2px solid ${accentColor}`,
                boxSizing: "border-box",
              }}
            />
          </div>
        </div>

        <p className={styles.helperText} style={{ color: "var(--color-neutral-600)" }}>
          80% prediction range
        </p>
      </div>

      {/* 3 Comparison Tiles */}
      <div className={styles.tilesGrid}>
        <div
          style={{
            background: accentSoftBg,
            borderRadius: 12,
            padding: 14,
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          <span className={styles.fieldLabel} style={{ color: "var(--color-neutral-500)" }}>
            Suburb median
          </span>
          <span style={{ fontSize: "var(--font-size-20)", fontWeight: 700, color: "var(--color-text)" }}>
            {formatCurrencyCompact(estimate.suburbMedian)}
          </span>
          <span
            style={{
              alignSelf: "flex-start",
              padding: "2px 8px",
              borderRadius: "var(--radius-full)",
              background: "var(--color-success-50)",
              color: "var(--color-success-900)",
              fontSize: "var(--font-size-12)",
              fontWeight: 500,
            }}
          >
            {estimate.vsSuburbPct} vs suburb
          </span>
        </div>

        <div
          style={{
            background: accentSoftBg,
            borderRadius: 12,
            padding: 14,
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          <span className={styles.fieldLabel} style={{ color: "var(--color-neutral-500)" }}>
            Similar properties
          </span>
          <span style={{ fontSize: "var(--font-size-20)", fontWeight: 700, color: "var(--color-text)" }}>
            {estimate.salesCount} sales
          </span>
          <span className={styles.helperText}>last 12 months</span>
        </div>

        <div
          style={{
            background: accentSoftBg,
            borderRadius: 12,
            padding: 14,
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          <span className={styles.fieldLabel} style={{ color: "var(--color-neutral-500)" }}>
            Model accuracy
          </span>
          <span style={{ fontSize: "var(--font-size-20)", fontWeight: 700, color: "var(--color-text)" }}>
            {estimate.accuracyPct}
          </span>
          <span className={styles.helperText}>typical error in this suburb</span>
        </div>
      </div>

      {/* What influences this price */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <h3 className={styles.sectionHeading} style={{ fontWeight: 700 }}>
          What influences this price
        </h3>
        <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
          {estimate.influences.map((inf) => (
            <div key={inf.label} style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span
                style={{
                  width: 110,
                  flexShrink: 0,
                  fontSize: "var(--font-size-14)",
                  fontWeight: 500,
                  color: "var(--color-neutral-600)",
                }}
              >
                {inf.label}
              </span>
              <div
                style={{
                  flex: 1,
                  height: 8,
                  borderRadius: "var(--radius-full)",
                  background: "var(--color-surface)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${inf.widthPct}%`,
                    height: "100%",
                    borderRadius: "var(--radius-full)",
                    background: inf.positive ? accentColor : "var(--color-neutral-200)",
                  }}
                />
              </div>
              <span
                style={{
                  width: 56,
                  flexShrink: 0,
                  textAlign: "right",
                  fontSize: "var(--font-size-12)",
                  fontWeight: 700,
                  color: inf.positive ? "var(--color-text)" : "var(--color-neutral-600)",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {inf.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Similar recent sales */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <h3 className={styles.sectionHeading} style={{ fontWeight: 700 }}>
          Similar recent sales
        </h3>
        <div style={{ borderTop: "1px solid var(--color-neutral-50)" }}>
          {estimate.recentSales.map((sale) => (
            <div
              key={sale.address}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                padding: "11px 2px 12px",
                borderBottom: "1px solid var(--color-neutral-50)",
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
                <span
                  style={{
                    fontSize: "var(--font-size-14)",
                    fontWeight: 600,
                    color: "var(--color-text)",
                  }}
                >
                  {sale.address}
                </span>
                <span style={{ fontSize: "var(--font-size-12)", color: "var(--color-neutral-600)" }}>
                  {sale.meta}
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
                <span
                  style={{
                    fontSize: "var(--font-size-14)",
                    fontWeight: 700,
                    color: "var(--color-text)",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {formatCurrencyFull(sale.price)}
                </span>
                <span style={{ color: "var(--color-neutral-500)", display: "flex" }}>
                  <ChevronRightIcon size={15} />
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <p
        className={styles.helperText}
        style={{ marginTop: "auto", paddingTop: 12, color: "var(--color-neutral-600)" }}
      >
        Sample data · indicative only, not a valuation · based on QLD and SA sales
      </p>
    </>
  );
};
