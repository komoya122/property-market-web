import React, { memo, useMemo } from "react";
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
  // Render the selected suburb last so its highlight border is not occluded by neighbors.
  const orderedFeatures = useMemo(() => {
    if (!selectedId) return features;
    const selected = features.find((feature) => feature.id === selectedId);
    if (!selected) return features;
    return [
      ...features.filter((feature) => feature.id !== selectedId),
      selected,
    ];
  }, [features, selectedId]);

  return (
    <g>
      {orderedFeatures.map((feature) => (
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
