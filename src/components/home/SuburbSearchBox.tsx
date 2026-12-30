"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import homeStyles from "./homeStyles";

interface AutocompleteSuggestion {
  salCode2021: string;
  suburbName: string;
  stateCode: string;
  stateName: string;
  postcode: string | null;
  centroidLat: number | null;
  centroidLon: number | null;
}

interface SuburbSearchBoxProps {
  value: string;
  onChange: (value: string) => void;
  onSelectSuggestion?: (suggestion: AutocompleteSuggestion) => void;
}

function getHighlightParts(label: string, query: string) {
  const normalizedQuery = query.trim();
  if (!normalizedQuery) {
    return [{ value: label, match: false }];
  }

  const index = label.toLowerCase().indexOf(normalizedQuery.toLowerCase());
  if (index === -1) {
    return [{ value: label, match: false }];
  }

  return [
    { value: label.slice(0, index), match: false },
    { value: label.slice(index, index + normalizedQuery.length), match: true },
    { value: label.slice(index + normalizedQuery.length), match: false },
  ];
}

export function SuburbSearchBox({
  value,
  onChange,
  onSelectSuggestion,
}: SuburbSearchBoxProps) {
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<AutocompleteSuggestion[]>([]);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [isLoading, setIsLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const skipNextFetchRef = useRef(false);

  useEffect(() => {
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      setSuggestions([]);
      setOpen(false);
      setHighlightedIndex(-1);
      return;
    }

    if (!value.trim()) {
      setSuggestions([]);
      setOpen(false);
      setHighlightedIndex(-1);
      return;
    }

    const timeoutId = window.setTimeout(async () => {
      try {
        setIsLoading(true);
        const response = await fetch(
          `/api/suburbs/autocomplete?q=${encodeURIComponent(value.trim())}&limit=6`,
        );
        if (!response.ok) {
          throw new Error("Autocomplete unavailable");
        }
        const payload = (await response.json()) as {
          data?: AutocompleteSuggestion[];
        };
        const nextSuggestions = payload.data ?? [];
        setSuggestions(nextSuggestions);
        setOpen(nextSuggestions.length > 0);
        setHighlightedIndex(nextSuggestions.length > 0 ? 0 : -1);
      } catch {
        setSuggestions([]);
        setOpen(false);
        setHighlightedIndex(-1);
      } finally {
        setIsLoading(false);
      }
    }, 180);

    return () => window.clearTimeout(timeoutId);
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: MouseEvent | PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const closeEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        setHighlightedIndex(-1);
      }
    };

    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeEscape);
    };
  }, [open]);

  const applySuggestion = (suggestion: AutocompleteSuggestion) => {
    const nextValue = suggestion.suburbName;
    skipNextFetchRef.current = true;
    onChange(nextValue);
    setOpen(false);
    setHighlightedIndex(-1);
    setSuggestions([]);
    onSelectSuggestion?.(suggestion);
  };

  const validSuggestions = useMemo(() => suggestions.slice(0, 6), [suggestions]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || validSuggestions.length === 0) {
      if (event.key === "Enter" && value.trim()) {
        onChange(value.trim());
      }
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlightedIndex((current) => (current + 1) % validSuggestions.length);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlightedIndex((current) => (current <= 0 ? validSuggestions.length - 1 : current - 1));
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      const selected = validSuggestions[highlightedIndex >= 0 ? highlightedIndex : 0];
      if (selected) {
        applySuggestion(selected);
      }
      return;
    }

    if (event.key === "Escape") {
      setOpen(false);
      setHighlightedIndex(-1);
    }
  };

  return (
    <div
      style={homeStyles.searchWrap}
      ref={ref}
      data-node-id="116:94"
      data-name="Search Bar"
    >
      <span
        style={{
          position: "absolute",
          left: 12,
          display: "flex",
          alignItems: "center",
          pointerEvents: "none",
        }}
        aria-hidden="true"
        data-node-id="116:95"
        data-name="icon/search"
      >
        <svg width="15" height="15" viewBox="0 0 13 13" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M9.75 5.25C9.75 7.73528 7.73528 9.75 5.25 9.75C2.76472 9.75 0.75 7.73528 0.75 5.25C0.75 2.76472 2.76472 0.75 5.25 0.75C7.73528 0.75 9.75 2.76472 9.75 5.25Z"
            stroke="var(--color-text-muted)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M8.75 8.75L12.25 12.25"
            stroke="var(--color-text-muted)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <input
        style={homeStyles.searchInput}
        type="search"
        role="combobox"
        placeholder="Search suburb"
        value={value}
        onChange={(event) => {
          skipNextFetchRef.current = false;
          onChange(event.target.value);
        }}
        onFocus={() => value.trim() && suggestions.length > 0 && setOpen(true)}
        onKeyDown={handleKeyDown}
        aria-label="Search suburb"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls="suburb-search-suggestions"
        data-node-id="116:99"
      />
      {open && (
        <div
          id="suburb-search-suggestions"
          role="listbox"
          aria-label="Suburb suggestions"
          style={{
            position: "absolute",
            zIndex: 150,
            top: "calc(100% + 4px)",
            left: 0,
            right: 0,
            overflow: "hidden",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius-input)",
            background: "var(--color-bg)",
            boxShadow: "var(--shadow-md)",
            padding: "var(--space-4)",
          }}
        >
          {isLoading ? (
            <div style={{ padding: "var(--space-8)", color: "var(--color-text-muted)", fontSize: "var(--font-size-10)" }}>
              Searching…
            </div>
          ) : validSuggestions.length > 0 ? (
            validSuggestions.map((suggestion, index) => {
              const isActive = highlightedIndex === index;
              const label = `${suggestion.suburbName}, ${suggestion.stateCode}`;
              return (
                <button
                  key={suggestion.salCode2021}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  onClick={() => applySuggestion(suggestion)}
                  style={{
                    display: "flex",
                    width: "100%",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "var(--space-8)",
                    padding: "var(--space-8)",
                    border: 0,
                    borderRadius: 4,
                    background: isActive ? "var(--color-table-row-selected)" : "transparent",
                    color: "var(--color-text)",
                    textAlign: "left",
                    cursor: "pointer",
                    fontFamily: "inherit",
                    fontSize: "var(--font-size-12)",
                  }}
                >
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {getHighlightParts(label, value).map((part, partIndex) => (
                      <span
                        key={`${suggestion.salCode2021}-${partIndex}`}
                        style={{
                          color: part.match ? "var(--color-primary)" : "inherit",
                          fontWeight: part.match ? 600 : 400,
                        }}
                      >
                        {part.value}
                      </span>
                    ))}
                  </span>
                  <span style={{ color: "var(--color-text-muted)", fontSize: "var(--font-size-10)" }}>
                    {suggestion.postcode ?? suggestion.stateCode}
                  </span>
                </button>
              );
            })
          ) : (
            <div style={{ padding: "var(--space-8)", color: "var(--color-text-muted)", fontSize: "var(--font-size-10)" }}>
              No suburb found
            </div>
          )}
        </div>
      )}
    </div>
  );
}
