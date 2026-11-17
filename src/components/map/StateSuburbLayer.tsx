import React, { memo, useMemo } from "react";
import { MapSuburbFeature } from "@/lib/geo/topojsonLoader";
import type { PropertyType } from "@/types/market";
import { MapSuburbLayer as SharedSuburbLayer } from "./MapSuburbLayer";
import { MapStateCode } from "./StateSuburbMapProps";

interface StateSuburbLayerProps {
  stateCode: MapStateCode;
  features: MapSuburbFeature[];
  colors: Map<string, string>;
  selectedId: string | null;
  propertyType?: PropertyType;
}

export const StateSuburbLayer = memo(function StateSuburbLayer({
  stateCode,
  features,
  colors,
  selectedId,
  propertyType = "houses",
}: StateSuburbLayerProps) {
  const stateFeatures = useMemo(
    () => features.filter((feature) => feature.stateCode === stateCode),
    [features, stateCode],
  );

  return (
    <g data-state-map={stateCode} aria-label={`${stateCode} suburb boundaries`}>
      <SharedSuburbLayer
        features={stateFeatures}
        colors={colors}
        selectedId={selectedId}
        propertyType={propertyType}
      />
    </g>
  );
});
