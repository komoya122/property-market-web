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

const pinStyle: React.CSSProperties = {
  position: "absolute",
  zIndex: 1,
  top: "50%",
  left: 8,
  transform: "translateY(-50%)",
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
    <div style={homeStyles.selectWrap} ref={ref}>
      <span style={pinStyle} aria-hidden="true">
        <img src="/icons/icon-map-pin.svg" width="10.5" height="13.2" alt="" />
      </span>
      <button
        type="button"
        style={homeStyles.selectButton}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
      >
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {STATE_NAMES[value]}
        </span>
        <span aria-hidden="true">
          <img src="/icons/icon-chevron-down.svg" width="9.5" height="5.5" alt="" />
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
