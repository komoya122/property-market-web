import React from "react";
import type { AustraliaState } from "@/types/market";
import type { MapStateFeature } from "@/lib/geo/topojsonLoader";

interface StateLocatorProps {
  states: MapStateFeature[];
  selectedState: Exclude<AustraliaState, "All Australia">;
  onResetToNational?: () => void;
}

export function StateLocator({ states, selectedState, onResetToNational }: StateLocatorProps) {
  return (
    <aside
      aria-label={`Locator: ${selectedState} region. Click to reset to All Australia.`}
      onClick={onResetToNational}
      title={onResetToNational ? "Click to return to All Australia" : undefined}
      style={{
        position: "absolute",
        right: "var(--space-16)",
        bottom: "var(--space-16)",
        width: 145,
        height: 125,
        boxSizing: "border-box",
        padding: 0,
        border: "1px solid var(--color-neutral-100)",
        borderRadius: "var(--radius-md)",
        background: "rgba(255, 255, 255, 0.95)",
        boxShadow: "0 1px 4px rgba(0, 0, 0, 0.06)",
        pointerEvents: onResetToNational ? "auto" : "none",
        cursor: onResetToNational ? "pointer" : "default",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 7,
          left: 7,
          width: 130,
          height: 11,
          color: "var(--color-text-muted)",
          fontSize: 9,
          fontWeight: 600,
          lineHeight: "11px",
          textAlign: "center",
        }}
      >
        LOCATOR: {selectedState} REGION
      </div>
      <svg
        viewBox="0 0 880 700"
        role="img"
        aria-label={`${selectedState} highlighted on the Australia map`}
        style={{
          display: "block",
          position: "absolute",
          left: 7,
          top: 21,
          width: 130,
          height: 95,
        }}
      >
        {states.map((state) => (
          <path
            key={state.id}
            d={state.path}
            fill={
              state.id === selectedState
                ? "var(--color-primary-900)"
                : "var(--color-primary-100)"
            }
            stroke="var(--color-bg)"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
    </aside>
  );
}
