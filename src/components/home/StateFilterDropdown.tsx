"use client";

import React, { useEffect, useRef, useState } from "react";
import { AustraliaState } from "@/types/market";
import homeStyles from "./homeStyles";

interface StateFilterDropdownProps {
  value: AustraliaState;
  onChange: (value: AustraliaState) => void;
}

const STATES: AustraliaState[] = [
  "All Australia", "NSW", "VIC", "QLD", "WA", "SA", "TAS", "ACT", "NT",
];
const STATE_NAMES: Record<AustraliaState, string> = {
  "All Australia": "All Australia",
  NSW: "New South Wales",
  VIC: "Victoria",
  QLD: "Queensland",
  WA: "Western Australia",
  SA: "South Australia",
  TAS: "Tasmania",
  ACT: "Australian Capital Territory",
  NT: "Northern Territory",
};

export function StateFilterDropdown({ value, onChange }: StateFilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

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
      data-node-id="116:28"
      data-name="Dropdown / State Filter"
    >
      <button
        type="button"
        style={homeStyles.selectButton}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <div
          style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0, overflow: "hidden" }}
          data-node-id="116:29"
          data-name="Value"
        >
          <span style={{ display: "flex", alignItems: "center", flexShrink: 0 }} aria-hidden="true" data-node-id="116:30" data-name="icon/map-pin">
            <svg width="13" height="15" viewBox="0 0 10.5 13.2" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M5.25 12.45C5.25 12.45 9.75 8.75 9.75 5.25C9.75 4.05653 9.27589 2.91193 8.43198 2.06802C7.58807 1.22411 6.44347 0.75 5.25 0.75C4.05653 0.75 2.91193 1.22411 2.06802 2.06802C1.22411 2.91193 0.75 4.05653 0.75 5.25C0.75 8.75 5.25 12.45 5.25 12.45Z"
                stroke="var(--color-text-muted)"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M6.85 5.25C6.85 6.13366 6.13366 6.85 5.25 6.85C4.36634 6.85 3.65 6.13366 3.65 5.25C3.65 4.36634 4.36634 3.65 5.25 3.65C6.13366 3.65 6.85 4.36634 6.85 5.25Z"
                stroke="var(--color-text-muted)"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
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
            data-node-id="116:34"
          >
            {STATE_NAMES[value]}
          </span>
        </div>
        <span
          style={{ display: "flex", alignItems: "center", flexShrink: 0 }}
          aria-hidden="true"
          data-node-id="116:35"
          data-name="icon/chevron-down"
        >
          <svg width="10" height="6" viewBox="0 0 9.5 5.5" fill="none" xmlns="http://www.w3.org/2000/svg">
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
        <div style={homeStyles.selectMenu} role="listbox" aria-label="Select state">
          {STATES.map((state) => (
            <button
              type="button"
              key={state}
              role="option"
              aria-selected={value === state}
              style={{
                ...homeStyles.selectOption,
                ...(value === state ? homeStyles.selectOptionActive : {}),
              }}
              onClick={() => {
                onChange(state);
                setOpen(false);
              }}
            >
              <span>{STATE_NAMES[state]}</span>
              {value === state && <span aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
