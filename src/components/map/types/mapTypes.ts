import type { AustraliaState, PropertyType, SuburbLeaderboardItem } from "@/types/market";
import type { AustralianStateStat } from "@/lib/geo/stateStats";

export type MapStateCode = SuburbLeaderboardItem["state"];

export interface AustraliaMapProps {
  propertyType: PropertyType;
  selectedState: AustraliaState;
  onStateSelect: (state: AustraliaState) => void;
  suburbs: SuburbLeaderboardItem[];
  allSuburbs?: SuburbLeaderboardItem[];
  isLoadingData?: boolean;
  hasActiveFilters?: boolean;
  selectedSuburb: SuburbLeaderboardItem | null;
  hoveredLeaderboardState: AustraliaState | null;
  onSuburbSelect: (suburb: SuburbLeaderboardItem | null) => void;
  resetToken: number;
  scaleType: "log" | "linear";
  activeNationalState?: MapStateCode | null;
  onActiveNationalStateChange?: (state: MapStateCode | null) => void;
  stateStats?: AustralianStateStat[];
  selectedYear?: string;
  isDrawerOpen?: boolean;
  onDrawerOpenChange?: (open: boolean) => void;
  onViewSuburbProfile?: (suburb: SuburbLeaderboardItem) => void;
}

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
