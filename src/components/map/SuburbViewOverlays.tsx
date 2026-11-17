import React from "react";
import type { AustraliaState, PropertyType, SuburbLeaderboardItem } from "@/types/market";
import type { AustraliaMapData, MapSuburbFeature } from "@/lib/geo/topojsonLoader";
import { HoverTooltipCard } from "./HoverTooltipCard";
import { MapSuburbInspectionCard } from "./MapSuburbInspectionCard";
import { MarketDataNotice } from "./MarketDataNotice";
import { PanelDrawerDetailSuburb, type QuickInspectData } from "./PanelDrawerDetailSuburb";
import { StateLocator } from "./StateLocator";
import type { TooltipPosition } from "./mapConstants";

interface SuburbViewOverlaysProps {
  isStateSelected: boolean;
  featuredSuburb: SuburbLeaderboardItem | null;
  quickInspect: QuickInspectData | null;
  isQuickInspectLoading: boolean;
  quickInspectError: string | null;
  propertyType: PropertyType;
  inspectionCardPosition: { left: number; top: number };
  onOpenDetails: () => void;
  mapStates?: AustraliaMapData["states"];
  selectedState: AustraliaState;
  onResetToNational: () => void;
  hoveredFeature: TooltipPosition | null;
  hoveredSuburb: MapSuburbFeature | null;
  hoveredItem: SuburbLeaderboardItem | null;
  featuredFeatureId: string | null;
  canvasWidth: number;
  selectedStateHasPublishedData: boolean;
  isDrawerOpen: boolean;
  onCloseDrawer: () => void;
}

export function SuburbViewOverlays({
  isStateSelected,
  featuredSuburb,
  quickInspect,
  isQuickInspectLoading,
  quickInspectError,
  propertyType,
  inspectionCardPosition,
  onOpenDetails,
  mapStates,
  selectedState,
  onResetToNational,
  hoveredFeature,
  hoveredSuburb,
  hoveredItem,
  featuredFeatureId,
  canvasWidth,
  selectedStateHasPublishedData,
  isDrawerOpen,
  onCloseDrawer,
}: SuburbViewOverlaysProps) {
  return (
    <>
      {/* Suburb Inspection Card pada Suburb View saat ada suburb yang dipilih (Figma 212:39060) */}
      {isStateSelected && featuredSuburb && (
        <MapSuburbInspectionCard
          item={featuredSuburb}
          postcode={quickInspect?.identity.postcode ?? null}
          propertyType={propertyType}
          left={inspectionCardPosition.left}
          top={inspectionCardPosition.top}
          suburbLevel={true}
          onOpenDetails={onOpenDetails}
        />
      )}

      {/* Locator Mini-Map di pojok kanan bawah Suburb View (Figma 212:85670 & 269:22374) */}
      {mapStates && isStateSelected && selectedState !== "All Australia" && (
        <StateLocator
          states={mapStates}
          selectedState={selectedState}
          onResetToNational={onResetToNational}
          propertyType={propertyType}
        />
      )}

      {hoveredFeature &&
        hoveredSuburb &&
        hoveredItem &&
        hoveredFeature.id !== featuredFeatureId && (
          <HoverTooltipCard
            suburb={hoveredSuburb.name}
            state={hoveredSuburb.stateCode}
            item={hoveredItem}
            x={hoveredFeature.x}
            y={hoveredFeature.y}
            maxX={canvasWidth}
            propertyType={propertyType}
          />
        )}

      {selectedState !== "All Australia" && !selectedStateHasPublishedData && (
        <div style={{ position: "absolute", bottom: "var(--space-12)", left: "var(--space-12)" }}>
          <MarketDataNotice state={selectedState} />
        </div>
      )}

      {isDrawerOpen && featuredSuburb && (
        <PanelDrawerDetailSuburb
          suburb={featuredSuburb}
          propertyType={propertyType}
          details={quickInspect}
          loading={isQuickInspectLoading}
          error={quickInspectError}
          onClose={onCloseDrawer}
        />
      )}
    </>
  );
}
