"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  AustraliaState,
  PropertyType,
  SuburbLeaderboardItem,
} from "@/types/market";
import {
  loadAustraliaTopoJson,
} from "@/lib/geo/topojsonLoader";
import type {
  AustraliaMapData,
} from "@/lib/geo/topojsonLoader";
import homeStyles from "../home/homeStyles";
import { MapLegendBar } from "./MapLegendBar";
import { MapStateLayer } from "./MapStateLayer";
import { NationalMapLayer } from "./NationalMapLayer";
import { StateSuburbMap } from "./StateSuburbMap";
import { AustralianStateStat, computeAustralianStateStats } from "@/lib/geo/stateStats";

import type { MapStateCode } from "./mapConstants";
import { useMapPanZoom } from "./useMapPanZoom";
import { useQuickInspect } from "./useQuickInspect";
import { useNationalStateInspection } from "./useNationalStateInspection";
import { useSuburbMapData } from "./useSuburbMapData";
import { MapHeader } from "./MapHeader";
import { NationalViewOverlays } from "./NationalViewOverlays";
import { SuburbViewOverlays } from "./SuburbViewOverlays";

export interface AustraliaMapProps {
  propertyType: PropertyType;
  selectedState: AustraliaState;
  onStateSelect: (state: AustraliaState) => void;
  suburbs: SuburbLeaderboardItem[];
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
}

export const AustraliaMap: React.FC<AustraliaMapProps> = ({
  propertyType,
  selectedState,
  onStateSelect,
  suburbs,
  selectedSuburb,
  hoveredLeaderboardState,
  onSuburbSelect,
  resetToken,
  scaleType,
  activeNationalState: activeNationalStateProp,
  onActiveNationalStateChange,
  stateStats: stateStatsProp,
  selectedYear,
  isDrawerOpen: isDrawerOpenProp,
  onDrawerOpenChange,
}) => {
  const [mapData, setMapData] = useState<AustraliaMapData | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);

  const [internalDrawerOpen, setInternalDrawerOpen] = useState(false);
  const isDrawerOpen =
    isDrawerOpenProp !== undefined ? isDrawerOpenProp : internalDrawerOpen;
  const setIsDrawerOpen = useCallback(
    (open: boolean) => {
      if (isDrawerOpenProp === undefined) {
        setInternalDrawerOpen(open);
      }
      onDrawerOpenChange?.(open);
    },
    [isDrawerOpenProp, onDrawerOpenChange],
  );

  // State active in National View ("All Australia")
  const [internalActiveNationalState, setInternalActiveNationalState] = useState<MapStateCode | null>(null);
  const activeNationalState =
    activeNationalStateProp !== undefined
      ? activeNationalStateProp
      : internalActiveNationalState;

  const setActiveNationalState = useCallback(
    (
      nextOrUpdater:
        | MapStateCode
        | null
        | ((curr: MapStateCode | null) => MapStateCode | null),
    ) => {
      const current =
        activeNationalStateProp !== undefined
          ? activeNationalStateProp
          : internalActiveNationalState;
      const next =
        typeof nextOrUpdater === "function" ? nextOrUpdater(current) : nextOrUpdater;
      if (activeNationalStateProp === undefined) {
        setInternalActiveNationalState(next);
      }
      onActiveNationalStateChange?.(next);
    },
    [activeNationalStateProp, internalActiveNationalState, onActiveNationalStateChange],
  );

  useEffect(() => {
    let active = true;
    loadAustraliaTopoJson()
      .then((data) => {
        if (active) setMapData(data);
      })
      .catch((error: unknown) => {
        console.error("Could not load TopoJSON suburb boundaries:", error);
        if (active) setMapError("Australia boundary data could not be loaded.");
      });

    return () => {
      active = false;
    };
  }, []);

  // Reset active national state only when resetToken or selectedState actually changes
  const prevResetTokenRef = useRef(resetToken);
  useEffect(() => {
    if (prevResetTokenRef.current !== resetToken) {
      prevResetTokenRef.current = resetToken;
      if (activeNationalStateProp === undefined) {
        setInternalActiveNationalState(null);
      }
    }
  }, [resetToken, activeNationalStateProp]);

  const prevSelectedStateRef = useRef(selectedState);
  useEffect(() => {
    if (prevSelectedStateRef.current !== selectedState) {
      prevSelectedStateRef.current = selectedState;
      if (selectedState !== "All Australia" && activeNationalStateProp === undefined) {
        setInternalActiveNationalState(null);
      }
    }
  }, [selectedState, activeNationalStateProp]);

  // Hook for suburb-level data processing and coloring
  const {
    isStateSelected,
    mapFeatureByCode,
    mapFeatureByName,
    priceValues,
    featuredSuburb,
    featuredFeature,
    featuredFeatureId,
    colorBySuburb,
    suburbFeatures,
    viewportSuburbCount,
    activeCapital,
    itemForFeature,
  } = useSuburbMapData({
    suburbs,
    selectedState,
    selectedSuburb,
    propertyType,
    scaleType,
    mapData,
    view: { scale: 1, x: 0, y: 0 }, // temporary default until panZoom hook initializes
  });

  // Pan, zoom, and pointer interaction engine
  const {
    view,
    isDragging,
    isZoomAnimating,
    hoveredFeature,
    setHoveredFeature,
    canvasSize,
    svgRef,
    canvasRef,
    didDragRef,
    handleZoom,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    notifyMapClicked,
  } = useMapPanZoom({
    mapData,
    selectedState,
    selectedSuburb,
    featuredSuburb,
    featuredFeature,
    resetToken,
    isDrawerOpen,
  });

  // Recompute viewport suburb count using live pan/zoom view
  const liveViewportSuburbCount = useMemo(() => {
    if (selectedState === "All Australia") return undefined;
    const minX = -view.x / view.scale;
    const minY = -view.y / view.scale;
    const maxX = (880 - view.x) / view.scale;
    const maxY = (700 - view.y) / view.scale;

    return suburbFeatures.reduce((count, feature) => {
      const [[featureMinX, featureMinY], [featureMaxX, featureMaxY]] = feature.bounds;
      const intersects =
        featureMaxX >= minX &&
        featureMinX <= maxX &&
        featureMaxY >= minY &&
        featureMinY <= maxY;
      return count + Number(intersects);
    }, 0);
  }, [selectedState, suburbFeatures, view]);

  // Quick inspect data fetching for selected suburb
  const { quickInspect, quickInspectError, isQuickInspectLoading } =
    useQuickInspect(featuredSuburb);

  // Overall state statistics
  const stateStats = useMemo(() => {
    return stateStatsProp ?? computeAustralianStateStats(suburbs);
  }, [stateStatsProp, suburbs]);

  // Inspection, beacon dot, and leader line in national view
  const {
    rankedNationalStateSuburbs,
    activeStateStat,
    nationalActiveCapital,
    nationalInspectionCardPosition,
    nationalBeaconMapPoint,
    nationalLeaderLineStart,
  } = useNationalStateInspection({
    activeNationalState,
    selectedState,
    suburbs,
    stateStats,
    mapData,
    mapFeatureByCode,
    mapFeatureByName,
    canvasSize,
    view,
  });

  const inspectionCardPosition = useMemo(() => {
    const width = 239;
    return {
      left: Math.min(24, Math.max(8, canvasSize.width - width - 8)),
      top: 24,
    };
  }, [canvasSize]);

  const handleMapClick = (event: React.MouseEvent<SVGSVGElement>) => {
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
    const target = event.target as Element;

    if (selectedState === "All Australia") {
      const statePath = target.closest<SVGPathElement>("[data-state-code]");
      if (statePath) return;

      if (
        !target.closest("button") &&
        !target.closest("aside") &&
        !target.closest("[role='button']") &&
        !target.closest("[role='region']")
      ) {
        setActiveNationalState(null);
      }
      return;
    }

    let suburbPath = target.closest<SVGElement>("[data-sal-id]");
    if (!suburbPath && typeof document !== "undefined") {
      const elAtPoint = document.elementFromPoint(event.clientX, event.clientY);
      suburbPath = elAtPoint?.closest<SVGElement>("[data-sal-id]") ?? null;
    }
    const feature = suburbPath?.dataset.salId
      ? mapFeatureByCode.get(suburbPath.dataset.salId)
      : null;
    if (feature) {
      notifyMapClicked(feature.id);
      onSuburbSelect(itemForFeature(feature));
      setHoveredFeature(null);
    } else {
      if (
        !target.closest("button") &&
        !target.closest("aside") &&
        !target.closest("[role='button']") &&
        !target.closest("[role='region']")
      ) {
        onSuburbSelect(null);
        setIsDrawerOpen(false);
      }
    }
  };

  const hoveredSuburb = hoveredFeature
    ? mapFeatureByCode.get(hoveredFeature.id) ?? null
    : null;
  const hoveredItem = hoveredSuburb ? itemForFeature(hoveredSuburb) : null;
  const selectedStateHasPublishedData = suburbs.some(
    (item) => item.dataStatus !== "not_published" && item.medianPrice != null,
  );
  const legendMinimum = priceValues.length > 0 ? Math.min(...priceValues) : null;
  const legendMaximum = priceValues.length > 0 ? Math.max(...priceValues) : null;

  return (
    <section
      style={{ ...homeStyles.card, ...homeStyles.mapCard }}
      data-property-type={propertyType}
    >
      <MapHeader
        selectedState={selectedState}
        propertyType={propertyType}
        activeCapital={activeCapital}
        suburbCount={suburbFeatures.length}
        selectedYear={selectedYear}
        onZoomIn={() => handleZoom(1.35)}
        onZoomOut={() => handleZoom(1 / 1.35)}
      />

      <div
        style={{
          ...homeStyles.mapCanvas,
          margin: "16px 20px 0",
          ...(isDrawerOpen ? { paddingRight: "min(370px, 52%)" } : {}),
        }}
        ref={canvasRef}
        onClick={(event) => {
          if (event.target === canvasRef.current) {
            if (selectedState === "All Australia") {
              setActiveNationalState(null);
            } else {
              onSuburbSelect(null);
              setIsDrawerOpen(false);
            }
          }
        }}
      >
        {mapError ? (
          <div style={homeStyles.mapMessage} role="alert">{mapError}</div>
        ) : !mapData ? (
          <div style={homeStyles.mapMessage} role="status">Loading suburb boundaries…</div>
        ) : (
          <svg
            ref={svgRef}
            viewBox="0 0 880 700"
            preserveAspectRatio="xMidYMid meet"
            style={{
              ...homeStyles.mapSvg,
              minHeight: 0,
              cursor: isDragging ? "grabbing" : "grab",
            }}
            aria-label="Interactive choropleth map of Australian property prices"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={(event) => {
              const nextTarget = event.relatedTarget;
              if (
                !didDragRef.current &&
                !(nextTarget instanceof Element && nextTarget.closest('[role="tooltip"]'))
              ) {
                setHoveredFeature(null);
              }
            }}
            onClick={handleMapClick}
          >
            <g
              style={{
                transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
                transformOrigin: "0 0",
                transition: isZoomAnimating ? "transform 320ms ease" : "none",
              }}
            >
              {selectedState === "All Australia" ? (
                <NationalMapLayer
                  states={mapData.states}
                  hoveredStateCode={
                    hoveredLeaderboardState ?? selectedSuburb?.state ?? null
                  }
                  activeStateCode={activeNationalState}
                  onStateSelect={onStateSelect}
                  onStateClick={(clickedState) => {
                    if (clickedState === "All Australia") return;
                    setActiveNationalState((current) =>
                      current === clickedState ? null : (clickedState as MapStateCode),
                    );
                  }}
                  stateStats={stateStats}
                  propertyType={propertyType}
                />
              ) : (
                <>
                  <MapStateLayer
                    features={mapData.states.filter(
                      (feature) => feature.id === selectedState,
                    )}
                    colors={
                      new Map([
                        [
                          selectedState,
                          propertyType === "units"
                            ? "var(--color-secondary-50)"
                            : "var(--color-primary-50)",
                        ],
                      ])
                    }
                    selectedState={selectedState}
                  />
                  <StateSuburbMap
                    stateCode={selectedState}
                    features={suburbFeatures}
                    colors={colorBySuburb}
                    selectedId={featuredFeatureId}
                    propertyType={propertyType}
                  />
                </>
              )}
            </g>
          </svg>
        )}

        <NationalViewOverlays
          isStateSelected={isStateSelected}
          propertyType={propertyType}
          activeNationalState={activeNationalState}
          activeStateStat={activeStateStat}
          nationalActiveCapital={nationalActiveCapital}
          rankedNationalStateSuburbs={rankedNationalStateSuburbs}
          nationalBeaconMapPoint={nationalBeaconMapPoint}
          nationalLeaderLineStart={nationalLeaderLineStart}
          nationalInspectionCardPosition={nationalInspectionCardPosition}
          selectedYear={selectedYear}
          onExploreSuburbs={(state) => {
            onStateSelect(state);
          }}
        />

        <SuburbViewOverlays
          isStateSelected={isStateSelected}
          featuredSuburb={featuredSuburb}
          quickInspect={quickInspect}
          isQuickInspectLoading={isQuickInspectLoading}
          quickInspectError={quickInspectError}
          propertyType={propertyType}
          inspectionCardPosition={inspectionCardPosition}
          onOpenDetails={() => setIsDrawerOpen(true)}
          mapStates={mapData?.states}
          selectedState={selectedState}
          onResetToNational={() => onStateSelect("All Australia")}
          hoveredFeature={hoveredFeature}
          hoveredSuburb={hoveredSuburb}
          hoveredItem={hoveredItem}
          featuredFeatureId={featuredFeatureId}
          canvasWidth={canvasSize.width}
          selectedStateHasPublishedData={selectedStateHasPublishedData}
          isDrawerOpen={isDrawerOpen}
          onCloseDrawer={() => setIsDrawerOpen(false)}
        />
      </div>

      <MapLegendBar
        minimum={legendMinimum}
        maximum={legendMaximum}
        viewportCount={liveViewportSuburbCount ?? viewportSuburbCount}
        propertyType={propertyType}
      />
    </section>
  );
};
