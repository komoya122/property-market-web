export type PropertyType = "houses" | "units";

export type AustraliaState =
  | "All Australia"
  | "NSW"
  | "VIC"
  | "QLD"
  | "WA"
  | "SA"
  | "TAS"
  | "ACT"
  | "NT";

export interface SuburbLeaderboardItem {
  id: string;
  rank: number;
  suburb: string;
  state: "NSW" | "VIC" | "QLD" | "WA" | "SA" | "TAS" | "ACT" | "NT";
  medianPrice: number;
  yoyChange: number; // e.g. -4.1 or +1.1
  volume: number;
  seifaDecile: number; // 1 - 10
  colorHex: string; // choropleth color chip e.g. "#F46523"
  coordinates: {
    x: number; // relative SVG percentage (0-100) or SVG coords
    y: number;
  };
}

