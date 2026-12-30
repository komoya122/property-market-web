"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AustraliaState, PropertyType, SuburbLeaderboardItem } from "@/types/market";
import homeStyles from "@/components/home/homeStyles";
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
  "All Australia": "All State",
  NSW: "New South Wales",
  VIC: "Victoria",
  QLD: "Queensland",
  WA: "Western Australia",
  SA: "South Australia",
  TAS: "Tasmania",
  ACT: "Australian Capital Territory",
  NT: "Northern Territory",
};

interface FilterQualityRiskProps {
  filters: QualityFilters;
  availableSuburbs?: string[];
  allSuburbs?: SuburbLeaderboardItem[];
  selectedState?: AustraliaState;
  initialOpen?: boolean;
  propertyType?: PropertyType;
  onApply: (filters: QualityFilters) => void;
  onReset: () => void;
}

export function FilterQualityRisk({
  filters,
  availableSuburbs = [],
  allSuburbs = [],
  selectedState = "All Australia",
  initialOpen = false,
  propertyType = "houses",
  onApply,
  onReset,
}: FilterQualityRiskProps) {
  const [open, setOpen] = useState(initialOpen);
  const effectiveInitialState =
    selectedState !== "All Australia" ? selectedState : filters.state;

  const [draft, setDraft] = useState<QualityFilters>(() => ({
    ...filters,
    state: effectiveInitialState,
    suburbs: filters.suburbs ?? (filters.suburb ? [filters.suburb] : []),
  }));
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const nextState =
      selectedState !== "All Australia" ? selectedState : filters.state;
    setDraft({
      ...filters,
      state: nextState,
      suburbs: filters.suburbs ?? (filters.suburb ? [filters.suburb] : []),
    });
  }, [filters, selectedState]);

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
      label: st === "All Australia" ? "All State" : STATE_NAMES[st],
    }));
  }, []);

  const suburbOptions: DropdownOption[] = useMemo(() => {
    return [
      { value: "", label: "All Suburb" },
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

  const pricePercent = Math.min(
    100,
    Math.max(0, ((draft.maximumMedianPrice - 0.5) / (5.0 - 0.5)) * 100),
  );
  const irsadPercent = Math.min(
    100,
    Math.max(0, ((draft.minimumSeifaDecile - 1) / (10 - 1)) * 100),
  );

  const isUnits = propertyType === "units";
  const sliderActiveColor = isUnits
    ? "var(--color-secondary-900)"
    : "var(--color-primary-900)";

  return (
    <div
      style={{
        ...homeStyles.filterControl,
        position: "relative",
        zIndex: open ? "var(--z-popover, 600)" : 1,
      }}
      ref={rootRef}
    >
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
            position: "absolute",
            zIndex: "var(--z-popover, 600)",
            top: "calc(100% + 8px)",
            right: 0,
            width: 302,
            boxSizing: "border-box",
            padding: "14px 16px",
            border: "1px solid var(--color-border)",
            borderRadius: 15,
            background: "var(--color-bg)",
            boxShadow: "var(--shadow-floating)",
            display: "flex",
            flexDirection: "column",
            gap: 12,
            fontFamily: 'var(--font-body), sans-serif',
          }}
          aria-label="Quality and risk filters"
          data-node-id="375:36379"
          data-name="Filter Quality & Risk"
          data-property-type={propertyType}
        >
          {/* Header (Figma I375:36379;375:36314) */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingBottom: 8,
              borderBottom: "1px solid var(--color-border)",
              width: "100%",
              boxSizing: "border-box",
            }}
            data-node-id="I375:36379;375:36314"
          >
            <span
              style={{
                fontSize: 14,
                fontWeight: 600,
                lineHeight: "20px",
                color: "var(--color-text)",
                fontFamily: 'var(--font-body), sans-serif',
              }}
              data-node-id="I375:36379;375:36315"
            >
              Quality & Risk
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close filters"
              style={{
                width: 28,
                height: 28,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid var(--color-border)",
                borderRadius: 8,
                background: "var(--color-surface)",
                color: "var(--color-text)",
                cursor: "pointer",
                padding: 0,
              }}
              data-node-id="I375:36379;375:36316"
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path
                  d="M13.5 4.5L4.5 13.5M4.5 4.5L13.5 13.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>

          {/* Form Content (Figma I375:36379;375:36313) */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 15,
              paddingBottom: 15,
              borderBottom: "1px solid var(--color-border)",
              width: "100%",
              boxSizing: "border-box",
            }}
            data-node-id="I375:36379;375:36313"
          >
            {/* 1. State (Figma I375:36379;596:25715) */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 4,
                width: "100%",
              }}
              data-node-id="I375:36379;596:25715"
            >
              <label
                style={{
                  fontSize: 12,
                  fontWeight: 400,
                  lineHeight: "18px",
                  color: "var(--color-text)",
                  fontFamily: 'var(--font-body), sans-serif',
                }}
                data-node-id="I375:36379;596:25716"
              >
                State
              </label>
              <SearchableDropdown
                value={draft.state}
                options={stateOptions}
                onChange={(val) => handleStateChange(val as AustraliaState)}
                placeholder="All States"
                searchPlaceholder="Search state"
                dataNodeId="599:41722"
                dataName="Dropdown / State Filter"
                propertyType={propertyType}
              />
            </div>

            {/* 2. Suburb (Figma I375:36379;596:25696) */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 4,
                width: "100%",
              }}
              data-node-id="I375:36379;596:25696"
            >
              <label
                style={{
                  fontSize: 12,
                  fontWeight: 400,
                  lineHeight: "18px",
                  color: "var(--color-text)",
                  fontFamily: 'var(--font-body), sans-serif',
                }}
                data-node-id="I375:36379;596:25652"
              >
                Suburb
              </label>
              <SearchableDropdown
                multiSelect
                values={draft.suburbs ?? []}
                options={suburbOptions}
                onValuesChange={(vals) => {
                  set("suburbs", vals);
                  set("suburb", vals[0] ?? "");
                }}
                placeholder="All Suburbs"
                searchPlaceholder="Search suburb"
                dataNodeId="599:31145"
                dataName="Dropdown / Suburbs"
                propertyType={propertyType}
              />
            </div>

            {/* 3 & 4. Sliders Container (Figma I375:36379;375:36318) */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 10,
                width: "100%",
              }}
              data-node-id="I375:36379;375:36318"
            >
              {/* Max Median Price (Figma I375:36379;375:36332) */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  width: "100%",
                }}
                data-node-id="I375:36379;375:36332"
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: 12,
                    lineHeight: "18px",
                    width: "100%",
                    fontFamily: 'var(--font-body), sans-serif',
                  }}
                  data-node-id="I375:36379;375:36333"
                >
                  <span
                    style={{ fontWeight: 400, color: "var(--color-text-muted)" }}
                    data-node-id="I375:36379;375:36334"
                  >
                    Max Median Price
                  </span>
                  <span
                    style={{ fontWeight: 700, color: "var(--color-text)" }}
                    data-node-id="I375:36379;375:36335"
                  >
                    ${draft.maximumMedianPrice.toFixed(1)}
                  </span>
                </div>
                <div
                  style={{
                    position: "relative",
                    width: "100%",
                    height: 18,
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <input
                    type="range"
                    min="0.5"
                    max="5.0"
                    step="0.1"
                    value={draft.maximumMedianPrice}
                    onChange={(event) =>
                      set("maximumMedianPrice", Number(event.target.value))
                    }
                    className="figma-range-slider"
                    data-property-type={propertyType}
                    style={{
                      background: `linear-gradient(to right, ${sliderActiveColor} 0%, ${sliderActiveColor} ${pricePercent}%, var(--color-border) ${pricePercent}%, var(--color-border) 100%)`,
                    }}
                    aria-label="Max Median Price"
                  />
                </div>
              </div>

              {/* IRSAD (Figma I375:36379;375:36341) */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  width: "100%",
                }}
                data-node-id="I375:36379;375:36341"
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: 12,
                    lineHeight: "18px",
                    width: "100%",
                    fontFamily: 'var(--font-body), sans-serif',
                  }}
                  data-node-id="I375:36379;375:36342"
                >
                  <span
                    style={{ fontWeight: 400, color: "var(--color-text-muted)" }}
                    data-node-id="I375:36379;375:36343"
                  >
                    IRSAD
                  </span>
                  <span
                    style={{ fontWeight: 700, color: "var(--color-text)" }}
                    data-node-id="I375:36379;375:36344"
                  >
                    {draft.minimumSeifaDecile}
                  </span>
                </div>
                <div
                  style={{
                    position: "relative",
                    width: "100%",
                    height: 18,
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <input
                    type="range"
                    min="1"
                    max="10"
                    step="1"
                    value={draft.minimumSeifaDecile}
                    onChange={(event) =>
                      set("minimumSeifaDecile", Number(event.target.value))
                    }
                    className="figma-range-slider"
                    data-property-type={propertyType}
                    style={{
                      background: `linear-gradient(to right, ${sliderActiveColor} 0%, ${sliderActiveColor} ${irsadPercent}%, var(--color-border) ${irsadPercent}%, var(--color-border) 100%)`,
                    }}
                    aria-label="IRSAD"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Footer Actions (Figma I375:36379;375:36359) */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
              boxSizing: "border-box",
            }}
            data-node-id="I375:36379;375:36359"
          >
            <button
              type="button"
              onClick={() => {
                setDraft(DEFAULT_QUALITY_FILTERS);
                onReset();
              }}
              style={{
                border: "none",
                background: "transparent",
                color: "var(--color-text-muted)",
                fontSize: 12,
                fontWeight: 500,
                lineHeight: "16px",
                cursor: "pointer",
                padding: 0,
                fontFamily: 'var(--font-body), sans-serif',
              }}
              data-node-id="I375:36379;375:36360"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => {
                onApply(draft);
                setOpen(false);
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                background: isUnits
                  ? "var(--color-secondary-900)"
                  : "var(--color-primary-900)",
                color: "var(--color-neutral-50)",
                borderRadius: 8,
                border: "none",
                minHeight: 24,
                padding: "3px 10px",
                fontSize: 12,
                fontWeight: 500,
                lineHeight: "16px",
                cursor: "pointer",
                fontFamily: 'var(--font-body), sans-serif',
              }}
              data-node-id="I375:36379;375:36361"
              data-name="Button"
            >
              Apply
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
