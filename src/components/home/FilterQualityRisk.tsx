"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AustraliaState, SuburbLeaderboardItem } from "@/types/market";
import homeStyles from "./homeStyles";
import { DropdownOption, SearchableDropdown } from "./SearchableDropdown";

export interface QualityFilters {
  state: AustraliaState;
  suburb: string;
  suburbs?: string[];
  maximumMedianPrice: number;
  minimumSeifaDecile: number; // minimum IRSAD decile (1-10)
  observedOnly?: boolean;
  minimumInputs?: number;
}

export const DEFAULT_QUALITY_FILTERS: QualityFilters = {
  state: "All Australia",
  suburb: "",
  suburbs: [],
  maximumMedianPrice: 5.0,
  minimumSeifaDecile: 1,
  observedOnly: false,
  minimumInputs: 0,
};

const STATES: AustraliaState[] = [
  "All Australia",
  "NSW",
  "VIC",
  "QLD",
  "WA",
  "SA",
  "TAS",
  "ACT",
  "NT",
];

const STATE_NAMES: Record<AustraliaState, string> = {
  "All Australia": "All Australia",
  NSW: "New South Wales (NSW)",
  VIC: "Victoria (VIC)",
  QLD: "Queensland (QLD)",
  WA: "Western Australia (WA)",
  SA: "South Australia (SA)",
  TAS: "Tasmania (TAS)",
  ACT: "Australian Capital Territory (ACT)",
  NT: "Northern Territory (NT)",
};

interface FilterQualityRiskProps {
  filters: QualityFilters;
  availableSuburbs?: string[];
  allSuburbs?: SuburbLeaderboardItem[];
  onApply: (filters: QualityFilters) => void;
  onReset: () => void;
}

export function FilterQualityRisk({
  filters,
  availableSuburbs = [],
  allSuburbs = [],
  onApply,
  onReset,
}: FilterQualityRiskProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<QualityFilters>(() => ({
    ...filters,
    suburbs: filters.suburbs ?? (filters.suburb ? [filters.suburb] : []),
  }));
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraft({
      ...filters,
      suburbs: filters.suburbs ?? (filters.suburb ? [filters.suburb] : []),
    });
  }, [filters]);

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

  const set = <K extends keyof QualityFilters>(
    key: K,
    value: QualityFilters[K],
  ) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const rangeStyle: React.CSSProperties = {
    ...homeStyles.rangeInput,
    display: "block",
    marginTop: "var(--space-4)",
    width: "100%",
  };

  const labelStyle: React.CSSProperties = {
    ...homeStyles.filterLabel,
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    gap: 4,
  };

  const selectStyle: React.CSSProperties = {
    height: 36,
    padding: "0 10px",
    borderRadius: 6,
    border: "1px solid var(--color-border)",
    background: "var(--color-bg)",
    color: "var(--color-text)",
    fontSize: 13,
    fontFamily: "inherit",
    outline: "none",
  };

  const irsadDecileLabels: Record<number, string> = {
    1: "D1+ (All Areas)",
    2: "D2+ (Decile 2+)",
    3: "D3+ (Decile 3+)",
    4: "D4+ (Above Average)",
    5: "D5+ (Decile 5+)",
    6: "D6+ (Decile 6+)",
    7: "D7+ (Advantaged)",
    8: "D8+ (Top 30%)",
    9: "D9+ (Top 20%)",
    10: "D10 (Top 10% Most Advantaged)",
  };

  const dynamicSuburbs = useMemo(() => {
    if (allSuburbs && allSuburbs.length > 0) {
      const filtered =
        draft.state === "All Australia"
          ? allSuburbs
          : allSuburbs.filter((s) => s.state === draft.state);
      const setNames = new Set(
        filtered
          .map((s) => s.suburb)
          .filter((name) => Boolean(name && name.trim())),
      );
      return Array.from(setNames).sort((a, b) => a.localeCompare(b));
    }
    return availableSuburbs;
  }, [allSuburbs, availableSuburbs, draft.state]);

  const stateOptions: DropdownOption[] = useMemo(() => {
    return STATES.map((st) => ({
      value: st,
      label: STATE_NAMES[st],
    }));
  }, []);

  const suburbOptions: DropdownOption[] = useMemo(() => {
    return [
      { value: "", label: "All Suburbs" },
      ...dynamicSuburbs.map((sub) => ({
        value: sub,
        label: sub,
      })),
    ];
  }, [dynamicSuburbs]);

  const handleStateChange = (nextState: AustraliaState) => {
    set("state", nextState);
    if (nextState === "All Australia") {
      set("suburbs", []);
      set("suburb", "");
      return;
    }
    // Filter out any suburbs in draft.suburbs that don't belong to the newly selected state
    if (allSuburbs && allSuburbs.length > 0) {
      const stateSuburbsSet = new Set(
        allSuburbs
          .filter((s) => s.state === nextState)
          .map((s) => s.suburb.toLowerCase()),
      );
      const nextSuburbs = (draft.suburbs ?? []).filter((sub) =>
        stateSuburbsSet.has(sub.toLowerCase()),
      );
      set("suburbs", nextSuburbs);
      set("suburb", nextSuburbs[0] ?? "");
    }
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
          style={{
            ...homeStyles.filterPopover,
            width: 310,
            padding: "16px 18px",
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
          aria-label="Quality and risk filters"
        >
          <header
            style={{
              ...homeStyles.filterHeader,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingBottom: 8,
              borderBottom: "1px solid var(--color-border)",
            }}
          >
            <h3
              style={{
                margin: 0,
                fontSize: 14,
                fontWeight: 700,
                color: "var(--color-text)",
              }}
            >
              Filter Leaderboard
            </h3>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close filters"
              style={closeButtonStyle}
            >
              <img src="/icons/icon-close.svg" width="16" height="16" alt="" />
            </button>
          </header>

          {/* 1. State (Dropdown) */}
          <div style={labelStyle}>
            <span style={rangeTitleStyle}>
              <span style={fieldTitleStyle}>State</span>
              <strong style={{ color: "var(--color-primary-900)", fontSize: 12 }}>
                {draft.state}
              </strong>
            </span>
            <SearchableDropdown
              value={draft.state}
              options={stateOptions}
              onChange={(val) => handleStateChange(val as AustraliaState)}
              placeholder="Select state"
              searchPlaceholder="Search state..."
              dataNodeId="599:41722"
              dataName="Dropdown / State"
            />
          </div>

          {/* 2. Suburb (Dropdown / Multi-select - Only active when a specific state is selected) */}
          {draft.state !== "All Australia" ? (
            <div style={labelStyle}>
              <span style={rangeTitleStyle}>
                <span style={fieldTitleStyle}>
                  Suburbs {draft.suburbs && draft.suburbs.length > 0 ? `(${draft.suburbs.length})` : ""}
                </span>
                {draft.suburbs && draft.suburbs.length > 0 && (
                  <button
                    type="button"
                    style={{
                      border: 0,
                      background: "transparent",
                      color: "var(--color-danger-900)",
                      fontSize: 11,
                      cursor: "pointer",
                      padding: 0,
                    }}
                    onClick={() => {
                      set("suburbs", []);
                      set("suburb", "");
                    }}
                  >
                    Clear all
                  </button>
                )}
              </span>
              <SearchableDropdown
                multiSelect
                values={draft.suburbs ?? []}
                options={suburbOptions}
                onValuesChange={(vals) => {
                  set("suburbs", vals);
                  set("suburb", vals[0] ?? "");
                }}
                placeholder="All Suburbs (Multi-select)"
                searchPlaceholder={`Search ${draft.state} suburbs...`}
                dataNodeId="599:31145"
                dataName="Dropdown / Suburbs"
              />
            </div>
          ) : (
            <div style={{ ...labelStyle, opacity: 0.6 }}>
              <span style={rangeTitleStyle}>
                <span style={fieldTitleStyle}>Suburb</span>
                <span style={{ fontSize: 11, color: "var(--color-text-muted)" }}>
                  Disabled
                </span>
              </span>
              <div
                style={{
                  ...selectStyle,
                  display: "flex",
                  alignItems: "center",
                  color: "var(--color-text-muted)",
                  background: "var(--color-neutral-50, #F4F5FA)",
                  cursor: "not-allowed",
                  fontSize: 12,
                  userSelect: "none",
                }}
                title="Select a specific state above to filter suburbs"
              >
                Select a state first to filter suburbs...
              </div>
            </div>
          )}

          {/* 3. Max Median Price */}
          <label style={labelStyle}>
            <span style={rangeTitleStyle}>
              <span style={fieldTitleStyle}>Max Median Price</span>
              <strong style={{ color: "var(--color-primary-900)", fontSize: 13 }}>
                {draft.maximumMedianPrice >= 5.0
                  ? "No Limit"
                  : `$${draft.maximumMedianPrice.toFixed(1)}m`}
              </strong>
            </span>
            <input
              type="range"
              min="0.5"
              max="5.0"
              step="0.1"
              value={draft.maximumMedianPrice}
              style={rangeStyle}
              onChange={(event) =>
                set("maximumMedianPrice", Number(event.target.value))
              }
            />
          </label>

          {/* 4. IRSAD */}
          <label style={labelStyle}>
            <span style={rangeTitleStyle}>
              <span style={fieldTitleStyle}>Min IRSAD Decile</span>
              <strong style={{ color: "var(--color-primary-900)", fontSize: 13 }}>
                Decile {draft.minimumSeifaDecile}
              </strong>
            </span>
            <input
              type="range"
              min="1"
              max="10"
              step="1"
              value={draft.minimumSeifaDecile}
              style={rangeStyle}
              onChange={(event) =>
                set("minimumSeifaDecile", Number(event.target.value))
              }
            />
            <span
              style={{
                fontSize: 10,
                color: "var(--color-text-muted)",
                marginTop: 2,
              }}
            >
              {irsadDecileLabels[draft.minimumSeifaDecile] ?? ""}
            </span>
          </label>

          <footer
            style={{
              ...homeStyles.filterActions,
              display: "flex",
              justifyContent: "flex-end",
              gap: 8,
              paddingTop: 8,
              borderTop: "1px solid var(--color-border)",
            }}
          >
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

const fieldTitleStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 600,
  color: "var(--color-text)",
};

const rangeTitleStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "var(--space-8)",
};

const closeButtonStyle: React.CSSProperties = {
  display: "grid",
  width: 24,
  height: 24,
  placeItems: "center",
  padding: 0,
  border: "1px solid var(--color-border)",
  borderRadius: 6,
  background: "transparent",
  cursor: "pointer",
};

const textButtonStyle: React.CSSProperties = {
  minHeight: 30,
  padding: "0 12px",
  border: "1px solid var(--color-border)",
  borderRadius: 6,
  background: "transparent",
  color: "var(--color-text-muted)",
  cursor: "pointer",
  font: "inherit",
  fontSize: 12,
  fontWeight: 500,
};

const applyButtonStyle: React.CSSProperties = {
  minHeight: 30,
  padding: "0 14px",
  border: 0,
  background: "var(--color-primary-900)",
  color: "#FFFFFF",
  borderRadius: 6,
  cursor: "pointer",
  font: "inherit",
  fontSize: 12,
  fontWeight: 600,
};
