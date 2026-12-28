"use client";

import React from "react";
import styles from "./profileLayout.module.css";
import { CheckIcon } from "./ProfileIcons";

interface ThemePreviewSelectorProps {
  value: "light" | "dark";
  onChange: (next: "light" | "dark") => void;
}

export const ThemePreviewSelector: React.FC<ThemePreviewSelectorProps> = ({
  value,
  onChange,
}) => {
  return (
    <div className={styles.themeGrid} role="radiogroup" aria-label="Theme">
      <button
        type="button"
        role="radio"
        aria-checked={value === "light"}
        onClick={() => onChange("light")}
        className={`${styles.themeCard} ${
          value === "light" ? styles.themeCardActive : ""
        }`}
      >
        {value === "light" && (
          <span className={styles.themeCheck} aria-hidden="true">
            <CheckIcon />
          </span>
        )}
        <div className={styles.themePreviewLight} aria-hidden="true">
          <div className={styles.previewRailLight} />
          <div className={styles.previewMain}>
            <div className={styles.previewBarAccent} />
            <div className={styles.previewBoxLight} />
          </div>
        </div>
        <span className={styles.themeLabel}>Light</span>
      </button>

      <button
        type="button"
        role="radio"
        aria-checked={value === "dark"}
        onClick={() => onChange("dark")}
        className={`${styles.themeCard} ${
          value === "dark" ? styles.themeCardActive : ""
        }`}
      >
        {value === "dark" && (
          <span className={styles.themeCheck} aria-hidden="true">
            <CheckIcon />
          </span>
        )}
        <div className={styles.themePreviewDark} aria-hidden="true">
          <div className={styles.previewRailDark} />
          <div className={styles.previewMain}>
            <div className={styles.previewBarAccent} />
            <div className={styles.previewBoxDark} />
          </div>
        </div>
        <span className={styles.themeLabel}>Dark</span>
      </button>
    </div>
  );
};
