import type { MapStateCode } from "../types/mapTypes";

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
  NSW: [625, 437],
  VIC: [580, 532],
  QLD: [585, 256],
  WA: [206, 312],
  SA: [438, 397],
  TAS: [619, 643],
  ACT: [659, 503],
  NT: [395, 198],
};

export const INITIAL_VIEW = { scale: 1, x: 0, y: 0 };
export const VIEW_CENTER = { x: 440, y: 350 };
export const MAP_VIEWBOX = { width: 880, height: 700 };

/** Zoom presets for small states & territories */
export const STATE_ZOOM_CONFIG: Partial<
  Record<MapStateCode, { scale: number; center: [number, number] }>
> = {
  ACT: { center: [652.2, 495.8], scale: 58 },
  TAS: { center: [604.0, 626.3], scale: 8.2 },
  VIC: { center: [593.8, 518.4], scale: 6.2 },
  NSW: { center: [598.0, 447.5], scale: 3.4 },
};
