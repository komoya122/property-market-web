"use client";

import React, { useEffect, useRef, useState } from "react";
import homeStyles from "./homeStyles";

interface YearFilterDropdownProps {
  value: string;
  onChange: (value: string) => void;
  years?: string[];
}

const DEFAULT_AVAILABLE_YEARS = [
  "2026",
  "2025",
  "2024",
  "2023",
  "2022",
  "2021",
  "2020",
];

export function YearFilterDropdown({ value, onChange, years }: YearFilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const availableYears = years && years.length > 0 ? years : DEFAULT_AVAILABLE_YEARS;

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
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

  return (
    <div
      style={homeStyles.selectWrap}
      ref={ref}
      data-name="Dropdown / Year Filter"
    >
      <button
        type="button"
        style={homeStyles.selectButton}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Filter by year"
        onClick={() => setOpen((current) => !current)}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            minWidth: 0,
            overflow: "hidden",
          }}
        >
          {/* Calendar Icon */}
          <span
            style={{ display: "flex", alignItems: "center", flexShrink: 0 }}
            aria-hidden="true"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--color-text-muted)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          </span>
          <span
            style={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              fontSize: 14,
              fontWeight: 500,
              color: "var(--color-text)",
            }}
          >
            {value}
          </span>
        </div>
        <span
          style={{ display: "flex", alignItems: "center", flexShrink: 0 }}
          aria-hidden="true"
        >
          <svg
            width="10"
            height="6"
            viewBox="0 0 10 6"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            style={{
              transform: open ? "rotate(180deg)" : "none",
              transition: "transform var(--transition-fast)",
            }}
          >
            <path
              d="M1 1L5 5L9 1"
              stroke="var(--color-text-muted)"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </button>

      {open && (
        <ul
          style={{
            ...homeStyles.selectMenu,
            maxHeight: 280,
            overflowY: "auto",
          }}
          role="listbox"
        >
          {availableYears.map((year) => {
            const selected = year === value;
            return (
              <li key={year} role="option" aria-selected={selected}>
                <button
                  type="button"
                  style={{
                    ...homeStyles.selectOption,
                    background: selected ? "var(--color-primary-50)" : "transparent",
                    color: selected ? "var(--color-primary-900)" : "var(--color-text)",
                    fontWeight: selected ? 600 : 500,
                  }}
                  onClick={() => {
                    onChange(year);
                    setOpen(false);
                  }}
                >
                  <span>{year}</span>
                  {selected && (
                    <span
                      style={{
                        display: "flex",
                        alignItems: "center",
                        color: "var(--color-primary-900)",
                      }}
                      aria-hidden="true"
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
