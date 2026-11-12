"use client";

import React, { useEffect, useRef, useState } from "react";
import homeStyles from "./homeStyles";

export interface QualityFilters {
  observedOnly: boolean;
  minimumInputs: number;
  maximumMedianPrice: number;
  minimumSeifaDecile: number;
}

export const DEFAULT_QUALITY_FILTERS: QualityFilters = {
  observedOnly: false,
  minimumInputs: 3,
  maximumMedianPrice: 3.5,
  minimumSeifaDecile: 1,
};

interface FilterQualityRiskProps {
  filters: QualityFilters;
  onApply: (filters: QualityFilters) => void;
  onReset: () => void;
}

export function FilterQualityRisk({
  filters,
  onApply,
  onReset,
}: FilterQualityRiskProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(filters);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => setDraft(filters), [filters]);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeEscape);
    };
  }, [open]);

  const set = <K extends keyof QualityFilters>(key: K, value: QualityFilters[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };
  const rangeStyle: React.CSSProperties = {
    ...homeStyles.rangeInput,
    display: "block",
    marginTop: "var(--space-4)",
  };
  const labelStyle: React.CSSProperties = {
    ...homeStyles.filterLabel,
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
  };

  return (
    <div style={homeStyles.filterControl} ref={rootRef}>
      <button
        type="button"
        style={homeStyles.filterButton}
        data-node-id="366:21654"
        data-name="Button"
        aria-expanded={open}
        aria-controls="quality-risk-filter"
        onClick={() => setOpen((value) => !value)}
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
          data-node-id="I366:21654;1495:12903"
          data-name="Left icon"
        >
          <path d="M4 5h16l-6.5 7.5v5L10.5 19v-6.5L4 5z" />
        </svg>
        Filters
      </button>
      {open && (
        <section
          id="quality-risk-filter"
          style={homeStyles.filterPopover}
          aria-label="Quality and risk filters"
        >
          <header style={homeStyles.filterHeader}>
            <h3 style={{ margin: 0, fontSize: "var(--font-size-14)", fontWeight: "var(--font-weight-semibold)" }}>
              Quality &amp; Risk
            </h3>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close filters" style={closeButtonStyle}>
              <img src="/icons/icon-close.svg" width="18" height="18" alt="" />
            </button>
          </header>
          <label style={{ ...homeStyles.filterLabel, paddingTop: "var(--space-12)" }}>
            <span>Observed Data Quality Only</span>
            <input
              type="checkbox"
              checked={draft.observedOnly}
              onChange={(event) => set("observedOnly", event.target.checked)}
            />
          </label>
          <label style={labelStyle}>
            <span style={rangeTitleStyle}>
              Min Score Inputs <strong>{draft.minimumInputs}/5</strong>
            </span>
            <input
              type="range"
              min="0"
              max="5"
              step="1"
              value={draft.minimumInputs}
              style={rangeStyle}
              onChange={(event) => set("minimumInputs", Number(event.target.value))}
            />
          </label>
          <label style={labelStyle}>
            <span style={rangeTitleStyle}>
              Max Median Price <strong>${draft.maximumMedianPrice.toFixed(1)}m</strong>
            </span>
            <input
              type="range"
              min="0.5"
              max="5"
              step="0.1"
              value={draft.maximumMedianPrice}
              style={rangeStyle}
              onChange={(event) => set("maximumMedianPrice", Number(event.target.value))}
            />
          </label>
          <label style={labelStyle}>
            <span style={rangeTitleStyle}>
              Min ABS SEIFA Decile (CC BY) <strong>D{draft.minimumSeifaDecile}/10</strong>
            </span>
            <input
              type="range"
              min="1"
              max="10"
              step="1"
              value={draft.minimumSeifaDecile}
              style={rangeStyle}
              onChange={(event) => set("minimumSeifaDecile", Number(event.target.value))}
            />
          </label>
          <div style={{ ...labelStyle, color: "var(--color-text-muted)" }}>
            <span style={rangeTitleStyle}>Max Mapped Hazard (%) <strong>Data unavailable</strong></span>
            <input type="range" min="0" max="100" value="100" style={rangeStyle} disabled readOnly />
          </div>
          <footer style={homeStyles.filterActions}>
            <button
              type="button"
              style={textButtonStyle}
              onClick={() => {
                setDraft(DEFAULT_QUALITY_FILTERS);
                onReset();
              }}
            >
              Reset
            </button>
            <button
              type="button"
              style={applyButtonStyle}
              onClick={() => {
                onApply(draft);
                setOpen(false);
              }}
            >
              Apply
            </button>
          </footer>
        </section>
      )}
    </div>
  );
}

const rangeTitleStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "var(--space-8)",
};

const closeButtonStyle: React.CSSProperties = {
  display: "grid",
  width: 28,
  height: 28,
  placeItems: "center",
  padding: 0,
  border: "1px solid var(--color-neutral-100)",
  borderRadius: "var(--radius-input)",
  background: "var(--color-bg)",
  cursor: "pointer",
};

const textButtonStyle: React.CSSProperties = {
  minHeight: 28,
  padding: "0 var(--space-8)",
  border: 0,
  background: "transparent",
  color: "var(--color-text-muted)",
  cursor: "pointer",
  font: "inherit",
  fontSize: "var(--font-size-12)",
};

const applyButtonStyle: React.CSSProperties = {
  ...textButtonStyle,
  background: "var(--color-primary-900)",
  color: "var(--color-primary-contrast)",
  borderRadius: "var(--radius-input)",
};
