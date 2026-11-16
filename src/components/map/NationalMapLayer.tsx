import React, { memo } from "react";
import type { MapStateFeature } from "@/lib/geo/topojsonLoader";
import type { AustraliaState } from "@/types/market";
import type { AustralianStateStat } from "@/lib/geo/stateStats";
import { AustraliaStateMap } from "./AustraliaStateMap";

interface NationalMapLayerProps {
  states: MapStateFeature[];
  hoveredStateCode: AustraliaState | null;
  activeStateCode?: AustraliaState | null;
  onStateSelect: (state: AustraliaState) => void;
  onStateClick?: (state: AustraliaState) => void;
  stateStats?: AustralianStateStat[];
}

export const NationalMapLayer = memo(function NationalMapLayer({
  states,
  hoveredStateCode,
  activeStateCode,
  onStateSelect,
  onStateClick,
  stateStats,
}: NationalMapLayerProps) {
  return (
    <AustraliaStateMap
      states={states}
      hoveredStateCode={hoveredStateCode}
      activeStateCode={activeStateCode}
      onStateSelect={onStateSelect}
      onStateClick={onStateClick}
      stateStats={stateStats}
    />
  );
});
