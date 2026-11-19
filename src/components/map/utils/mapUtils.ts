import type { AustraliaState, SuburbLeaderboardItem } from "@/types/market";
import type { MapSuburbFeature } from "@/lib/geo/topojsonLoader";
import { NO_DATA_COLOR } from "@/lib/geo/choropleth";
import { STATE_CODE_BY_NAME } from "../constants/mapConstants";
import type { MapStateCode } from "../types/mapTypes";

export function normalizedName(name: string): string {
  return name.trim().toLocaleLowerCase("en-AU");
}

export function getSuburbKey(name: string, state: string): string {
  return `${normalizedName(name)}-${state.toUpperCase()}`;
}

export function getStateCode(state: AustraliaState): string | null {
  return state === "All Australia" ? null : state;
}

export function makeUnpublishedItem(
  feature: MapSuburbFeature,
): SuburbLeaderboardItem {
  const stateCode =
    STATE_CODE_BY_NAME[feature.state] ?? (feature.stateCode as MapStateCode);
  return {
    id: feature.id,
    rank: 0,
    suburb: feature.name,
    state: stateCode,
    medianPrice: null,
    yoyChange: null,
    volume: null,
    seifaDecile: null,
    colorHex: NO_DATA_COLOR,
    dataStatus: "not_published",
    coordinates: { x: feature.centroid[0], y: feature.centroid[1] },
  };
}
