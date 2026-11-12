import React, { memo } from "react";
import type { MapStateFeature } from "@/lib/geo/topojsonLoader";
import type { AustraliaState } from "@/types/market";
import { AustraliaStateMap } from "./AustraliaStateMap";

interface NationalMapLayerProps {
  states: MapStateFeature[];
  hoveredStateCode: AustraliaState | null;
  activeStateCode?: AustraliaState | null;
  onStateSelect: (state: AustraliaState) => void;
  onStateClick?: (state: AustraliaState) => void;
}

export const NationalMapLayer = memo(function NationalMapLayer({
  states,
  hoveredStateCode,
  activeStateCode,
  onStateSelect,
  onStateClick,
}: NationalMapLayerProps) {
  return (
    <AustraliaStateMap
      states={states}
      hoveredStateCode={hoveredStateCode}
      activeStateCode={activeStateCode}
      onStateSelect={onStateSelect}
      onStateClick={onStateClick}
    />
  );
});
