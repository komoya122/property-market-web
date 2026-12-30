"use client";

import React from "react";
import styles from "./predictionLayout.module.css";
import {
  ChevronDownIcon,
  InfoCircleIcon,
  SparklesIcon,
  TrendingUpIcon,
} from "./PredictionIcons";
import { StateSegmentedField } from "./StateSegmentedField";
import { SuburbAutocompleteField } from "./SuburbAutocompleteField";
import {
  PREDICTION_PROPERTY_TYPES,
  type ForecastFormState,
  type PredictionResultStatus,
} from "./types";

interface ForecastScopeFormProps {
  form: ForecastFormState;
  resultStatus: PredictionResultStatus;
  accentColor: string;
  accentSoftBg: string;
  onChangeForm: React.Dispatch<React.SetStateAction<ForecastFormState>>;
  onSubmit: () => void;
}

export const ForecastScopeForm: React.FC<ForecastScopeFormProps> = ({
  form,
  resultStatus,
  accentColor,
  accentSoftBg,
  onChangeForm,
  onSubmit,
}) => {
  const sliderThumbPct = ((form.horizonYears - 1) / 4) * 100;

  return (
    <section className={styles.card} data-node-id="1216:26650" aria-label="Forecast scope">
      <div className={styles.cardHeader}>
        <div className={styles.cardHeaderLeft}>
          <span
            className={styles.iconCircle}
            style={{ background: accentSoftBg, color: accentColor }}
          >
            <TrendingUpIcon size={16} />
          </span>
          <h2 className={styles.cardTitle} style={{ fontWeight: "var(--font-weight-bold)" }}>
            Forecast scope
          </h2>
        </div>
        <span
          style={{ color: "var(--color-text-muted)", display: "flex" }}
          title="Forecast derived from historical suburb median price trends"
        >
          <InfoCircleIcon size={16} />
        </span>
      </div>

      <StateSegmentedField
        value={form.state}
        accentColor={accentColor}
        ariaLabel="Forecast state"
        onSelect={(nextState) =>
          onChangeForm((prev) => ({
            ...prev,
            state: nextState,
            suburb: "",
          }))
        }
      />

      <SuburbAutocompleteField
        value={form.suburb}
        stateCode={form.state}
        accentColor={accentColor}
        accentSoftBg={accentSoftBg}
        showAllOption={false}
        showSelectedChip={true}
        helperText="Leave empty to forecast the whole state"
        onSelect={(suburbName, _postcode, stateCode) => {
          onChangeForm((prev) => ({
            ...prev,
            suburb: suburbName,
            state:
              suburbName && stateCode
                ? (stateCode as ForecastFormState["state"])
                : prev.state,
          }));
        }}
      />

      <div className={styles.fieldGroup}>
        <label htmlFor="forecast-property-type" className={styles.fieldLabel}>
          Property type
        </label>
        <div className={styles.inputBox} style={{ position: "relative" }}>
          <select
            id="forecast-property-type"
            value={form.subtype}
            onChange={(e) =>
              onChangeForm((prev) => ({
                ...prev,
                subtype: e.target.value as ForecastFormState["subtype"],
              }))
            }
            style={{
              width: "100%",
              border: "none",
              outline: "none",
              background: "transparent",
              appearance: "none",
              fontFamily: "var(--font-sans)",
              fontSize: "var(--font-size-14)",
              color: "var(--color-text)",
              cursor: "pointer",
            }}
          >
            {PREDICTION_PROPERTY_TYPES.map((t) => (
              <option key={t} value={t} style={{ background: "var(--color-bg)", color: "var(--color-text)" }}>
                {t}
              </option>
            ))}
          </select>
          <span style={{ color: "var(--color-text-muted)", pointerEvents: "none", display: "flex" }}>
            <ChevronDownIcon size={14} />
          </span>
        </div>
      </div>

      {/* Forecast horizon slider */}
      <div className={styles.fieldGroup}>
        <span className={styles.fieldLabel}>Forecast horizon</span>
        <div style={{ paddingTop: 28, position: "relative" }}>
          <div
            style={{
              position: "relative",
              height: 4,
              borderRadius: "var(--radius-full)",
              background: "var(--color-border)",
            }}
          >
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                bottom: 0,
                width: `${sliderThumbPct}%`,
                borderRadius: "var(--radius-full)",
                background: accentColor,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: `${sliderThumbPct}%`,
                bottom: 16,
                transform: "translateX(-50%)",
                background: accentColor,
                color: "var(--color-neutral-50)",
                padding: "4px 8px",
                borderRadius: 8,
                fontSize: 11,
                fontWeight: 600,
                lineHeight: "12px",
                whiteSpace: "nowrap",
                boxShadow: "var(--shadow-sm)",
                pointerEvents: "none",
              }}
            >
              {form.horizonYears} {form.horizonYears === 1 ? "year" : "years"}
            </div>
            <input
              type="range"
              min={1}
              max={5}
              step={1}
              value={form.horizonYears}
              aria-label="Forecast horizon"
              onChange={(e) =>
                onChangeForm((prev) => ({
                  ...prev,
                  horizonYears: Number(e.target.value),
                }))
              }
              style={{
                position: "absolute",
                inset: "-8px 0",
                width: "100%",
                opacity: 0,
                cursor: "pointer",
                margin: 0,
              }}
            />
            <span
              aria-hidden="true"
              style={{
                position: "absolute",
                left: `${sliderThumbPct}%`,
                top: -7,
                transform: "translateX(-50%)",
                width: 18,
                height: 18,
                borderRadius: "var(--radius-full)",
                background: "var(--color-bg)",
                border: `2px solid ${accentColor}`,
                boxShadow: "var(--shadow-xs)",
                pointerEvents: "none",
                boxSizing: "border-box",
              }}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 10 }}>
            {[1, 2, 3, 4, 5].map((yr) => {
              const isSelected = form.horizonYears === yr;
              return (
                <div
                  key={yr}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 3,
                  }}
                >
                  <span style={{ width: 1, height: 4, background: "var(--color-border)" }} />
                  <span
                    style={{
                      fontSize: "var(--font-size-10)",
                      fontWeight: isSelected ? 600 : 400,
                      color: isSelected ? "var(--color-text)" : "var(--color-text-muted)",
                    }}
                  >
                    {yr} {yr === 1 ? "yr" : "yrs"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        <p className={styles.helperText} style={{ color: "var(--color-text-muted)" }}>
          Forecast by year, up to {2026 + form.horizonYears}
        </p>
      </div>

      <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 8, paddingTop: 16 }}>
        <button
          type="button"
          className={styles.primaryCta}
          disabled={resultStatus === "loading"}
          style={{
            background: accentColor,
            opacity: resultStatus === "loading" ? 0.72 : 1,
            cursor: resultStatus === "loading" ? "wait" : "pointer",
          }}
          onClick={onSubmit}
        >
          <SparklesIcon size={16} />
          <span>{resultStatus === "loading" ? "Running..." : "Run forecast"}</span>
        </button>
        <p className={styles.helperText} style={{ textAlign: "center" }}>
          Based on historical median prices only.
        </p>
      </div>
    </section>
  );
};
