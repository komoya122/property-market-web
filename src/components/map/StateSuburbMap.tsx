import React, { memo } from "react";
import type { AustraliaState } from "@/types/market";
import { MapStateCode, StateSuburbMapProps } from "./StateSuburbMapProps";
import { NSWMap } from "./states/NSWMap";
import { VICMap } from "./states/VICMap";
import { QLDMap } from "./states/QLDMap";
import { WAMap } from "./states/WAMap";
import { SAMap } from "./states/SAMap";
import { TASMap } from "./states/TASMap";
import { ACTMap } from "./states/ACTMap";
import { NTMap } from "./states/NTMap";

const STATE_MAPS: Record<MapStateCode, React.ComponentType<StateSuburbMapProps>> = {
  NSW: NSWMap,
  VIC: VICMap,
  QLD: QLDMap,
  WA: WAMap,
  SA: SAMap,
  TAS: TASMap,
  ACT: ACTMap,
  NT: NTMap,
};

interface StateSuburbMapViewProps extends StateSuburbMapProps {
  stateCode: AustraliaState;
}

export const StateSuburbMap = memo(function StateSuburbMap({
  stateCode,
  ...props
}: StateSuburbMapViewProps) {
  if (stateCode === "All Australia") return null;
  const MapForState = STATE_MAPS[stateCode];
  return <MapForState {...props} />;
});
