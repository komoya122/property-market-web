export type PredictionTab = "property-price" | "price-forecast";

export type PredictionResultStatus = "idle" | "loading" | "ready";

export type PredictionStateCode =
  | "ACT"
  | "NSW"
  | "NT"
  | "QLD"
  | "SA"
  | "TAS"
  | "VIC"
  | "WA";

export const PREDICTION_STATES: { code: PredictionStateCode; name: string }[] = [
  { code: "ACT", name: "Australian Capital Territory" },
  { code: "NSW", name: "New South Wales" },
  { code: "NT", name: "Northern Territory" },
  { code: "QLD", name: "Queensland" },
  { code: "SA", name: "South Australia" },
  { code: "TAS", name: "Tasmania" },
  { code: "VIC", name: "Victoria" },
  { code: "WA", name: "Western Australia" },
];

export const PREDICTION_PROPERTY_TYPES = [
  "House",
  "Apartment",
  "Townhouse",
  "Unit",
  "Villa",
  "Land",
  "Rural",
  "Other",
] as const;

export type PredictionPropertySubtype = (typeof PREDICTION_PROPERTY_TYPES)[number];

export interface SuburbOption {
  salCode2021: string;
  suburbName: string;
  stateCode: string;
  postcode: string;
}

export interface PropertyPriceFormState {
  state: PredictionStateCode | "";
  suburb: string;
  postcode: string;
  subtype: PredictionPropertySubtype;
  bedrooms: number;
  bathrooms: number;
  landSize: string;
}

export interface ForecastFormState {
  state: PredictionStateCode | "";
  suburb: string;
  subtype: PredictionPropertySubtype;
  horizonYears: number;
}

export const INITIAL_PROPERTY_PRICE_FORM: PropertyPriceFormState = {
  state: "",
  suburb: "",
  postcode: "",
  subtype: "House",
  bedrooms: 0,
  bathrooms: 0,
  landSize: "",
};

export const INITIAL_FORECAST_FORM: ForecastFormState = {
  state: "",
  suburb: "",
  subtype: "House",
  horizonYears: 3,
};

export function formatCurrencyFull(amount: number): string {
  return `$${Math.round(amount).toLocaleString("en-US")}`;
}

export function formatCurrencyCompact(amount: number): string {
  if (amount >= 1_000_000) {
    return `$${(amount / 1_000_000).toFixed(2)}m`;
  }
  return `$${Math.round(amount / 1_000)}k`;
}
