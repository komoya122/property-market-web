import React, { memo } from "react";
import type { MapSuburbFeature } from "@/lib/geo/topojsonLoader";
import type { PropertyType } from "@/types/market";
import { NO_DATA_COLOR } from "@/lib/geo/choropleth";
import { MapSuburbPolygon } from "./MapSuburbPolygon";

interface MapSuburbLayerProps {
  features: MapSuburbFeature[];
  colors: Map<string, string>;
  selectedId: string | null;
  propertyType?: PropertyType;
}

export const MapSuburbLayer = memo(function MapSuburbLayer({
  features,
  colors,
  selectedId,
  propertyType = "houses",
}: MapSuburbLayerProps) {
  return (
    <g>
      {features.map((feature) => (
        <MapSuburbPolygon
          key={feature.id}
          feature={feature}
          fill={colors.get(feature.id) ?? NO_DATA_COLOR}
          selected={feature.id === selectedId}
          propertyType={propertyType}
        />
      ))}
    </g>
  );
});
