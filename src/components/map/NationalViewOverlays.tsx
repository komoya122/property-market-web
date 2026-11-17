import React from "react";
import type { PropertyType, SuburbLeaderboardItem } from "@/types/market";
import type { AustralianStateStat } from "@/lib/geo/stateStats";
import { MapSuburbTierPanel } from "./MapSuburbTierPanel";
import { MapStateInspectionCard } from "./MapStateInspectionCard";
import type { MapStateCode } from "./mapConstants";

interface NationalViewOverlaysProps {
  isStateSelected: boolean;
  propertyType: PropertyType;
  activeNationalState: MapStateCode | null;
  activeStateStat: AustralianStateStat | null;
  nationalActiveCapital: string;
  rankedNationalStateSuburbs: SuburbLeaderboardItem[];
  nationalBeaconMapPoint: { x: number; y: number } | null;
  nationalLeaderLineStart: { x: number; y: number };
  nationalInspectionCardPosition: { left: number; top: number };
  selectedYear?: string;
  onExploreSuburbs: (state: MapStateCode) => void;
}

export function NationalViewOverlays({
  isStateSelected,
  propertyType,
  activeNationalState,
  activeStateStat,
  nationalActiveCapital,
  rankedNationalStateSuburbs,
  nationalBeaconMapPoint,
  nationalLeaderLineStart,
  nationalInspectionCardPosition,
  selectedYear,
  onExploreSuburbs,
}: NationalViewOverlaysProps) {
  if (isStateSelected || !activeNationalState) {
    return null;
  }

  return (
    <>
      {/* 1. Leader line di National View dari inspection card ke beacon dot (Figma 188:4608) */}
      {nationalBeaconMapPoint && (
        <svg
          aria-hidden="true"
          data-node-id="188:4608"
          data-name="Coogee Leader Line"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            pointerEvents: "none",
            zIndex: 2,
          }}
        >
          <line
            id="National Leader Line"
            data-node-id="188:4608"
            data-name="Coogee Leader Line"
            x1={nationalLeaderLineStart.x}
            y1={nationalLeaderLineStart.y}
            x2={nationalBeaconMapPoint.x}
            y2={nationalBeaconMapPoint.y}
            stroke="var(--color-bg, #FFFFFF)"
            strokeWidth={1.5}
            strokeDasharray="4 4"
          />
        </svg>
      )}

      {/* 2. Anchor beacon dot di National View (Figma 188:4609) */}
      {nationalBeaconMapPoint && (
        <span
          aria-hidden="true"
          data-node-id="188:4609"
          data-name="Coogee Anchor Beacon"
          style={{
            position: "absolute",
            zIndex: 3,
            left: nationalBeaconMapPoint.x - 5,
            top: nationalBeaconMapPoint.y - 5,
            width: 10,
            height: 10,
            boxSizing: "border-box",
            border: "2px solid var(--color-bg)",
            borderRadius: "var(--radius-full, 9999px)",
            background:
              propertyType === "units"
                ? "var(--color-secondary-900)"
                : "var(--color-primary-900)",
            pointerEvents: "none",
            boxShadow: "0 2px 4px rgba(0, 0, 0, 0.2)",
          }}
        />
      )}

      {/* 3. Card Suburb Tiers 1-6 di National View (Figma 188:2587) */}
      {rankedNationalStateSuburbs.length > 0 && (
        <MapSuburbTierPanel
          propertyType={propertyType}
          stateCode={activeNationalState}
          stateName={activeStateStat?.name}
          capitalName={nationalActiveCapital}
          suburbs={rankedNationalStateSuburbs.slice(0, 6)}
          stateMedianPrice={activeStateStat?.medianPrice}
          stateYoyChange={activeStateStat?.yoyChange}
        />
      )}

      {/* 4. State / Suburb Summary Card in National View (Figma 188:1673 & 602:16756) */}
      {activeStateStat && (
        <MapStateInspectionCard
          propertyType={propertyType}
          stateName={activeStateStat.name}
          stateCode={activeStateStat.code}
          medianPrice={activeStateStat.medianPrice}
          yoyChange={activeStateStat.yoyChange}
          rank={activeStateStat.rank}
          irsadDecile={activeStateStat.irsadDecile}
          suburbCount={activeStateStat.suburbCount}
          selectedYear={selectedYear ?? "2026"}
          left={nationalInspectionCardPosition.left}
          top={nationalInspectionCardPosition.top}
          onExploreSuburbs={() => {
            onExploreSuburbs(activeNationalState);
          }}
        />
      )}
    </>
  );
}
