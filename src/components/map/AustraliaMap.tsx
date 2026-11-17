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
  MapSuburbFeature,
} from "@/lib/geo/topojsonLoader";
import {
  getChoroplethColor,
  NO_DATA_COLOR,
} from "@/lib/geo/choropleth";
import homeStyles from "../home/homeStyles";
import { HoverTooltipCard } from "./HoverTooltipCard";
import { MapLegendBar } from "./MapLegendBar";
import { MapStateLayer } from "./MapStateLayer";
import { PanelDrawerDetailSuburb } from "./PanelDrawerDetailSuburb";
import type { QuickInspectData } from "./PanelDrawerDetailSuburb";
import { MarketDataNotice } from "./MarketDataNotice";
import { MapFloatingControls } from "./MapFloatingControls";
import { NationalMapLayer } from "./NationalMapLayer";
import { StateSuburbMap } from "./StateSuburbMap";
import { StateLocator } from "./StateLocator";
import { MapSuburbInspectionCard } from "./MapSuburbInspectionCard";
import { MapStateInspectionCard } from "./MapStateInspectionCard";
import {
  MapSuburbTierPanel,
} from "./MapSuburbTierPanel";
import { AustralianStateStat, computeAustralianStateStats } from "@/lib/geo/stateStats";
import { calculateCompositeScores } from "@/lib/geo/compositeScore";
// NOTE: Mock data imports disabled — data sepenuhnya dari database
// import {
//   MOCK_HOUSES_LEADERBOARD,
//   MOCK_UNITS_LEADERBOARD,
// } from "@/data/mock-leaderboard";

interface AustraliaMapProps {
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

type MapStateCode = SuburbLeaderboardItem["state"];

const STATE_CODE_BY_NAME: Record<string, MapStateCode> = {
  "New South Wales": "NSW",
  Victoria: "VIC",
  Queensland: "QLD",
  "Western Australia": "WA",
  "South Australia": "SA",
  Tasmania: "TAS",
  "Australian Capital Territory": "ACT",
  "Northern Territory": "NT",
};

const CAPITAL_NAME_BY_STATE: Record<MapStateCode, string> = {
  NSW: "Sydney",
  VIC: "Melbourne",
  QLD: "Brisbane",
  WA: "Perth",
  SA: "Adelaide",
  TAS: "Hobart",
  ACT: "Canberra",
  NT: "Darwin",
};

const DEFAULT_STATE_CENTROIDS: Record<string, [number, number]> = {
  NSW: [680, 480],
  VIC: [580, 600],
  QLD: [720, 360],
  WA: [200, 480],
  SA: [490, 530],
  TAS: [610, 680],
  ACT: [650, 520],
  NT: [380, 180],
};

const INITIAL_VIEW: ViewTransform = { scale: 1, x: 0, y: 0 };
const VIEW_CENTER = { x: 440, y: 350 };
const MAP_VIEWBOX = { width: 880, height: 700 };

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
    STATE_CODE_BY_NAME[feature.state] ?? (feature.stateCode as MapStateCode);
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
  activeNationalState: activeNationalStateProp,
  onActiveNationalStateChange,
  stateStats: stateStatsProp,
  selectedYear,
  isDrawerOpen: isDrawerOpenProp,
  onDrawerOpenChange,
}) => {
  const [mapData, setMapData] = useState<AustraliaMapData | null>(null);
  const [mapError, setMapError] = useState<string | null>(null);
  const [view, setView] = useState(INITIAL_VIEW);
  const [isDragging, setIsDragging] = useState(false);
  const [isZoomAnimating, setIsZoomAnimating] = useState(false);
  const [hoveredFeature, setHoveredFeature] = useState<TooltipPosition | null>(null);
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
  const [quickInspect, setQuickInspect] = useState<QuickInspectData | null>(null);
  const [quickInspectError, setQuickInspectError] = useState<string | null>(null);
  const [isQuickInspectLoading, setIsQuickInspectLoading] = useState(false);
  const [canvasSize, setCanvasSize] = useState({ width: 786, height: 683 });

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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const updateSize = () => {
      const { width, height } = canvas.getBoundingClientRect();
      if (width > 0 && height > 0) setCanvasSize({ width, height });
    };

    updateSize();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateSize);
    observer.observe(canvas);
    return () => observer.disconnect();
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

  const isStateSelected = selectedState !== "All Australia";

  // Suburbs di state yang sedang dipilih (Suburb View)
  const stateSuburbs = useMemo(() => {
    if (!isStateSelected) return [];
    return suburbs.filter((item) => item.state === selectedState);
  }, [isStateSelected, selectedState, suburbs]);

  const rankedStateSuburbs = useMemo(() => {
    if (!stateSuburbs.length) return [];
    // If stateSuburbs already have valid distinct ranks starting from 1:
    const sortedByRank = stateSuburbs.slice().sort((a, b) => a.rank - b.rank);
    if (
      sortedByRank[0]?.rank === 1 &&
      sortedByRank.every((item, idx) => item.rank === idx + 1)
    ) {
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
    return sorted.map((item, index) => ({
      ...item,
      rank: index + 1,
    }));
  }, [stateSuburbs]);

  const rankedStateMap = useMemo(
    () => new Map(rankedStateSuburbs.map((item) => [item.id, item])),
    [rankedStateSuburbs],
  );

  // Suburb yang aktif diklik di Suburb View
  // PENTING: Hanya aktif jika ada selectedSuburb yang cocok dengan state saat ini (Figma 212:39060 vs 269:17825)
  const featuredSuburb = useMemo(() => {
    if (!isStateSelected) return null;
    if (selectedSuburb && selectedSuburb.state === selectedState) {
      return (
        rankedStateMap.get(selectedSuburb.id) ??
        selectedSuburb
      );
    }
    return null;
  }, [isStateSelected, rankedStateMap, selectedState, selectedSuburb]);

  const featuredFeature = useMemo(() => {
    if (!featuredSuburb) return null;
    return (
      mapFeatureByCode.get(featuredSuburb.id) ??
      mapFeatureByName.get(
        getSuburbKey(featuredSuburb.suburb, featuredSuburb.state),
      ) ??
      null
    );
  }, [featuredSuburb, mapFeatureByCode, mapFeatureByName]);
  const featuredFeatureId = featuredFeature?.id ?? null;

  // Pewarnaan polygon suburb:
  // Jika di Suburb View dan ada suburb yang dipilih:
  // - Suburb yang dipilih: var(--color-secondary-800) (units) / var(--color-primary-800) (houses)
  // - Suburb lainnya di state tersebut: var(--color-secondary-400) (units) / var(--color-primary-400) (houses)
  // Jika tidak ada suburb yang dipilih:
  // - Choropleth sesuai harga median (secondary ramp untuk units, primary ramp untuk houses)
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
          feature.id === featuredSuburb.id ||
          getSuburbKey(feature.name, feature.stateCode) === selectedKey;
        colors.set(
          feature.id,
          isThisSelected ? selectedColor : otherColor,
        );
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
  }, [
    dataByCode,
    dataByName,
    featuredSuburb,
    isStateSelected,
    mapData,
    priceValues,
    propertyType,
    scaleType,
  ]);

  const inspectionCardPosition = useMemo(() => {
    const width = 239;
    return {
      left: Math.min(24, Math.max(8, canvasSize.width - width - 8)),
      top: 24,
    };
  }, [canvasSize]);

  // Data suburb untuk state yang di-klik di National View (All Australia)
  const nationalStateSuburbs = useMemo(() => {
    if (!activeNationalState || selectedState !== "All Australia") return [];

    // Ambil data suburb dari API yang valid (berstatus published dan memiliki harga > 0)
    return suburbs.filter(
      (item) =>
        item.state === activeNationalState &&
        item.dataStatus !== "not_published" &&
        item.medianPrice != null &&
        item.medianPrice > 0,
    );
  }, [activeNationalState, selectedState, suburbs]);

  const rankedNationalStateSuburbs = useMemo(() => {
    return nationalStateSuburbs
      .slice()
      .sort((a, b) => {
        const aPrice =
          a.dataStatus === "not_published" || a.medianPrice == null
            ? -1
            : a.medianPrice;
        const bPrice =
          b.dataStatus === "not_published" || b.medianPrice == null
            ? -1
            : b.medianPrice;

        // Suburbs with highest valid prices rank first
        if (bPrice !== aPrice) {
          return bPrice - aPrice;
        }
        return a.suburb.localeCompare(b.suburb);
      })
      .map((item, index) => ({
        ...item,
        // Local state rank (Rank 1..6)
        rank: index + 1,
      }));
  }, [nationalStateSuburbs]);

  const stateStats = useMemo(() => {
    return stateStatsProp ?? computeAustralianStateStats(suburbs);
  }, [stateStatsProp, suburbs]);

  const activeStateStat = useMemo(() => {
    if (!activeNationalState) return null;
    return stateStats.find((s) => s.code === activeNationalState) ?? null;
  }, [activeNationalState, stateStats]);

  const nationalRank1Suburb = rankedNationalStateSuburbs[0] ?? null;

  const nationalActiveCapital = useMemo(() => {
    if (!activeNationalState) return "Sydney";
    return (
      mapData?.capitals.find((c) => c.stateCode === activeNationalState)?.name ??
      CAPITAL_NAME_BY_STATE[activeNationalState] ??
      "Sydney"
    );
  }, [activeNationalState, mapData]);

  const nationalInspectionCardPosition = useMemo(() => {
    const width = 297;
    const left = Math.min(350, Math.max(16, canvasSize.width - width - 16));
    const top = 210;
    return { left, top };
  }, [canvasSize]);

  const nationalRank1Feature = useMemo(() => {
    if (!nationalRank1Suburb) return null;
    return (
      mapFeatureByCode.get(nationalRank1Suburb.id) ??
      mapFeatureByName.get(
        getSuburbKey(nationalRank1Suburb.suburb, nationalRank1Suburb.state),
      ) ??
      null
    );
  }, [mapFeatureByCode, mapFeatureByName, nationalRank1Suburb]);

  // Beacon dot koordinat di National View
  const nationalBeaconMapPoint = useMemo(() => {
    if (!activeNationalState || canvasSize.width <= 0 || canvasSize.height <= 0) {
      return null;
    }
    const subCoords = nationalRank1Suburb?.coordinates;
    const suburbViewBoxPoint: [number, number] | null =
      subCoords &&
      subCoords.x > 0 &&
      subCoords.x <= MAP_VIEWBOX.width &&
      subCoords.y > 0 &&
      subCoords.y <= MAP_VIEWBOX.height
        ? [subCoords.x, subCoords.y]
        : null;

    const centroid =
      nationalRank1Feature?.centroid ??
      suburbViewBoxPoint ??
      mapData?.capitals.find((c) => c.stateCode === activeNationalState)?.coordinates ??
      mapData?.states.find((s) => s.id === activeNationalState)?.centroid ??
      DEFAULT_STATE_CENTROIDS[activeNationalState] ??
      null;
    if (!centroid) return null;

    const mapScale = Math.min(
      canvasSize.width / MAP_VIEWBOX.width,
      canvasSize.height / MAP_VIEWBOX.height,
    );
    const offsetX = (canvasSize.width - MAP_VIEWBOX.width * mapScale) / 2;
    const offsetY = (canvasSize.height - MAP_VIEWBOX.height * mapScale) / 2;

    return {
      x: offsetX + (centroid[0] * view.scale + view.x) * mapScale,
      y: offsetY + (centroid[1] * view.scale + view.y) * mapScale,
    };
  }, [activeNationalState, canvasSize, mapData, nationalRank1Feature, nationalRank1Suburb, view]);

  const nationalLeaderLineStart = useMemo(() => {
    const cardWidth = 297;
    const cardHeight = 116;
    const cardCenterY = nationalInspectionCardPosition.top + cardHeight / 2;

    if (!nationalBeaconMapPoint) {
      return {
        x: nationalInspectionCardPosition.left + cardWidth,
        y: cardCenterY,
      };
    }

    const startX =
      nationalBeaconMapPoint.x >= nationalInspectionCardPosition.left + cardWidth
        ? nationalInspectionCardPosition.left + cardWidth
        : nationalBeaconMapPoint.x <= nationalInspectionCardPosition.left
          ? nationalInspectionCardPosition.left
          : nationalInspectionCardPosition.left + cardWidth / 2;

    const startY =
      nationalBeaconMapPoint.x < nationalInspectionCardPosition.left + cardWidth &&
      nationalBeaconMapPoint.x > nationalInspectionCardPosition.left
        ? nationalInspectionCardPosition.top + cardHeight
        : cardCenterY;

    return { x: startX, y: startY };
  }, [nationalBeaconMapPoint, nationalInspectionCardPosition]);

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
      const [[featureMinX, featureMinY], [featureMaxX, featureMaxY]] =
        feature.bounds;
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
      mapData?.capitals.find((capital) => capital.stateCode === selectedState)
        ?.name ??
      CAPITAL_NAME_BY_STATE[selectedState] ??
      "Sydney"
    );
  }, [mapData, selectedState]);

  const itemForFeature = useCallback(
    (feature: MapSuburbFeature) =>
      (isStateSelected ? rankedStateMap.get(feature.id) : null) ??
      dataByCode.get(feature.id) ??
      dataByName.get(getSuburbKey(feature.name, feature.stateCode)) ??
      makeUnpublishedItem(feature),
    [dataByCode, dataByName, isStateSelected, rankedStateMap],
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
      const nextScale = Math.min(1024, Math.max(1, scale));
      animateView({
        scale: nextScale,
        x: VIEW_CENTER.x - center[0] * nextScale,
        y: VIEW_CENTER.y - center[1] * nextScale,
      });
    },
    [animateView],
  );

  const zoomToBounds = useCallback(
    (bounds: [[number, number], [number, number]]) => {
      const [[minX, minY], [maxX, maxY]] = bounds;
      const width = Math.max(1, maxX - minX);
      const height = Math.max(1, maxY - minY);
      const scale = Math.min(
        1024,
        Math.min(
          (MAP_VIEWBOX.width - 80) / width,
          (MAP_VIEWBOX.height - 80) / height,
        ),
      );
      zoomTo([(minX + maxX) / 2, (minY + maxY) / 2], scale);
    },
    [zoomTo],
  );

  const zoomToSuburb = useCallback(
    (feature: MapSuburbFeature) => {
      const [[minX, minY], [maxX, maxY]] = feature.bounds;
      const width = Math.max(0.01, maxX - minX);
      const height = Math.max(0.01, maxY - minY);
      const maxDim = Math.max(width, height);

      // Render suburb comfortably visible on screen (target ~180px with drawer, ~230px without)
      const targetPixelSize = isDrawerOpen ? 180 : 230;
      const calculatedScale = targetPixelSize / maxDim;

      // Generously zoom into small urban suburbs (up to scale 650) while keeping large outback suburbs in view
      const targetScale = Math.min(650, Math.max(3.5, calculatedScale));
      const targetCenterX = isDrawerOpen ? 260 : VIEW_CENTER.x;
      const targetCenterY = VIEW_CENTER.y;

      animateView({
        scale: targetScale,
        x: targetCenterX - feature.centroid[0] * targetScale,
        y: targetCenterY - feature.centroid[1] * targetScale,
      });
    },
    [animateView, isDrawerOpen],
  );

  const resetView = useCallback(() => {
    animateView(INITIAL_VIEW);
    setIsDragging(false);
  }, [animateView]);

  useEffect(() => {
    if (selectedState === "All Australia") {
      resetView();
      return;
    }
    if (selectedSuburb) return;

    // State-specific zoom enhancement for small states & territories (ACT, TAS, VIC, NSW mainland)
    const STATE_ZOOM_CONFIG: Partial<
      Record<
        MapStateCode,
        {
          scale: number;
          center: [number, number];
        }
      >
    > = {
      ACT: {
        center: [652.2, 495.8],
        scale: 58,
      },
      TAS: {
        center: [604.0, 626.3],
        scale: 8.2,
      },
      VIC: {
        center: [593.8, 518.4],
        scale: 6.2,
      },
      NSW: {
        center: [598.0, 447.5],
        scale: 3.4,
      },
    };

    const customZoom = STATE_ZOOM_CONFIG[selectedState as MapStateCode];
    if (customZoom) {
      zoomTo(customZoom.center, customZoom.scale);
      return;
    }

    const feature = mapData?.states.find((state) => state.id === selectedState);
    if (feature) zoomToBounds(feature.bounds);
  }, [mapData, resetToken, resetView, selectedState, selectedSuburb, zoomTo, zoomToBounds]);

  const lastClickedFromMapRef = useRef<string | null>(null);
  const lastAutoZoomedSuburbRef = useRef<string | null>(null);

  useEffect(() => {
    if (!featuredSuburb || !featuredFeature) {
      lastAutoZoomedSuburbRef.current = null;
      return;
    }

    if (lastClickedFromMapRef.current === featuredFeature.id) {
      lastClickedFromMapRef.current = null;
      lastAutoZoomedSuburbRef.current = featuredFeature.id;
      return;
    }

    if (lastAutoZoomedSuburbRef.current !== featuredFeature.id) {
      lastAutoZoomedSuburbRef.current = featuredFeature.id;
      zoomToSuburb(featuredFeature);
    }
  }, [featuredFeature, featuredSuburb, zoomToSuburb]);

  useEffect(() => {
    if (!featuredSuburb || !/^\d{5}$/.test(featuredSuburb.id)) {
      setQuickInspect(null);
      setQuickInspectError(null);
      setIsQuickInspectLoading(false);
      return;
    }

    const controller = new AbortController();
    setQuickInspect(null);
    setIsQuickInspectLoading(true);
    setQuickInspectError(null);
    fetch(`/api/suburbs/${encodeURIComponent(featuredSuburb.id)}/quick-inspect`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          setQuickInspectError("Detailed suburb metrics could not be loaded.");
          return null;
        }
        return response.json() as Promise<{ data: QuickInspectData }>;
      })
      .then((result) => {
        if (result?.data) {
          setQuickInspect(result.data);
        }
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
  }, [featuredSuburb]);

  const handleZoom = (factor: number) => {
    lastAutoZoomedSuburbRef.current = null;
    const previous = view;
    const scale = Math.min(1024, Math.max(1, previous.scale * factor));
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
    setIsDragging(false);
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
  };

  const handlePointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (drag?.pointerId === event.pointerId) {
      const rect = event.currentTarget.getBoundingClientRect();
      const dx = ((event.clientX - drag.clientX) / rect.width) * 880;
      const dy = ((event.clientY - drag.clientY) / rect.height) * 700;
      const screenDist = Math.hypot(
        event.clientX - drag.clientX,
        event.clientY - drag.clientY,
      );
      if (screenDist > 6) {
        drag.moved = true;
        didDragRef.current = true;
        lastAutoZoomedSuburbRef.current = null;
        setIsDragging(true);
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.setPointerCapture(event.pointerId);
        }
      }
      if (drag.moved) {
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
      }
      return;
    }

    const target = event.target as Element;
    const path = target.closest<SVGElement>("[data-sal-id]");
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
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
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

    // In National View: clicking on a state polygon is handled by AustraliaStateMap.
    // Only deselect if clicked on empty canvas background.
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

    // Di Suburb View: klik suburb polygon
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
  const selectedDetail = featuredSuburb;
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
                fontFamily: '"Plus Jakarta Sans", var(--font-display)',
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
                fontFamily: '"Plus Jakarta Sans", var(--font-body)',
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
                  fontFamily: '"Plus Jakarta Sans", var(--font-body)',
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
        <MapFloatingControls
          onZoomIn={() => handleZoom(1.35)}
          onZoomOut={() => handleZoom(1 / 1.35)}
        />
      </header>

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
                !dragRef.current &&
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
              {featuredSuburb && featuredFeature && (
                <g
                  transform={`translate(${featuredFeature.centroid[0]} ${featuredFeature.centroid[1]})`}
                  aria-label={`${featuredSuburb.suburb} selected map marker`}
                >
                  <circle
                    r={12}
                    fill="transparent"
                    pointerEvents="all"
                    data-sal-id={featuredFeature.id}
                    data-name={featuredFeature.name}
                    aria-label={`${featuredSuburb.suburb}, ${featuredSuburb.state}`}
                  />
                </g>
              )}
            </g>
          </svg>
        )}

        {/* ========================================================
            NATIONAL VIEW OVERLAYS (Figma 188:1673)
            Hanya muncul jika di National View dan ada state yang di-klik
            ======================================================== */}

        {/* 1. Leader line di National View dari inspection card ke beacon dot (Figma 188:4608) */}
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

        {/* 3. Card Suburb Tiers 1-6 di National View (Figma 188:2587) */}
        {!isStateSelected &&
          activeNationalState &&
          rankedNationalStateSuburbs.length > 0 && (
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
            onExploreSuburbs={() => {
              onStateSelect(activeNationalState);
            }}
          />
        )}

        {/* ========================================================
            SUBURB VIEW OVERLAYS (Figma 212:39060 & 269:17825)
            - MapSuburbTierPanel TIDAK BOLEH muncul di Suburb View
            - MapSuburbInspectionCard HANYA muncul jika suburb di-klik (featuredSuburb !== null)
            - StateLocator selalu muncul di pojok kanan bawah
            ======================================================== */}

        {/* Suburb Inspection Card pada Suburb View saat ada suburb yang dipilih (Figma 212:39060) */}
        {isStateSelected && featuredSuburb && (
          <MapSuburbInspectionCard
            item={featuredSuburb}
            postcode={quickInspect?.identity.postcode ?? null}
            propertyType={propertyType}
            left={inspectionCardPosition.left}
            top={inspectionCardPosition.top}
            suburbLevel={true}
            onOpenDetails={() => setIsDrawerOpen(true)}
          />
        )}

        {/* Locator Mini-Map di pojok kanan bawah Suburb View (Figma 212:85670 & 269:22374) */}
        {mapData && isStateSelected && (
          <StateLocator
            states={mapData.states}
            selectedState={selectedState}
            onResetToNational={() => onStateSelect("All Australia")}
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
              maxX={canvasSize.width}
              propertyType={propertyType}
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
        viewportCount={viewportSuburbCount}
        propertyType={propertyType}
      />
    </section>
  );
};
