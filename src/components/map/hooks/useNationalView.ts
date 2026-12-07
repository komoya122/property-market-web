"use client";

import { useCallback, useMemo, useState } from "react";
import type { AustraliaState, SuburbLeaderboardItem } from "@/types/market";
import type { AustraliaMapData } from "@/lib/geo/topojsonLoader";
import type { AustralianStateStat } from "@/lib/geo/stateStats";
import { calculateCompositeScores } from "@/lib/geo/compositeScore";
import {
  CAPITAL_NAME_BY_STATE,
  DEFAULT_STATE_CENTROIDS,
  MAP_VIEWBOX,
} from "../constants/mapConstants";
import type { MapStateCode, ViewTransform } from "../types/mapTypes";

interface UseNationalViewOptions {
  selectedState: AustraliaState;
  suburbs: SuburbLeaderboardItem[];
  stateStats: AustralianStateStat[];
  mapData: AustraliaMapData | null;
  canvasSize: { width: number; height: number };
  view: ViewTransform;
  activeNationalStateProp?: MapStateCode | null;
  onActiveNationalStateChange?: (state: MapStateCode | null) => void;
  onStateSelect: (state: AustraliaState) => void;
}

interface UseNationalViewResult {
  activeNationalState: MapStateCode | null;
  setActiveNationalState: (
    nextOrUpdater:
      | MapStateCode
      | null
      | ((curr: MapStateCode | null) => MapStateCode | null),
  ) => void;
  rankedNationalStateSuburbs: SuburbLeaderboardItem[];
  activeStateStat: AustralianStateStat | null;
  nationalActiveCapital: string;
  nationalInspectionCardPosition: { left: number; top: number };
  nationalBeaconMapPoint: { x: number; y: number } | null;
  nationalLeaderLineStart: { x: number; y: number };
}

export function useNationalView({
  selectedState,
  suburbs,
  stateStats,
  mapData,
  canvasSize,
  view,
  activeNationalStateProp,
  onActiveNationalStateChange,
}: UseNationalViewOptions): UseNationalViewResult {
  const [internalActiveNationalState, setInternalActiveNationalState] =
    useState<MapStateCode | null>(null);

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
      if (activeNationalStateProp === undefined) setInternalActiveNationalState(next);
      onActiveNationalStateChange?.(next);
    },
    [activeNationalStateProp, internalActiveNationalState, onActiveNationalStateChange],
  );

  // Top suburbs for a clicked state in National View
  const nationalStateSuburbs = useMemo(() => {
    if (!activeNationalState || selectedState !== "All Australia") return [];
    return suburbs.filter(
      (item) =>
        item.state === activeNationalState &&
        item.dataStatus !== "not_published" &&
        item.medianPrice != null &&
        item.medianPrice > 0,
    );
  }, [activeNationalState, selectedState, suburbs]);

  const rankedNationalStateSuburbs = useMemo(() => {
    if (nationalStateSuburbs.length === 0) return [];

    // Preserve pre-computed Leaderboard ranks (from rankSuburbsByState) when distinct & positive
    const distinctPositiveRanks = new Set(
      nationalStateSuburbs.filter((item) => item.rank > 0).map((item) => item.rank),
    );
    const hasDistinctRanks = distinctPositiveRanks.size === nationalStateSuburbs.length;

    if (hasDistinctRanks) {
      return nationalStateSuburbs.slice().sort((a, b) => a.rank - b.rank);
    }

    // Fallback: compute Composite Score matching Leaderboard ranking
    const scoreMap = calculateCompositeScores(nationalStateSuburbs);
    return nationalStateSuburbs
      .slice()
      .sort((a, b) => {
        const scoreA = scoreMap.get(a) ?? -1;
        const scoreB = scoreMap.get(b) ?? -1;
        if (scoreB !== scoreA) return scoreB - scoreA;
        const aPrice = a.medianPrice ?? 0;
        const bPrice = b.medianPrice ?? 0;
        if (bPrice !== aPrice) return bPrice - aPrice;
        return a.suburb.localeCompare(b.suburb);
      })
      .map((item, index) => ({ ...item, rank: index + 1 }));
  }, [nationalStateSuburbs]);

  const activeStateStat = useMemo(() => {
    if (!activeNationalState) return null;
    return stateStats.find((s) => s.code === activeNationalState) ?? null;
  }, [activeNationalState, stateStats]);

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
    const left = Math.max(16, canvasSize.width - width - 16);
    return { left, top: 12 };
  }, [canvasSize.width]);

  const nationalBeaconMapPoint = useMemo(() => {
    if (!activeNationalState || canvasSize.width <= 0 || canvasSize.height <= 0) {
      return null;
    }
    const stateFeature = mapData?.states.find((s) => s.id === activeNationalState);
    const centroid =
      stateFeature?.centroid ?? DEFAULT_STATE_CENTROIDS[activeNationalState] ?? null;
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
  }, [activeNationalState, canvasSize, mapData, view]);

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

  return {
    activeNationalState,
    setActiveNationalState,
    rankedNationalStateSuburbs,
    activeStateStat,
    nationalActiveCapital,
    nationalInspectionCardPosition,
    nationalBeaconMapPoint,
    nationalLeaderLineStart,
  };
}
