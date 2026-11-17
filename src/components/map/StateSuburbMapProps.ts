import type { MapSuburbFeature } from "@/lib/geo/topojsonLoader";
import type { AustraliaState, PropertyType } from "@/types/market";

export type MapStateCode = Exclude<AustraliaState, "All Australia">;

export interface StateSuburbMapProps {
  features: MapSuburbFeature[];
  colors: Map<string, string>;
  selectedId: string | null;
  propertyType?: PropertyType;
}
