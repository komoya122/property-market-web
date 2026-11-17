"use client";

import React, { useMemo, useState } from "react";
import type { MapStateFeature } from "@/lib/geo/topojsonLoader";
import type { AustraliaState, PropertyType } from "@/types/market";
import type { AustralianStateStat } from "@/lib/geo/stateStats";
import { computeAustralianStateStats } from "@/lib/geo/stateStats";

interface AustraliaStateMapProps {
  states: MapStateFeature[];
  hoveredStateCode: AustraliaState | null;
  activeStateCode?: AustraliaState | null;
  onStateSelect: (state: AustraliaState) => void;
  onStateClick?: (state: AustraliaState) => void;
  stateStats?: AustralianStateStat[];
  propertyType?: PropertyType;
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

// Heatmap colors by Rank (Rank 1: Highest median price -> brightest heat; Rank 8: Lowest -> dimmest)
export const STATE_RANK_HEAT_COLORS: Record<number, string> = {
  1: "var(--color-primary-900)",
  2: "var(--color-primary-800)",
  3: "var(--color-primary-700)",
  4: "var(--color-primary-600)",
  5: "var(--color-primary-500)",
  6: "var(--color-primary-400)",
  7: "var(--color-primary-300)",
  8: "var(--color-primary-200)",
};

export const STATE_RANK_HEAT_COLORS_UNITS: Record<number, string> = {
  1: "var(--color-secondary-900)",
  2: "var(--color-secondary-800)",
  3: "var(--color-secondary-700)",
  4: "var(--color-secondary-600)",
  5: "var(--color-secondary-500)",
  6: "var(--color-secondary-400)",
  7: "var(--color-secondary-300)",
  8: "var(--color-secondary-200)",
};

const RANK_HEAT_COLORS = STATE_RANK_HEAT_COLORS;

function formatStatePrice(value?: number | null): string {
  if (value == null || !Number.isFinite(value) || value <= 0) return "";
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function AustraliaStateMap({
  states,
  hoveredStateCode,
  activeStateCode,
  onStateSelect,
  onStateClick,
  stateStats,
  propertyType = "houses",
}: AustraliaStateMapProps) {
  const [hoveredState, setHoveredState] = useState<string | null>(null);

  const statsByCode = useMemo(() => {
    const list = stateStats ?? computeAustralianStateStats([]);
    return new Map(list.map((item) => [item.code, item]));
  }, [stateStats]);

  const hasActiveState = Boolean(
    activeStateCode && activeStateCode !== "All Australia",
  );

  const isUnits = propertyType === "units";
  const rankHeatColors = isUnits ? STATE_RANK_HEAT_COLORS_UNITS : STATE_RANK_HEAT_COLORS;
  const activeColor = isUnits ? "var(--color-secondary-900)" : "var(--color-primary-900)";
  const inactiveColor = isUnits ? "var(--color-secondary-200)" : "var(--color-primary-200)";

  const selectState = (
    state: MapStateFeature,
    event?: React.MouseEvent<SVGPathElement> | React.KeyboardEvent<SVGPathElement>,
  ) => {
    event?.stopPropagation();
    if (STATE_CODES.has(state.id as AustraliaState)) {
      if (onStateClick) {
        onStateClick(state.id as AustraliaState);
      } else {
        onStateSelect(state.id as AustraliaState);
      }
    }
  };

  return (
    <g
      data-node-id="154:5900"
      data-name="Australia states"
      aria-label="Map of Australian states and territories"
    >
      {states.map((state) => {
        const stat = statsByCode.get(state.id as AustralianStateStat["code"]);
        const rank = stat?.rank ?? 5;
        const active = activeStateCode === state.id;
        const hovered = hoveredState === state.id || hoveredStateCode === state.id;
        const isHighlighted = active || hovered;
        const selectable = STATE_CODES.has(state.id as AustraliaState);

        // Heatmap fill logic:
        // - When NO state is active: each state renders according to heat map (Rank 1 brightest -> Rank 8 dimmest).
        //   When hovered, state illuminates with active primary/secondary color.
        // - When a state IS active: active/hovered state uses primary-900 / secondary-900, other states stay dimmed.
        const fill = hasActiveState
          ? isHighlighted
            ? activeColor
            : inactiveColor
          : hovered
            ? activeColor
            : rankHeatColors[rank] ?? inactiveColor;

        const priceText = formatStatePrice(stat?.medianPrice);
        const tooltipText = stat
          ? `${state.name} • Rank #${stat.rank}${priceText ? ` • ${priceText}` : ""}`
          : state.name;

        return (
          <path
            key={state.id}
            d={state.path}
            fill={fill}
            stroke="var(--color-bg)"
            strokeWidth={isHighlighted ? 2 : 1.2}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            style={{
              transition: "fill var(--transition-fast), filter var(--transition-fast)",
              filter: isHighlighted ? "drop-shadow(0 4px 4px var(--color-neutral-300))" : "none",
              cursor: selectable ? "pointer" : "default",
              outline: "none",
            }}
            role={selectable ? "button" : undefined}
            tabIndex={selectable ? 0 : undefined}
            data-state-code={state.id}
            data-state-name={state.name}
            data-state-rank={stat?.rank}
            aria-label={selectable ? `Select ${state.name}` : state.name}
            onMouseEnter={() => setHoveredState(state.id)}
            onMouseLeave={() => setHoveredState((current) => current === state.id ? null : current)}
            onFocus={() => setHoveredState(state.id)}
            onBlur={() => setHoveredState((current) => current === state.id ? null : current)}
            onClick={(event) => {
              selectState(state, event);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                selectState(state, event);
              }
            }}
          >
            <title>{tooltipText}</title>
          </path>
        );
      })}
    </g>
  );
}
