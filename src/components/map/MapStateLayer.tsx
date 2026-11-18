import React, { memo } from "react";
import type { MapStateFeature } from "@/lib/geo/topojsonLoader";
import { NO_DATA_COLOR } from "@/lib/geo/choropleth";
import { MapStatePolygon } from "./MapStatePolygon";

interface MapStateLayerProps {
  features: MapStateFeature[];
  colors: Map<string, string>;
  selectedState: string | null;
}

export const MapStateLayer = memo(function MapStateLayer({
  features,
  colors,
  selectedState,
}: MapStateLayerProps) {
  return (
    <g>
      {features.map((feature) => (
        <MapStatePolygon
          key={feature.id}
          feature={feature}
          fill={colors.get(feature.id) ?? NO_DATA_COLOR}
          selected={feature.id === selectedState}
        />
      ))}
    </g>
  );
});
