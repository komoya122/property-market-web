"use client";

import React from "react";
import styles from "./predictionLayout.module.css";
import { PREDICTION_STATES, type PredictionStateCode } from "./types";

interface StateSegmentedFieldProps {
  value: PredictionStateCode | "";
  accentColor: string;
  ariaLabel: string;
  onSelect: (nextState: PredictionStateCode | "") => void;
}

export const StateSegmentedField: React.FC<StateSegmentedFieldProps> = ({
  value,
  accentColor,
  ariaLabel,
  onSelect,
}) => (
  <div className={styles.fieldGroup}>
    <span className={styles.fieldLabel}>State</span>
    <div className={styles.stateSegmented} role="radiogroup" aria-label={ariaLabel}>
      {PREDICTION_STATES.map((st) => {
        const isActive = value === st.code;
        return (
          <button
            key={st.code}
            type="button"
            role="radio"
            aria-checked={isActive}
            title={`${st.code} — ${st.name}`}
            className={styles.statePill}
            style={{
              background: isActive ? accentColor : "transparent",
              color: isActive ? "var(--color-primary-contrast)" : "var(--color-neutral-500)",
            }}
            onClick={() => onSelect(isActive ? "" : st.code)}
          >
            {st.code}
          </button>
        );
      })}
    </div>
  </div>
);
