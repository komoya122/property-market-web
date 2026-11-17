import type { SuburbLeaderboardItem, AustraliaState } from "@/types/market";
import type { MapSuburbFeature } from "@/lib/geo/topojsonLoader";
import { NO_DATA_COLOR } from "@/lib/geo/choropleth";

export interface ViewTransform {
  scale: number;
  x: number;
  y: number;
}

export interface TooltipPosition {
  id: string;
  x: number;
  y: number;
}

export type MapStateCode = SuburbLeaderboardItem["state"];

export const STATE_CODE_BY_NAME: Record<string, MapStateCode> = {
  "New South Wales": "NSW",
  Victoria: "VIC",
  Queensland: "QLD",
  "Western Australia": "WA",
  "South Australia": "SA",
  Tasmania: "TAS",
  "Australian Capital Territory": "ACT",
  "Northern Territory": "NT",
};

export const CAPITAL_NAME_BY_STATE: Record<MapStateCode, string> = {
  NSW: "Sydney",
  VIC: "Melbourne",
  QLD: "Brisbane",
  WA: "Perth",
  SA: "Adelaide",
  TAS: "Hobart",
  ACT: "Canberra",
  NT: "Darwin",
};

export const DEFAULT_STATE_CENTROIDS: Record<string, [number, number]> = {
  NSW: [680, 480],
  VIC: [580, 600],
  QLD: [720, 360],
  WA: [200, 480],
  SA: [490, 530],
  TAS: [610, 680],
  ACT: [650, 520],
  NT: [380, 180],
};

export const INITIAL_VIEW: ViewTransform = { scale: 1, x: 0, y: 0 };
export const VIEW_CENTER = { x: 440, y: 350 };
export const MAP_VIEWBOX = { width: 880, height: 700 };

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
