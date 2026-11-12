import React, { memo } from "react";
import type { MapSuburbFeature } from "@/lib/geo/topojsonLoader";

interface MapSuburbPolygonProps {
  feature: MapSuburbFeature;
  fill: string;
  selected: boolean;
}

export const MapSuburbPolygon = memo(function MapSuburbPolygon({
  feature,
  fill,
  selected,
}: MapSuburbPolygonProps) {
  return (
    <path
      d={feature.path}
      fill={fill}
      stroke={selected ? "var(--color-neutral-900)" : "var(--color-bg)"}
      strokeWidth={selected ? 1.4 : 0.32}
      strokeLinejoin="round"
      vectorEffect="non-scaling-stroke"
      style={{ transition: "fill var(--transition-fast)", cursor: "pointer" }}
      data-sal-id={feature.id}
      data-name={feature.name}
      data-state-code={feature.stateCode}
      aria-label={`${feature.name}, ${feature.state}`}
    />
  );
});
