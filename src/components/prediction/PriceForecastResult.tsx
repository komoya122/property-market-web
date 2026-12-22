"use client";

import React from "react";
import styles from "./predictionLayout.module.css";
import { ForecastLineChart } from "./ForecastLineChart";
import type { ForecastSeriesResult } from "./predictionCalculators";
import { formatCurrencyCompact, type ForecastFormState } from "./types";

interface PriceForecastResultProps {
  submittedForm: ForecastFormState;
  forecastModel: ForecastSeriesResult;
  accentColor: string;
}

export const PriceForecastResult: React.FC<PriceForecastResultProps> = ({
  submittedForm,
  forecastModel,
  accentColor,
}) => {
  const scopeLabel = submittedForm.suburb
    ? `${submittedForm.suburb}${submittedForm.state ? `, ${submittedForm.state}` : ""}`
    : submittedForm.state || "All Australia";

  return (
    <>
      <div className={styles.cardHeader}>
        <div className={styles.cardHeaderLeft}>
          <h2 className={styles.cardTitle} style={{ fontWeight: "var(--font-weight-bold)" }}>
            Price forecast
          </h2>
          <span className={styles.metaPill}>{submittedForm.subtype}</span>
          <span className={styles.metaPill}>{scopeLabel}</span>
        </div>
        <span className={styles.confidenceBadge}>Medium confidence</span>
      </div>

      {/* Big Numbers KPI Row */}
      <div className={styles.kpiBox}>
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <span className={styles.fieldLabel}>Today</span>
          <span style={{ fontSize: "var(--font-size-24)", fontWeight: 700, color: "var(--color-text)" }}>
            {formatCurrencyCompact(forecastModel.base2026)}
          </span>
          <span className={styles.helperText}>2026 median</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          <span className={styles.fieldLabel}>{forecastModel.targetYear} forecast</span>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
            <span style={{ fontSize: "var(--font-size-24)", fontWeight: 700, color: "var(--color-text)" }}>
              {formatCurrencyCompact(forecastModel.lastForecast.mid)}
            </span>
            <span style={{ fontSize: "var(--font-size-12)", fontWeight: 700, color: "var(--color-success-900)" }}>
              ▲ +{forecastModel.cagrPct}% p.a.
            </span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <span className={styles.fieldLabel}>Range {forecastModel.targetYear}</span>
          <span style={{ fontSize: "var(--font-size-24)", fontWeight: 700, color: "var(--color-text)" }}>
            {formatCurrencyCompact(forecastModel.lastForecast.low)} –{" "}
            {formatCurrencyCompact(forecastModel.lastForecast.high)}
          </span>
        </div>
      </div>

      <ForecastLineChart forecastModel={forecastModel} accentColor={accentColor} />

      {/* Compact Yearly Table */}
      <div style={{ borderTop: "1px solid var(--color-neutral-50)", overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontVariantNumeric: "tabular-nums" }}>
          <thead>
            <tr>
              <th
                style={{
                  textAlign: "left",
                  padding: "9px 10px 10px 4px",
                  borderBottom: "1px solid var(--color-neutral-50)",
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: "var(--color-neutral-600)",
                }}
              >
                Year
              </th>
              {["Low", "Mid", "High", "Change"].map((col) => (
                <th
                  key={col}
                  style={{
                    textAlign: "right",
                    padding: "9px 10px 10px",
                    borderBottom: "1px solid var(--color-neutral-50)",
                    fontSize: 11.5,
                    fontWeight: 600,
                    color: "var(--color-neutral-600)",
                  }}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {forecastModel.forecastRows.map((row) => (
              <tr key={row.year}>
                <td
                  style={{
                    padding: "9px 10px 10px 4px",
                    borderBottom: "1px solid var(--color-surface)",
                    fontSize: "var(--font-size-14)",
                    fontWeight: 500,
                    color: "var(--color-text)",
                  }}
                >
                  {row.year}
                </td>
                <td
                  style={{
                    textAlign: "right",
                    padding: "9px 10px 10px",
                    borderBottom: "1px solid var(--color-surface)",
                    fontSize: "var(--font-size-14)",
                    fontWeight: 500,
                    color: "var(--color-text)",
                  }}
                >
                  {formatCurrencyCompact(row.low)}
                </td>
                <td
                  style={{
                    textAlign: "right",
                    padding: "9px 10px 10px",
                    borderBottom: "1px solid var(--color-surface)",
                    fontSize: "var(--font-size-14)",
                    fontWeight: 500,
                    color: "var(--color-text)",
                  }}
                >
                  {formatCurrencyCompact(row.mid)}
                </td>
                <td
                  style={{
                    textAlign: "right",
                    padding: "9px 10px 10px",
                    borderBottom: "1px solid var(--color-surface)",
                    fontSize: "var(--font-size-14)",
                    fontWeight: 500,
                    color: "var(--color-text)",
                  }}
                >
                  {formatCurrencyCompact(row.high)}
                </td>
                <td
                  style={{
                    textAlign: "right",
                    padding: "9px 10px 10px",
                    borderBottom: "1px solid var(--color-surface)",
                    fontSize: "var(--font-size-14)",
                    fontWeight: 500,
                    color: "var(--color-success-900)",
                  }}
                >
                  {row.changePct}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className={styles.helperText} style={{ marginTop: "auto", paddingTop: 4 }}>
        Sample data · indicative only, not a valuation · based on QLD and SA sales
      </p>
    </>
  );
};
