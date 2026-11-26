"use client";

import React, { useEffect, useRef, useState } from "react";
import { PropertyType } from "@/types/market";
import homeStyles from "@/components/home/homeStyles";

interface YearFilterDropdownProps {
  value: string;
  onChange: (value: string) => void;
  years?: string[];
  propertyType?: PropertyType;
}

const DEFAULT_AVAILABLE_YEARS = [
  "2026",
  "2025",
  "2024",
  "2023",
  "2022",
  "2021",
];

export function YearFilterDropdown({
  value,
  onChange,
  years,
  propertyType = "houses",
}: YearFilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const rawYears = years && years.length > 0 ? years : DEFAULT_AVAILABLE_YEARS;
  const availableYears = rawYears.filter((y) => {
    const num = parseInt(y, 10);
    return num >= 2021 && num <= 2026;
  });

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
      style={homeStyles.yearSelectWrap}
      ref={ref}
      data-node-id="571:17246"
      data-name="Dropdown / State Filter"
    >
      <button
        type="button"
        style={homeStyles.yearSelectButton}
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
          data-node-id="I571:17246;116:29"
          data-name="Value"
        >
          <span
            style={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
              fontSize: 14,
              fontWeight: 500,
              lineHeight: "20px",
              color: "var(--color-text)",
            }}
            data-node-id="I571:17246;116:34"
          >
            {value}
          </span>
        </div>
        <span
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            width: 16,
            height: 16,
          }}
          aria-hidden="true"
          data-node-id="I571:17246;116:35"
          data-name="icon/chevron-down"
        >
          <svg
            width="10"
            height="6"
            viewBox="0 0 9.5 5.5"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            style={{
              transform: open ? "rotate(180deg)" : "none",
              transition: "transform var(--transition-fast)",
            }}
          >
            <path
              d="M0.75 0.75L4.75 4.75L8.75 0.75"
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
            const activeBg =
              propertyType === "units"
                ? "var(--color-secondary-50)"
                : "var(--color-primary-50)";
            const activeColor =
              propertyType === "units"
                ? "var(--color-secondary-900)"
                : "var(--color-primary-900)";

            return (
              <li key={year} role="option" aria-selected={selected}>
                <button
                  type="button"
                  style={{
                    ...homeStyles.selectOption,
                    background: selected ? activeBg : "transparent",
                    color: selected ? activeColor : "var(--color-text)",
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
                        color: activeColor,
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
