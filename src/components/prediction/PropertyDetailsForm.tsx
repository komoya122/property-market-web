"use client";

import React, { useMemo, useRef, useState } from "react";
import styles from "./predictionLayout.module.css";
import { HouseOutlineIcon, InfoCircleIcon, SparklesIcon } from "./PredictionIcons";
import { StateSegmentedField } from "./StateSegmentedField";
import { SuburbAutocompleteField } from "./SuburbAutocompleteField";
import {
  PREDICTION_PROPERTY_TYPES,
  type PredictionResultStatus,
  type PropertyPriceFormState,
  type SuburbOption,
} from "./types";

interface PropertyDetailsFormProps {
  form: PropertyPriceFormState;
  resultStatus: PredictionResultStatus;
  accentColor: string;
  accentSoftBg: string;
  onChangeForm: React.Dispatch<React.SetStateAction<PropertyPriceFormState>>;
  onSubmit: () => void;
}

export const PropertyDetailsForm: React.FC<PropertyDetailsFormProps> = ({
  form,
  resultStatus,
  accentColor,
  accentSoftBg,
  onChangeForm,
  onSubmit,
}) => {
  const [knownSuburbs, setKnownSuburbs] = useState<SuburbOption[]>([]);
  const [postcodeOpen, setPostcodeOpen] = useState(false);
  const postcodeRef = useRef<HTMLDivElement | null>(null);

  const postcodeOptions = useMemo(() => {
    if (!form.suburb) return [];
    const matching = knownSuburbs
      .filter(
        (s) =>
          s.suburbName.toLowerCase() === form.suburb.toLowerCase() &&
          (!form.state || s.stateCode === form.state) &&
          Boolean(s.postcode),
      )
      .map((s) => s.postcode);
    const unique = Array.from(new Set(matching));
    const q = form.postcode.trim();
    return q ? unique.filter((p) => p.includes(q)) : unique;
  }, [form.suburb, form.state, form.postcode, knownSuburbs]);

  return (
    <section className={styles.card} data-node-id="1201:19589" aria-label="Property details">
      <div className={styles.cardHeader}>
        <div className={styles.cardHeaderLeft}>
          <span
            className={styles.iconCircle}
            style={{ background: accentSoftBg, color: accentColor }}
          >
            <HouseOutlineIcon size={16} />
          </span>
          <h2 className={styles.cardTitle}>Property details</h2>
        </div>
        <span
          style={{ color: "var(--color-neutral-500)", display: "flex" }}
          title="Estimated from historical suburb sales and property attributes"
        >
          <InfoCircleIcon size={16} />
        </span>
      </div>

      <p className={styles.helperText} style={{ color: "var(--color-neutral-600)" }}>
        Prices are estimated for the current year
      </p>

      {/* Section: Location */}
      <div className={styles.sectionDivider}>
        <h3 className={styles.sectionHeading}>Location</h3>

        <StateSegmentedField
          value={form.state}
          accentColor={accentColor}
          ariaLabel="Select state"
          onSelect={(nextState) =>
            onChangeForm((prev) => ({
              ...prev,
              state: nextState,
              suburb: "",
              postcode: "",
            }))
          }
        />

        <SuburbAutocompleteField
          value={form.suburb}
          stateCode={form.state}
          accentColor={accentColor}
          accentSoftBg={accentSoftBg}
          showAllOption={false}
          showSelectedChip={false}
          onSuggestionsLoaded={(loaded) => {
            setKnownSuburbs((prev) => {
              const map = new Map(prev.map((p) => [`${p.salCode2021}-${p.stateCode}`, p]));
              for (const item of loaded) {
                map.set(`${item.salCode2021}-${item.stateCode}`, item);
              }
              return Array.from(map.values());
            });
          }}
          onSelect={(suburbName, postcode, stateCode) => {
            onChangeForm((prev) => ({
              ...prev,
              suburb: suburbName,
              postcode: suburbName ? (postcode ?? "") : "",
              state:
                suburbName && stateCode
                  ? (stateCode as PropertyPriceFormState["state"])
                  : prev.state,
            }));
          }}
        />

        <div
          ref={postcodeRef}
          className={styles.fieldGroup}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
              setPostcodeOpen(false);
            }
          }}
        >
          <label htmlFor="prediction-postcode" className={styles.fieldLabel}>
            Postcode
          </label>
          <div
            className={styles.inputBox}
            style={{
              background: !form.suburb ? "var(--color-surface)" : "var(--color-bg)",
              opacity: !form.suburb ? 0.72 : 1,
            }}
          >
            <input
              id="prediction-postcode"
              type="text"
              disabled={!form.suburb}
              className={styles.textInput}
              value={form.postcode}
              placeholder={form.suburb ? "e.g. 4209" : "Select a suburb first"}
              style={{ cursor: !form.suburb ? "not-allowed" : "text" }}
              onFocus={() => {
                if (form.suburb) setPostcodeOpen(true);
              }}
              onChange={(e) => {
                onChangeForm((prev) => ({ ...prev, postcode: e.target.value }));
                setPostcodeOpen(true);
              }}
            />
          </div>
          {postcodeOpen && form.suburb && postcodeOptions.length > 0 && (
            <div
              className={styles.dropdownMenu}
              role="listbox"
              aria-label="Postcode options"
              style={{
                position: "absolute",
                top: "100%",
                left: 0,
                right: 0,
                marginTop: 4,
                zIndex: "var(--z-dropdown, 100)",
              }}
            >
              {postcodeOptions.map((pc) => (
                <button
                  key={pc}
                  type="button"
                  role="option"
                  aria-selected={form.postcode === pc}
                  className={styles.dropdownOption}
                  style={{
                    background: form.postcode === pc ? accentSoftBg : "transparent",
                    color: form.postcode === pc ? accentColor : "var(--color-text)",
                    fontWeight: form.postcode === pc ? 600 : 400,
                  }}
                  onClick={() => {
                    onChangeForm((prev) => ({ ...prev, postcode: pc }));
                    setPostcodeOpen(false);
                  }}
                >
                  {pc} — {form.suburb}
                </button>
              ))}
            </div>
          )}
          <p className={styles.helperText}>
            {form.suburb ? "Filled automatically from suburb" : "Select a suburb to enable postcode"}
          </p>
        </div>
      </div>

      {/* Section: Property */}
      <div className={styles.sectionDivider}>
        <h3 className={styles.sectionHeading}>Property</h3>

        <div className={styles.fieldGroup}>
          <span className={styles.fieldLabel}>Property type</span>
          <div className={styles.chipRow} role="radiogroup" aria-label="Property subtype">
            {PREDICTION_PROPERTY_TYPES.map((subtype) => {
              const isSelected = form.subtype === subtype;
              return (
                <button
                  key={subtype}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className={styles.chipBtn}
                  style={
                    isSelected
                      ? {
                          background: accentSoftBg,
                          borderColor: accentColor,
                          color: accentColor,
                          fontWeight: "var(--font-weight-medium)",
                        }
                      : undefined
                  }
                  onClick={() => onChangeForm((prev) => ({ ...prev, subtype }))}
                >
                  {subtype}
                </button>
              );
            })}
          </div>
        </div>

        <div className={styles.stepperGrid}>
          <div className={styles.fieldGroup}>
            <span className={styles.fieldLabel}>Bedrooms</span>
            <div className={styles.stepperBox}>
              <button
                type="button"
                className={styles.stepperBtn}
                aria-label="Decrease bedrooms"
                onClick={() =>
                  onChangeForm((prev) => ({
                    ...prev,
                    bedrooms: Math.max(0, prev.bedrooms - 1),
                  }))
                }
              >
                −
              </button>
              <span className={styles.stepperVal}>{form.bedrooms}</span>
              <button
                type="button"
                className={styles.stepperBtn}
                aria-label="Increase bedrooms"
                onClick={() =>
                  onChangeForm((prev) => ({
                    ...prev,
                    bedrooms: Math.min(8, prev.bedrooms + 1),
                  }))
                }
              >
                +
              </button>
            </div>
          </div>

          <div className={styles.fieldGroup}>
            <span className={styles.fieldLabel}>Bathrooms</span>
            <div className={styles.stepperBox}>
              <button
                type="button"
                className={styles.stepperBtn}
                aria-label="Decrease bathrooms"
                onClick={() =>
                  onChangeForm((prev) => ({
                    ...prev,
                    bathrooms: Math.max(0, prev.bathrooms - 1),
                  }))
                }
              >
                −
              </button>
              <span className={styles.stepperVal}>{form.bathrooms}</span>
              <button
                type="button"
                className={styles.stepperBtn}
                aria-label="Increase bathrooms"
                onClick={() =>
                  onChangeForm((prev) => ({
                    ...prev,
                    bathrooms: Math.min(6, prev.bathrooms + 1),
                  }))
                }
              >
                +
              </button>
            </div>
          </div>
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="prediction-land-size" className={styles.fieldLabel}>
            Land size (m²)
          </label>
          <div className={styles.inputBox}>
            <input
              id="prediction-land-size"
              type="number"
              min={0}
              className={styles.textInput}
              placeholder="e.g. 650"
              value={form.landSize}
              onChange={(e) =>
                onChangeForm((prev) => ({ ...prev, landSize: e.target.value }))
              }
            />
            <span
              style={{
                fontSize: "var(--font-size-12)",
                fontWeight: "var(--font-weight-semibold)",
                color: "var(--color-neutral-600)",
                letterSpacing: "0.6px",
              }}
            >
              m²
            </span>
          </div>
          <p className={styles.helperText}>Optional for apartments</p>
        </div>
      </div>

      <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 8, paddingTop: 4 }}>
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
          <span>{resultStatus === "loading" ? "Predicting..." : "Predict price"}</span>
        </button>
        <p className={styles.helperText} style={{ textAlign: "center" }}>
          Sample model output, indicative only, not a valuation.
        </p>
      </div>
    </section>
  );
};
