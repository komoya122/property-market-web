"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { SuburbLeaderboardItem } from "@/types/market";
import { getChoroplethColor, NO_DATA_COLOR } from "@/lib/geo/choropleth";
import { computeAustralianStateStats } from "@/lib/geo/stateStats";
import { calculateCompositeScores } from "@/lib/geo/compositeScore";
import homeStyles from "../home/homeStyles";

// Sub-components
import { HoverTooltipCard } from "./HoverTooltipCard";
import { MapLegendBar } from "./MapLegendBar";
import { MapStateLayer } from "./MapStateLayer";
import { MarketDataNotice } from "./MarketDataNotice";
import { MapFloatingControls } from "./MapFloatingControls";
import { NationalMapLayer } from "./NationalMapLayer";
import { StateSuburbMap } from "./StateSuburbMap";
import { StateLocator } from "./StateLocator";
import { MapSuburbInspectionCard } from "./MapSuburbInspectionCard";
import { MapStateInspectionCard } from "./MapStateInspectionCard";
import { MapSuburbTierPanel } from "./MapSuburbTierPanel";
import { MapTrendChartView } from "./MapTrendChartView";

// Hooks
import { useMapData } from "./hooks/useMapData";
import { useMapView } from "./hooks/useMapView";
import { useSuburbSelection } from "./hooks/useSuburbSelection";
import { useNationalView } from "./hooks/useNationalView";

// Types, constants, utils
import type { AustraliaMapProps, MapStateCode } from "./types/mapTypes";
import { CAPITAL_NAME_BY_STATE, MAP_VIEWBOX } from "./constants/mapConstants";
import { getStateCode, getSuburbKey, makeUnpublishedItem } from "./utils/mapUtils";

export type { AustraliaMapProps };

export const AustraliaMap: React.FC<AustraliaMapProps> = ({
  propertyType,
  selectedState,
  onStateSelect,
  suburbs,
  allSuburbs,
  isLoadingData = false,
  hasActiveFilters = false,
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
  onViewSuburbProfile,
}) => {
  // ── Data & Canvas ────────────────────────────────────────────
  const { mapData, mapError, canvasSize, canvasRef } = useMapData();
  const [panelViewMode, setPanelViewMode] = useState<"state" | "trend">("state");

  // ── Drawer & Quick-Inspect ───────────────────────────────────
  const targetSuburbForInspect = useMemo(() => {
    // featuredSuburb is derived below; use selectedSuburb as fallback for the hook
    return selectedSuburb;
  }, [selectedSuburb]);

  const {
    isDrawerOpen,
    setIsDrawerOpen,
    quickInspect,
    lastClickedFromMapRef,
    lastAutoZoomedSuburbRef,
  } = useSuburbSelection({
    selectedSuburb: targetSuburbForInspect,
    propertyType,
    selectedYear,
    isDrawerOpenProp,
    onDrawerOpenChange,
  });

  // ── Zoom / Pan / Drag ────────────────────────────────────────
  const {
    view,
    isDragging,
    isZoomAnimating,
    hoveredFeature,
    setHoveredFeature,
    svgRef,
    didDragRef,
    handleZoom,
    zoomToSuburb,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
  } = useMapView({
    selectedState,
    selectedSuburb,
    resetToken,
    mapData,
    isDrawerOpen,
    panelViewMode,
    canvasRef,
  });

  // ── State Stats ──────────────────────────────────────────────
  const stateStats = useMemo(
    () => stateStatsProp ?? computeAustralianStateStats(suburbs),
    [stateStatsProp, suburbs],
  );

  // ── National View ────────────────────────────────────────────
  const {
    activeNationalState,
    setActiveNationalState,
    rankedNationalStateSuburbs,
    activeStateStat,
    nationalActiveCapital,
    nationalInspectionCardPosition,
    nationalBeaconMapPoint,
    nationalLeaderLineStart,
  } = useNationalView({
    selectedState,
    suburbs,
    stateStats,
    mapData,
    canvasSize,
    view,
    activeNationalStateProp,
    onActiveNationalStateChange,
    onStateSelect,
  });

  // Reset activeNationalState on resetToken or selectedState changes
  const prevResetTokenRef = useRef(resetToken);
  useEffect(() => {
    if (prevResetTokenRef.current !== resetToken) {
      prevResetTokenRef.current = resetToken;
      if (activeNationalStateProp === undefined) setActiveNationalState(null);
    }
  }, [resetToken, activeNationalStateProp, setActiveNationalState]);

  const prevSelectedStateRef = useRef(selectedState);
  useEffect(() => {
    if (prevSelectedStateRef.current !== selectedState) {
      prevSelectedStateRef.current = selectedState;
      if (selectedState !== "All Australia" && activeNationalStateProp === undefined) {
        setActiveNationalState(null);
      }
    }
  }, [selectedState, activeNationalStateProp, setActiveNationalState]);

  // ── Derived Maps ─────────────────────────────────────────────
  const dataByCode = useMemo(
    () => new Map(suburbs.map((item) => [item.id, item])),
    [suburbs],
  );
  const dataByName = useMemo(
    () => new Map(suburbs.map((item) => [getSuburbKey(item.suburb, item.state), item])),
    [suburbs],
  );
  const mapFeatureByCode = useMemo(
    () => new Map((mapData?.suburbs ?? []).map((feature) => [feature.id, feature])),
    [mapData],
  );
  const mapFeatureByName = useMemo(
    () =>
      new Map(
        (mapData?.suburbs ?? []).map((feature) => [
          getSuburbKey(feature.name, feature.stateCode),
          feature,
        ]),
      ),
    [mapData],
  );

  const priceValues = useMemo(
    () =>
      suburbs
        .filter(
          (item) =>
            item.dataStatus !== "not_published" &&
            item.medianPrice != null &&
            Number.isFinite(item.medianPrice) &&
            item.medianPrice > 0,
        )
        .map((item) => item.medianPrice as number),
    [suburbs],
  );

  const isStateSelected = selectedState !== "All Australia";

  // ── Suburb View: Ranked suburbs for selected state ───────────
  const stateSuburbs = useMemo(() => {
    if (!isStateSelected) return [];
    return suburbs.filter((item) => item.state === selectedState);
  }, [isStateSelected, selectedState, suburbs]);

  const rankedStateSuburbs = useMemo(() => {
    if (!stateSuburbs.length) return [];
    const sortedByRank = stateSuburbs.slice().sort((a, b) => a.rank - b.rank);
    if (sortedByRank[0]?.rank === 1 && sortedByRank.every((item, idx) => item.rank === idx + 1)) {
      return sortedByRank;
    }
    const scoreMap = calculateCompositeScores(stateSuburbs);
    const sorted = [...stateSuburbs].sort((a, b) => {
      const scoreA = scoreMap.get(a) ?? -1;
      const scoreB = scoreMap.get(b) ?? -1;
      if (scoreB !== scoreA) return scoreB - scoreA;
      const aPrice = a.medianPrice ?? 0;
      const bPrice = b.medianPrice ?? 0;
      if (bPrice !== aPrice) return bPrice - aPrice;
      return a.suburb.localeCompare(b.suburb);
    });
    return sorted.map((item, index) => ({ ...item, rank: index + 1 }));
  }, [stateSuburbs]);

  const rankedStateMap = useMemo(
    () => new Map(rankedStateSuburbs.map((item) => [item.id, item])),
    [rankedStateSuburbs],
  );

  // ── Featured (selected) suburb in Suburb View ────────────────
  const featuredSuburb = useMemo(() => {
    if (!isStateSelected) return null;
    if (selectedSuburb && selectedSuburb.state === selectedState) {
      return rankedStateMap.get(selectedSuburb.id) ?? selectedSuburb;
    }
    return null;
  }, [isStateSelected, rankedStateMap, selectedState, selectedSuburb]);

  const featuredFeature = useMemo(() => {
    if (!featuredSuburb) return null;
    return (
      mapFeatureByCode.get(featuredSuburb.id) ??
      mapFeatureByName.get(getSuburbKey(featuredSuburb.suburb, featuredSuburb.state)) ??
      null
    );
  }, [featuredSuburb, mapFeatureByCode, mapFeatureByName]);
  const featuredFeatureId = featuredFeature?.id ?? null;

  // Auto-zoom to suburb on selection (from table or map)
  useEffect(() => {
    if (!featuredSuburb || !featuredFeature) {
      lastAutoZoomedSuburbRef.current = null;
      return;
    }
    if (lastAutoZoomedSuburbRef.current !== featuredFeature.id) {
      lastAutoZoomedSuburbRef.current = featuredFeature.id;
      zoomToSuburb(featuredFeature, isDrawerOpen);
    }
  }, [featuredFeature, featuredSuburb, zoomToSuburb, isDrawerOpen, lastAutoZoomedSuburbRef]);

  // ── Choropleth Colors ────────────────────────────────────────
  const colorBySuburb = useMemo(() => {
    const colors = new Map<string, string>();
    const isSuburbActive = isStateSelected && featuredSuburb !== null;
    const selectedKey = featuredSuburb
      ? getSuburbKey(featuredSuburb.suburb, featuredSuburb.state)
      : null;
    const isUnits = propertyType === "units";
    const selectedColor = isUnits ? "var(--color-secondary-800)" : "var(--color-primary-800)";
    const otherColor = isUnits ? "var(--color-secondary-400)" : "var(--color-primary-400)";

    for (const feature of mapData?.suburbs ?? []) {
      if (isSuburbActive) {
        const isThisSelected =
          feature.id === featuredSuburb!.id ||
          getSuburbKey(feature.name, feature.stateCode) === selectedKey;
        colors.set(feature.id, isThisSelected ? selectedColor : otherColor);
      } else {
        const item =
          dataByCode.get(feature.id) ??
          dataByName.get(getSuburbKey(feature.name, feature.stateCode));
        colors.set(
          feature.id,
          item?.dataStatus === "not_published"
            ? NO_DATA_COLOR
            : getChoroplethColor(item?.medianPrice, priceValues, scaleType, propertyType),
        );
      }
    }
    return colors;
  }, [dataByCode, dataByName, featuredSuburb, isStateSelected, mapData, priceValues, propertyType, scaleType]);

  // ── Misc Derived ─────────────────────────────────────────────
  const inspectionCardPosition = useMemo(() => {
    return {
      left: 16,
      top: 16,
    };
  }, []);

  const suburbFeatures = useMemo(() => {
    if (!mapData) return [];
    const stateCode = getStateCode(selectedState);
    return stateCode
      ? mapData.suburbs.filter((feature) => feature.stateCode === stateCode)
      : [];
  }, [mapData, selectedState]);

  const viewportSuburbCount = useMemo(() => {
    if (selectedState === "All Australia") return undefined;
    const minX = -view.x / view.scale;
    const minY = -view.y / view.scale;
    const maxX = (MAP_VIEWBOX.width - view.x) / view.scale;
    const maxY = (MAP_VIEWBOX.height - view.y) / view.scale;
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

  const activeCapital = useMemo(() => {
    if (selectedState === "All Australia") return "Sydney";
    return (
      mapData?.capitals.find((capital) => capital.stateCode === selectedState)?.name ??
      CAPITAL_NAME_BY_STATE[selectedState as MapStateCode] ??
      "Sydney"
    );
  }, [mapData, selectedState]);

  const itemForFeature = useCallback(
    (feature: Parameters<typeof makeUnpublishedItem>[0]) =>
      (isStateSelected ? rankedStateMap.get(feature.id) : null) ??
      dataByCode.get(feature.id) ??
      dataByName.get(getSuburbKey(feature.name, feature.stateCode)) ??
      makeUnpublishedItem(feature),
    [dataByCode, dataByName, isStateSelected, rankedStateMap],
  );

  const hoveredSuburb = hoveredFeature
    ? mapFeatureByCode.get(hoveredFeature.id) ?? null
    : null;
  const hoveredItem = hoveredSuburb ? itemForFeature(hoveredSuburb) : null;
  const selectedStateHasPublishedData = stateSuburbs.some(
    (item) => item.dataStatus !== "not_published" && item.medianPrice != null,
  );
  const unfilteredStateHasPublishedData = useMemo(() => {
    if (!isStateSelected) return true;
    const source = allSuburbs ?? suburbs;
    return source.some(
      (item) =>
        item.state === selectedState &&
        item.dataStatus !== "not_published" &&
        item.medianPrice != null,
    );
  }, [allSuburbs, isStateSelected, selectedState, suburbs]);
  const legendMinimum = priceValues.length > 0 ? Math.min(...priceValues) : null;
  const legendMaximum = priceValues.length > 0 ? Math.max(...priceValues) : null;

  // ── Map Click Handler ────────────────────────────────────────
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
      lastClickedFromMapRef.current = feature.id;
      lastAutoZoomedSuburbRef.current = feature.id;
      onSuburbSelect(itemForFeature(feature) as SuburbLeaderboardItem);
      setIsDrawerOpen(false);
      setHoveredFeature(null);
      zoomToSuburb(feature, false);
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

  // ── Render ───────────────────────────────────────────────────
  return (
    <section
      style={{ ...homeStyles.card, ...homeStyles.mapCard }}
      data-property-type={propertyType}
    >
      {/* Header */}
      <header
        style={{
          ...homeStyles.mapHeader,
          position: "relative",
          height: 72,
          flex: "0 0 72px",
          alignItems: "center",
          margin: "20px 20px 0",
          padding: 0,
          borderBottom: 0,
        }}
      >
        <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
          <div>
            <h2
              style={{
                ...homeStyles.cardTitle,
                fontFamily: 'var(--font-display)',
                fontSize: 18,
                fontWeight: 700,
                lineHeight: "23px",
                color: "var(--color-text)",
              }}
            >
              {selectedState === "All Australia"
                ? `Australia · Median ${propertyType === "houses" ? "house" : "unit"} price`
                : `Greater ${activeCapital} · Suburb Choropleth`}
            </h2>
            <p
              style={{
                ...homeStyles.cardSubtitle,
                margin: "4px 0 0",
                color: "var(--color-text-muted)",
                fontFamily: 'var(--font-body)',
                fontSize: 12,
                lineHeight: "16px",
              }}
            >
              {selectedState === "All Australia"
                ? "Suburb median sale price by location"
                : `${suburbFeatures.length.toLocaleString("en-AU")} gazetted suburbs · Color mapped by Median Sale Price`}
            </p>
          </div>
          {selectedYear && (
            <div
              style={{
                background:
                  propertyType === "units"
                    ? "var(--color-secondary-50)"
                    : "var(--color-primary-50)",
                padding: "0 12px",
                borderRadius: 10,
                height: 20,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--font-body)',
                  fontWeight: 600,
                  fontSize: 14,
                  lineHeight: "20px",
                  color:
                    propertyType === "units"
                      ? "var(--color-secondary-900)"
                      : "var(--color-primary-900)",
                }}
              >
                {selectedYear}
              </span>
            </div>
          )}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-12)" }}>
          {/* Segmented Toggle: By State vs Trend (Figma node 873:39617) */}
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              height: 32,
              padding: 4,
              background: "var(--color-bg)",
              border: "1px solid var(--color-neutral-50)",
              borderRadius: "var(--radius-input)",
              gap: 2,
            }}
            role="group"
            aria-label="Map panel view mode"
            data-node-id="873:39617"
            data-name="Segmented Toggle"
          >
            {(
              [
                { id: "state", label: "By State" },
                { id: "trend", label: "Trend" },
              ] as const
            ).map((option) => {
              const isSelected = panelViewMode === option.id;
              const activeBg =
                propertyType === "units"
                  ? "var(--color-secondary-900)"
                  : "var(--color-primary-900)";

              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setPanelViewMode(option.id)}
                  aria-pressed={isSelected}
                  style={{
                    height: 24,
                    padding: "0 12px",
                    border: "none",
                    borderRadius: 4,
                    background: isSelected ? activeBg : "transparent",
                    color: isSelected
                      ? "var(--color-primary-contrast)"
                      : "var(--color-neutral-500)",
                    fontFamily: "var(--font-sans)",
                    fontSize: "var(--font-size-12)",
                    fontWeight: isSelected
                      ? "var(--font-weight-semibold)"
                      : "var(--font-weight-medium)",
                    letterSpacing: isSelected ? "0.4px" : "0px",
                    cursor: "pointer",
                    transition: "all var(--transition-fast)",
                    whiteSpace: "nowrap",
                  }}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {panelViewMode === "trend" ? (
        <MapTrendChartView
          propertyType={propertyType}
          selectedYear={selectedYear}
          stateStats={stateStats}
        />
      ) : (
        <>
          {/* Map Canvas */}
          <div
            className="animate-panel-fade"
            style={{
              ...homeStyles.mapCanvas,
              margin: "16px 20px 0",
              ...(isDrawerOpen ? { paddingRight: "min(370px, 52%)" } : {}),
            }}
        ref={canvasRef}
        onPointerLeave={() => setHoveredFeature(null)}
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
        <div
          style={{
            position: "absolute",
            top: 0,
            right: 0,
            zIndex: 10,
          }}
        >
          <MapFloatingControls
            onZoomIn={() => handleZoom(1.35)}
            onZoomOut={() => handleZoom(1 / 1.35)}
          />
        </div>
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
              overflow: "hidden",
              cursor: isDragging ? "grabbing" : "grab",
            }}
            aria-label="Interactive choropleth map of Australian property prices"
            onPointerDown={handlePointerDown}
            onPointerMove={(e) => handlePointerMove(e, canvasRef)}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={() => {
              setHoveredFeature(null);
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
                    features={mapData.states.filter((f) => f.id === selectedState)}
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

        {/* ── National View Overlays ── */}
        {!isStateSelected && activeNationalState && nationalBeaconMapPoint && (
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

        {!isStateSelected && activeNationalState && nationalBeaconMapPoint && (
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

        {!isStateSelected && activeNationalState && rankedNationalStateSuburbs.length > 0 && (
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

        {!isStateSelected && activeNationalState && activeStateStat && (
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
            onExploreSuburbs={() => onStateSelect(activeNationalState)}
            onPointerEnter={() => setHoveredFeature(null)}
          />
        )}

        {/* ── Suburb View Overlays ── */}
        {isStateSelected && featuredSuburb && (
          <MapSuburbInspectionCard
            item={featuredSuburb}
            postcode={quickInspect?.identity.postcode ?? null}
            propertyType={propertyType}
            left={inspectionCardPosition.left}
            top={inspectionCardPosition.top}
            suburbLevel={true}
            onOpenDetails={() => {
              if (onViewSuburbProfile) {
                onViewSuburbProfile(featuredSuburb);
              }
            }}
            onClose={() => onSuburbSelect(null)}
            onPointerEnter={() => setHoveredFeature(null)}
          />
        )}

        {mapData && isStateSelected && (
          <StateLocator
            states={mapData.states}
            selectedState={selectedState}
            onResetToNational={() => onStateSelect("All Australia")}
            propertyType={propertyType}
          />
        )}

        {!isDrawerOpen && hoveredFeature && hoveredSuburb && hoveredItem && hoveredFeature.id !== featuredFeatureId && (
          <HoverTooltipCard
            suburb={hoveredSuburb.name}
            state={hoveredSuburb.stateCode}
            item={hoveredItem}
            x={hoveredFeature.x}
            y={hoveredFeature.y}
            maxX={canvasSize.width}
            propertyType={propertyType}
          />
        )}

        {selectedState !== "All Australia" && !isLoadingData && !selectedStateHasPublishedData && (
          <div style={{ position: "absolute", bottom: "var(--space-12)", left: "var(--space-12)", zIndex: 8 }}>
            {unfilteredStateHasPublishedData || hasActiveFilters ? (
              <MarketDataNotice
                state={selectedState}
                status="No Matches"
                message="No suburbs match the current filter criteria"
              />
            ) : (
              <MarketDataNotice state={selectedState} />
            )}
          </div>
        )}
      </div>

      <MapLegendBar
        minimum={legendMinimum}
        maximum={legendMaximum}
        viewportCount={viewportSuburbCount}
        propertyType={propertyType}
      />
        </>
      )}
    </section>
  );
};
