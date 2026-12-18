"use client";

import React, { useEffect, useRef, useState } from "react";
import styles from "./predictionLayout.module.css";
import { SearchIcon } from "./PredictionIcons";
import type { SuburbOption } from "./types";

interface AutocompleteApiRow {
  salCode2021: string;
  suburbName: string;
  stateCode: string;
  postcode: string | null;
}

interface SuburbAutocompleteFieldProps {
  value: string;
  stateCode: string;
  accentColor: string;
  accentSoftBg: string;
  showAllOption?: boolean;
  showSelectedChip?: boolean;
  helperText?: string;
  onSelect: (suburbName: string, postcode?: string, stateCode?: string) => void;
  onSuggestionsLoaded?: (options: SuburbOption[]) => void;
}

export const SuburbAutocompleteField: React.FC<SuburbAutocompleteFieldProps> = ({
  value,
  stateCode,
  accentColor,
  accentSoftBg,
  showAllOption = false,
  showSelectedChip = false,
  helperText,
  onSelect,
  onSuggestionsLoaded,
}) => {
  const [query, setQuery] = useState(value);
  const [isOpen, setIsOpen] = useState(false);
  const [options, setOptions] = useState<SuburbOption[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onSuggestionsLoadedRef = useRef(onSuggestionsLoaded);
  const cacheRef = useRef<Map<string, SuburbOption[]>>(new Map());

  onSuggestionsLoadedRef.current = onSuggestionsLoaded;

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setOptions([]);
      return;
    }

    const cacheKey = `${stateCode}|${trimmed.toLowerCase()}`;
    const cached = cacheRef.current.get(cacheKey);
    if (cached) {
      setOptions(cached);
      onSuggestionsLoadedRef.current?.(cached);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setIsLoading(true);
        const stateParam = stateCode ? `&state=${encodeURIComponent(stateCode)}` : "";
        const res = await fetch(
          `/api/suburbs/autocomplete?q=${encodeURIComponent(trimmed)}&limit=8${stateParam}`,
          { signal: controller.signal },
        );
        if (!res.ok) throw new Error("Autocomplete unavailable");

        const payload = (await res.json()) as { data?: AutocompleteApiRow[] };
        const rows = payload.data ?? [];
        const filtered = stateCode
          ? rows.filter((r) => r.stateCode.toUpperCase() === stateCode.toUpperCase())
          : rows;

        const mapped: SuburbOption[] = filtered.map((s) => ({
          salCode2021: s.salCode2021,
          suburbName: s.suburbName,
          stateCode: s.stateCode,
          postcode: s.postcode ?? "",
        }));

        cacheRef.current.set(cacheKey, mapped);
        setOptions(mapped);
        onSuggestionsLoadedRef.current?.(mapped);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setOptions([]);
        }
      } finally {
        setIsLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, isOpen, stateCode]);

  const displayedOptions = query.trim() ? options : [];
  const shouldShowDropdown = isOpen && (query.trim().length > 0 || showAllOption);

  return (
    <div ref={containerRef} className={styles.fieldGroup}>
      <label className={styles.fieldLabel}>Suburb</label>
      <div className={styles.inputBox}>
        <span style={{ color: "var(--color-neutral-400)", display: "flex" }}>
          <SearchIcon size={16} />
        </span>
        <input
          type="text"
          className={styles.textInput}
          placeholder={stateCode ? `Search suburb in ${stateCode}` : "Search suburb"}
          aria-label="Search suburb"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            const nextVal = e.target.value;
            setQuery(nextVal);
            setIsOpen(true);
            if (!nextVal.trim()) {
              onSelect("", "");
            }
          }}
        />
        {query && (
          <button
            type="button"
            aria-label="Clear suburb"
            onClick={() => {
              setQuery("");
              onSelect("", "");
              setIsOpen(false);
            }}
            style={{
              border: "none",
              background: "transparent",
              color: "var(--color-neutral-400)",
              cursor: "pointer",
              padding: 0,
              fontSize: 15,
              lineHeight: 1,
            }}
          >
            ×
          </button>
        )}
      </div>

      {shouldShowDropdown && (
        <div
          className={styles.dropdownMenu}
          role="listbox"
          aria-label="Suburb options"
          style={{
            position: "absolute",
            top: "100%",
            left: 0,
            right: 0,
            marginTop: 4,
            zIndex: "var(--z-dropdown, 100)",
            maxHeight: 240,
            overflowY: "auto",
          }}
        >
          {showAllOption && (
            <button
              type="button"
              role="option"
              aria-selected={!value}
              className={styles.dropdownOption}
              style={{
                fontWeight: !value ? "var(--font-weight-semibold)" : "var(--font-weight-regular)",
                justifyContent: "space-between",
              }}
              onClick={() => {
                onSelect("", "");
                setQuery("");
                setIsOpen(false);
              }}
            >
              <span>All Suburb</span>
              {!value && (
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path
                    d="M3.5 8.2L6.5 11.2L12.5 5.2"
                    stroke={accentColor}
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>
          )}

          {isLoading ? (
            <div style={{ padding: "8px 12px", fontSize: "var(--font-size-12)", color: "var(--color-neutral-500)" }}>
              Searching suburbs...
            </div>
          ) : displayedOptions.length === 0 ? (
            <div style={{ padding: "8px 12px", fontSize: "var(--font-size-12)", color: "var(--color-neutral-500)" }}>
              No matching suburbs found
            </div>
          ) : (
            displayedOptions.map((opt, idx) => {
              const isSelected = value.toLowerCase() === opt.suburbName.toLowerCase();
              const isHighlighted = hoveredIdx === idx || isSelected;
              return (
                <button
                  key={`${opt.salCode2021}-${opt.stateCode}`}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className={styles.dropdownOption}
                  style={{
                    justifyContent: "space-between",
                    background: isHighlighted ? accentColor : "transparent",
                    color: isHighlighted ? "var(--color-primary-contrast)" : "var(--color-text)",
                  }}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={() => {
                    onSelect(opt.suburbName, opt.postcode, opt.stateCode);
                    setQuery(opt.suburbName);
                    setIsOpen(false);
                  }}
                >
                  <span>{opt.suburbName}</span>
                  <span
                    style={{
                      fontSize: "var(--font-size-12)",
                      opacity: isHighlighted ? 0.9 : 0.65,
                    }}
                  >
                    {opt.stateCode}
                    {opt.postcode ? ` · ${opt.postcode}` : ""}
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}

      {showSelectedChip && value && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, paddingTop: 2 }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "4px 10px",
              borderRadius: "var(--radius-full)",
              background: accentSoftBg,
              color: accentColor,
              fontSize: "var(--font-size-12)",
              fontWeight: "var(--font-weight-semibold)",
              letterSpacing: "0.6px",
              lineHeight: "var(--line-height-16)",
            }}
          >
            <span>{value}</span>
            <button
              type="button"
              aria-label={`Remove ${value}`}
              onClick={() => {
                setQuery("");
                onSelect("", "");
              }}
              style={{
                border: "none",
                background: "transparent",
                color: accentColor,
                cursor: "pointer",
                padding: 0,
                display: "inline-flex",
                alignItems: "center",
                lineHeight: 1,
                fontSize: 13,
              }}
            >
              ×
            </button>
          </span>
        </div>
      )}

      {helperText && <p className={styles.helperText}>{helperText}</p>}
    </div>
  );
};
