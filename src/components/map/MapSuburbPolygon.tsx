import React, { memo } from "react";
import type { MapSuburbFeature } from "@/lib/geo/topojsonLoader";
import type { PropertyType } from "@/types/market";

interface MapSuburbPolygonProps {
  feature: MapSuburbFeature;
  fill: string;
  selected: boolean;
  propertyType?: PropertyType;
}

export const MapSuburbPolygon = memo(function MapSuburbPolygon({
  feature,
  fill,
  selected,
  propertyType = "houses",
}: MapSuburbPolygonProps) {
  const strokeColor =
    propertyType === "units"
      ? "var(--color-secondary-900)"
      : "var(--color-primary-900)";

  return (
    <path
      d={feature.path}
      fill={fill}
      pointerEvents="fill"
      stroke={strokeColor}
      strokeWidth={selected ? 2 : 0.6}
      strokeLinejoin="round"
      vectorEffect="non-scaling-stroke"
      style={{
        transition: "fill var(--transition-fast), stroke-width var(--transition-fast)",
        cursor: "pointer",
        filter: selected ? "drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2))" : "none",
      }}
      data-sal-id={feature.id}
      data-name={feature.name}
      data-state-code={feature.stateCode}
      aria-label={`${feature.name}, ${feature.state}`}
    />
  );
});
