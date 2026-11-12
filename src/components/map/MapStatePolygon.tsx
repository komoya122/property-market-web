import React, { memo } from "react";
import type { MapStateFeature } from "@/lib/geo/topojsonLoader";

interface MapStatePolygonProps {
  feature: MapStateFeature;
  fill: string;
  selected: boolean;
}

export const MapStatePolygon = memo(function MapStatePolygon({
  feature,
  fill,
  selected,
}: MapStatePolygonProps) {
  return (
    <path
      d={feature.path}
      fill={fill}
      stroke="var(--color-bg)"
      strokeWidth={selected ? 2 : 1}
      strokeLinejoin="round"
      vectorEffect="non-scaling-stroke"
      style={{ transition: "fill var(--transition-fast)", cursor: "pointer" }}
      data-state-code={feature.id}
      data-state-name={feature.name}
      aria-label={feature.name}
    />
  );
});
