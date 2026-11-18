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
  medianPrice: number | null;
  medianRent?: number | null;
  grossYield?: number | null;
  yoyChange: number | null;
  volume: number | null;
  seifaDecile: number | null;
  colorHex: string; // choropleth color chip e.g. "#F46523"
  dataStatus?: string;
  coordinates: {
    x: number; // relative SVG percentage (0-100) or SVG coords
    y: number;
  };
}
