"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AustraliaState,
  PropertyType,
  SuburbLeaderboardItem,
} from "@/types/market";
import {
  AustraliaMapData,
  MapSuburbFeature,
  loadAustraliaTopoJson,
} from "@/lib/geo/topojsonLoader";
import {
  getChoroplethColor,
  NO_DATA_COLOR,
} from "@/lib/geo/choropleth";
import homeStyles from "./homeStyles";
import { HoverTooltipCard } from "./HoverTooltipCard";
import { MapFloatingControls } from "./MapFloatingControls";
import { MapLegendBar } from "./MapLegendBar";
import { AustraliaStateMap } from "./AustraliaStateMap";
import { MapStateLayer } from "./MapStateLayer";
import { MapSuburbLayer } from "./MapSuburbLayer";
import { PanelDrawerDetailSuburb, QuickInspectData } from "./PanelDrawerDetailSuburb";
import { MarketDataNotice } from "./MarketDataNotice";

interface AustraliaMapProps {
  propertyType: PropertyType;
  selectedState: AustraliaState;
  onStateSelect: (state: AustraliaState) => void;
  suburbs: SuburbLeaderboardItem[];
  selectedSuburb: SuburbLeaderboardItem | null;
  hoveredLeaderboardState: AustraliaState | null;
  onSuburbSelect: (suburb: SuburbLeaderboardItem) => void;
  resetToken: number;
  scaleType: "log" | "linear";
  onScaleTypeChange: (scale: "log" | "linear") => void;
}

interface ViewTransform {
  scale: number;
  x: number;
  y: number;
}

interface TooltipPosition {
  id: string;
  x: number;
  y: number;
}

const STATE_CODE_BY_NAME: Record<string, SuburbLeaderboardItem["state"]> = {
  "New South Wales": "NSW",
  Victoria: "VIC",
  Queensland: "QLD",
  "Western Australia": "WA",
  "South Australia": "SA",
  Tasmania: "TAS",
  "Australian Capital Territory": "ACT",
  "Northern Territory": "NT",
};
const SELECTABLE_STATE_CODES = new Set([
  "NSW",
  "VIC",
  "QLD",
  "WA",
  "SA",
  "TAS",
  "ACT",
  "NT",
]);

const INITIAL_VIEW: ViewTransform = { scale: 1, x: 0, y: 0 };
const VIEW_CENTER = { x: 440, y: 350 };

function normalizedName(name: string): string {
  return name.trim().toLocaleLowerCase("en-AU");
}

function getSuburbKey(name: string, state: string): string {
  return `${normalizedName(name)}-${state.toUpperCase()}`;
}

function getStateCode(state: AustraliaState): string | null {
  return state === "All Australia" ? null : state;
}

function makeUnpublishedItem(
  feature: MapSuburbFeature,
): SuburbLeaderboardItem {
  const stateCode =
    STATE_CODE_BY_NAME[feature.state] ?? (feature.stateCode as SuburbLeaderboardItem["state"]);
  return {
    id: feature.id,
    rank: 0,
    suburb: feature.name,
    state: stateCode,
    medianPrice: null,
    yoyChange: null,
    volume: null,
    seifaDecile: null,
    colorHex: NO_DATA_COLOR,
    dataStatus: "not_published",
    coordinates: { x: feature.centroid[0], y: feature.centroid[1] },
  };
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
  onScaleTypeChange,
}) => {
  const [mapData, setMapData] = useState<AustraliaMapData | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [view, setView] = useState(INITIAL_VIEW);
  const [isDragging, setIsDragging] = useState(false);
  const [isZoomAnimating, setIsZoomAnimating] = useState(false);
  const [hoveredFeature, setHoveredFeature] = useState<TooltipPosition | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [quickInspect, setQuickInspect] = useState<QuickInspectData | null>(null);
  const [quickInspectError, setQuickInspectError] = useState<string | null>(null);
  const [isQuickInspectLoading, setIsQuickInspectLoading] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    clientX: number;
    clientY: number;
    viewX: number;
    viewY: number;
    moved: boolean;
  } | null>(null);
  const didDragRef = useRef(false);
  const frameRef = useRef<number | null>(null);
  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingPanRef = useRef<{ x: number; y: number } | null>(null);
  const handleZoomRef = useRef<(factor: number) => void>(() => {});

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
      if (frameRef.current != null) cancelAnimationFrame(frameRef.current);
      if (transitionTimerRef.current != null) {
        clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  const dataByCode = useMemo(
    () => new Map(suburbs.map((item) => [item.id, item])),
    [suburbs],
  );
  const dataByName = useMemo(
    () =>
      new Map(
        suburbs.map((item) => [getSuburbKey(item.suburb, item.state), item]),
      ),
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
  const colorBySuburb = useMemo(() => {
    const colors = new Map<string, string>();
    for (const feature of mapData?.suburbs ?? []) {
      const item =
        dataByCode.get(feature.id) ??
        dataByName.get(getSuburbKey(feature.name, feature.stateCode));
      colors.set(
        feature.id,
        item?.dataStatus === "not_published"
          ? NO_DATA_COLOR
          : getChoroplethColor(item?.medianPrice, priceValues, scaleType),
      );
    }
    return colors;
  }, [dataByCode, dataByName, mapData, priceValues, scaleType]);

  const selectedFeature =
    selectedSuburb == null
      ? null
      : mapFeatureByCode.get(selectedSuburb.id) ??
        mapFeatureByName.get(getSuburbKey(selectedSuburb.suburb, selectedSuburb.state)) ??
        null;
  const selectedFeatureId = selectedFeature?.id ?? null;

  const suburbFeatures = useMemo(() => {
    if (!mapData) return [];
    const stateCode = getStateCode(selectedState);
    return stateCode
      ? mapData.suburbs.filter((feature) => feature.stateCode === stateCode)
      : [];
  }, [mapData, selectedState]);

  const itemForFeature = useCallback(
    (feature: MapSuburbFeature) =>
      dataByCode.get(feature.id) ??
      dataByName.get(getSuburbKey(feature.name, feature.stateCode)) ??
      makeUnpublishedItem(feature),
    [dataByCode, dataByName],
  );

  const animateView = useCallback((nextView: ViewTransform) => {
    setIsZoomAnimating(true);
    setView(nextView);
    if (transitionTimerRef.current != null) {
      clearTimeout(transitionTimerRef.current);
    }
    transitionTimerRef.current = setTimeout(
      () => setIsZoomAnimating(false),
      320,
    );
  }, []);

  const zoomTo = useCallback(
    (center: [number, number], scale = 3.2) => {
      const nextScale = Math.min(8, Math.max(1, scale));
      animateView({
        scale: nextScale,
        x: VIEW_CENTER.x - center[0] * nextScale,
        y: VIEW_CENTER.y - center[1] * nextScale,
      });
    },
    [animateView],
  );

  const resetView = useCallback(() => {
    animateView(INITIAL_VIEW);
    setIsDragging(false);
  }, [animateView]);

  useEffect(() => {
    if (selectedSuburb && selectedFeature) {
      zoomTo(selectedFeature.centroid);
      return;
    }
    if (selectedState === "All Australia") {
      resetView();
      return;
    }
    const feature = mapData?.states.find((state) => state.id === selectedState);
    if (feature) zoomTo(feature.centroid, 2.3);
  }, [mapData, resetToken, resetView, selectedFeature, selectedState, selectedSuburb, zoomTo]);

  useEffect(() => {
    if (!isDrawerOpen || !selectedSuburb || !/^\d{5}$/.test(selectedSuburb.id)) {
      setQuickInspect(null);
      setQuickInspectError(null);
      return;
    }

    const controller = new AbortController();
    setQuickInspect(null);
    setIsQuickInspectLoading(true);
    setQuickInspectError(null);
    fetch(`/api/suburbs/${encodeURIComponent(selectedSuburb.id)}/quick-inspect`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Quick inspect request failed (${response.status})`);
        }
        return response.json() as Promise<{ data: QuickInspectData }>;
      })
      .then((result) => {
        setQuickInspect(result.data);
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        console.error("Could not load quick-inspect profile:", error);
        setQuickInspectError("Detailed suburb metrics could not be loaded.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsQuickInspectLoading(false);
      });

    return () => controller.abort();
  }, [isDrawerOpen, selectedSuburb]);

  const handleZoom = (factor: number) => {
    const previous = view;
    const scale = Math.min(8, Math.max(1, previous.scale * factor));
    const ratio = scale / previous.scale;
    animateView({
      scale,
      x: VIEW_CENTER.x - (VIEW_CENTER.x - previous.x) * ratio,
      y: VIEW_CENTER.y - (VIEW_CENTER.y - previous.y) * ratio,
    });
  };
  handleZoomRef.current = handleZoom;

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      handleZoomRef.current(event.deltaY < 0 ? 1.12 : 1 / 1.12);
    };
    svg.addEventListener("wheel", onWheel, { passive: false });

    return () => svg.removeEventListener("wheel", onWheel);
  }, [mapData]);

  const handlePointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    if (event.button !== 0) return;
    setIsDragging(true);
    setIsZoomAnimating(false);
    dragRef.current = {
      pointerId: event.pointerId,
      clientX: event.clientX,
      clientY: event.clientY,
      viewX: view.x,
      viewY: view.y,
      moved: false,
    };
    didDragRef.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (drag?.pointerId === event.pointerId) {
      const rect = event.currentTarget.getBoundingClientRect();
      const dx = ((event.clientX - drag.clientX) / rect.width) * 880;
      const dy = ((event.clientY - drag.clientY) / rect.height) * 700;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      if (drag.moved) didDragRef.current = true;
      pendingPanRef.current = { x: drag.viewX + dx, y: drag.viewY + dy };
      if (frameRef.current == null) {
        frameRef.current = requestAnimationFrame(() => {
          if (pendingPanRef.current) {
            setView((previous) => ({
              ...previous,
              ...pendingPanRef.current,
            }));
          }
          frameRef.current = null;
        });
      }
      return;
    }

    const target = event.target as Element;
    const path = target.closest<SVGPathElement>("[data-sal-id]");
    const id = path?.dataset.salId;
    if (!id || !canvasRef.current) {
      setHoveredFeature(null);
      return;
    }
    const rect = canvasRef.current.getBoundingClientRect();
    setHoveredFeature((previous) => {
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (
        previous?.id === id &&
        Math.abs(previous.x - x) < 3 &&
        Math.abs(previous.y - y) < 3
      ) {
        return previous;
      }
      return { id, x, y };
    });
  };

  const handlePointerUp = (event: React.PointerEvent<SVGSVGElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null;
      setIsDragging(false);
    }
  };

  const handleMapClick = (event: React.MouseEvent<SVGSVGElement>) => {
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
    const target = event.target as Element;
    const statePath = target.closest<SVGPathElement>("[data-state-code]");
    if (selectedState === "All Australia" && statePath?.dataset.stateCode) {
      if (SELECTABLE_STATE_CODES.has(statePath.dataset.stateCode)) {
        onStateSelect(statePath.dataset.stateCode as AustraliaState);
        setHoveredFeature(null);
      }
      return;
    }

    const suburbPath = target.closest<SVGPathElement>("[data-sal-id]");
    const feature = suburbPath?.dataset.salId
      ? mapFeatureByCode.get(suburbPath.dataset.salId)
      : null;
    if (feature) {
      onSuburbSelect(itemForFeature(feature));
      setHoveredFeature(null);
    }
  };

  const hoveredSuburb = hoveredFeature
    ? mapFeatureByCode.get(hoveredFeature.id) ?? null
    : null;
  const hoveredItem = hoveredSuburb ? itemForFeature(hoveredSuburb) : null;
  const selectedDetail = selectedSuburb;
  const selectedStateHasPublishedData = suburbs.some(
    (item) => item.dataStatus !== "not_published" && item.medianPrice != null,
  );
  const legendMinimum = priceValues.length > 0 ? Math.min(...priceValues) : null;
  const legendMaximum = priceValues.length > 0 ? Math.max(...priceValues) : null;

  return (
    <section style={{ ...homeStyles.card, ...homeStyles.mapCard }}>
      <header style={homeStyles.mapHeader}>
        <div>
          <h2 style={homeStyles.cardTitle}>
            {selectedState === "All Australia"
              ? `Australia · Median ${propertyType === "houses" ? "house" : "unit"} price`
              : `${selectedState} · Suburb Choropleth`}
          </h2>
          <p style={homeStyles.cardSubtitle}>
            {selectedState === "All Australia"
              ? "Suburb median sale price by location"
              : `${suburbFeatures.length.toLocaleString("en-AU")} SAL boundaries · Color mapped by Median Sale Price`}
          </p>
        </div>
      </header>

      <div
        style={{
          ...homeStyles.mapCanvas,
          ...(isDrawerOpen ? { paddingRight: "min(370px, 52%)" } : {}),
        }}
        ref={canvasRef}
      >
        <MapFloatingControls
          onZoomIn={() => handleZoom(1.35)}
          onZoomOut={() => handleZoom(1 / 1.35)}
        />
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
              cursor: isDragging ? "grabbing" : "grab",
              transition: isZoomAnimating ? "transform var(--transition-slow)" : undefined,
            }}
            aria-label="Interactive choropleth map of Australian property prices"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={(event) => {
              const nextTarget = event.relatedTarget;
              if (
                !dragRef.current &&
                !(nextTarget instanceof Element && nextTarget.closest('[role="tooltip"]'))
              ) {
                setHoveredFeature(null);
              }
            }}
            onClick={handleMapClick}
          >
            <g transform={`translate(${view.x} ${view.y}) scale(${view.scale})`}>
              {selectedState === "All Australia" ? (
                <AustraliaStateMap
                  states={mapData.states}
                  hoveredStateCode={hoveredLeaderboardState}
                  onStateSelect={onStateSelect}
                />
              ) : (
                <>
                  <MapStateLayer
                    features={mapData.states.filter(
                      (feature) => feature.id === selectedState,
                    )}
                    colors={new Map([[selectedState, "var(--color-primary-50)"]])}
                    selectedState={selectedState}
                  />
                  <MapSuburbLayer
                    features={suburbFeatures}
                    colors={colorBySuburb}
                    selectedId={selectedFeatureId}
                  />
                  {selectedState === "NSW" &&
                    mapData.capitals
                      .filter((capital) => capital.stateCode === "NSW")
                      .map((capital) => (
                        <g
                          style={{ pointerEvents: "none" }}
                          key={capital.stateCode}
                          transform={`translate(${capital.coordinates[0]} ${capital.coordinates[1]})`}
                          aria-label="Sydney CBD"
                        >
                          <image
                            href="/icons/map-star.svg"
                            x="-6.95"
                            y="-6.65"
                            width="13.9"
                            height="13.3"
                          />
                          <text
                            x="10"
                            y="4"
                            fill="var(--color-neutral-900)"
                            fontSize="10"
                            fontWeight="600"
                            paintOrder="stroke"
                            stroke="var(--color-bg)"
                            strokeWidth="3"
                          >CBD</text>
                          <title>Sydney CBD</title>
                        </g>
                      ))}
                </>
              )}
            </g>
          </svg>
        )}

        {hoveredFeature && hoveredSuburb && hoveredItem && (
          <HoverTooltipCard
            suburb={hoveredSuburb.name}
            state={hoveredSuburb.stateCode}
            item={hoveredItem}
            x={hoveredFeature.x}
            y={hoveredFeature.y}
            maxX={canvasRef.current?.clientWidth ?? 0}
            onQuickInspect={() => {
                onSuburbSelect(hoveredItem);
                setHoveredFeature(null);
                setIsDrawerOpen(true);
            }}
          />
        )}

        {selectedState !== "All Australia" && !selectedStateHasPublishedData && (
          <div style={{ position: "absolute", bottom: "var(--space-12)", left: "var(--space-12)" }}>
            <MarketDataNotice state={selectedState} />
          </div>
        )}

        {isDrawerOpen && selectedDetail && (
          <PanelDrawerDetailSuburb
            suburb={selectedDetail}
            propertyType={propertyType}
            details={quickInspect}
            loading={isQuickInspectLoading}
            error={quickInspectError}
            onClose={() => setIsDrawerOpen(false)}
          />
        )}
      </div>

      <MapLegendBar
        minimum={legendMinimum}
        maximum={legendMaximum}
        scaleType={scaleType}
        onScaleTypeChange={onScaleTypeChange}
      />
    </section>
  );
};
