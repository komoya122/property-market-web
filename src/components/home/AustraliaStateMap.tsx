"use client";

import React, { useState } from "react";
import { MapStateFeature } from "@/lib/geo/topojsonLoader";
import { AustraliaState } from "@/types/market";

interface AustraliaStateMapProps {
  states: MapStateFeature[];
  hoveredStateCode: AustraliaState | null;
  onStateSelect: (state: AustraliaState) => void;
}

const STATE_CODES = new Set<AustraliaState>([
  "NSW",
  "VIC",
  "QLD",
  "WA",
  "SA",
  "TAS",
  "ACT",
  "NT",
]);

export function AustraliaStateMap({
  states,
  hoveredStateCode,
  onStateSelect,
}: AustraliaStateMapProps) {
  const [hoveredState, setHoveredState] = useState<string | null>(null);

  const selectState = (state: MapStateFeature) => {
    if (STATE_CODES.has(state.id as AustraliaState)) {
      onStateSelect(state.id as AustraliaState);
    }
  };

  return (
    <g
      data-node-id="154:5900"
      data-name="Australia states"
      aria-label="Map of Australian states and territories"
    >
      {states.map((state) => {
        const hovered = hoveredState === state.id || hoveredStateCode === state.id;
        const selectable = STATE_CODES.has(state.id as AustraliaState);

        return (
          <path
            key={state.id}
            d={state.path}
            fill={hovered ? "var(--color-primary-900)" : "var(--color-primary-200)"}
            stroke="var(--color-bg)"
            strokeWidth={hovered ? 2 : 1.2}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            style={{
              transition: "fill var(--transition-fast), filter var(--transition-fast)",
              filter: hovered ? "drop-shadow(0 4px 4px var(--color-neutral-300))" : "none",
              cursor: selectable ? "pointer" : "default",
              outline: "none",
            }}
            role={selectable ? "button" : undefined}
            tabIndex={selectable ? 0 : undefined}
            data-state-code={state.id}
            data-state-name={state.name}
            aria-label={selectable ? `Select ${state.name}` : state.name}
            onMouseEnter={() => setHoveredState(state.id)}
            onMouseLeave={() => setHoveredState((current) => current === state.id ? null : current)}
            onFocus={() => setHoveredState(state.id)}
            onBlur={() => setHoveredState((current) => current === state.id ? null : current)}
            onClick={(event) => {
              event.stopPropagation();
              selectState(state);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                selectState(state);
              }
            }}
          >
            <title>{state.name}</title>
          </path>
        );
      })}
    </g>
  );
}
