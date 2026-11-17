import { useMemo } from "react";
import type { AustraliaState, SuburbLeaderboardItem } from "@/types/market";
import type { AustraliaMapData, MapSuburbFeature } from "@/lib/geo/topojsonLoader";
import type { AustralianStateStat } from "@/lib/geo/stateStats";
import {
  CAPITAL_NAME_BY_STATE,
  DEFAULT_STATE_CENTROIDS,
  MAP_VIEWBOX,
  getSuburbKey,
  type MapStateCode,
  type ViewTransform,
} from "./mapConstants";

interface UseNationalStateInspectionProps {
  activeNationalState: MapStateCode | null;
  selectedState: AustraliaState;
  suburbs: SuburbLeaderboardItem[];
  stateStats: AustralianStateStat[];
  mapData: AustraliaMapData | null;
  mapFeatureByCode: Map<string, MapSuburbFeature>;
  mapFeatureByName: Map<string, MapSuburbFeature>;
  canvasSize: { width: number; height: number };
  view: ViewTransform;
}

export function useNationalStateInspection({
  activeNationalState,
  selectedState,
  suburbs,
  stateStats,
  mapData,
  mapFeatureByCode,
  mapFeatureByName,
  canvasSize,
  view,
}: UseNationalStateInspectionProps) {
  // Data suburb untuk state yang di-klik di National View (All Australia)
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

        if (bPrice !== aPrice) {
          return bPrice - aPrice;
        }
        return a.suburb.localeCompare(b.suburb);
      })
      .map((item, index) => ({
        ...item,
        rank: index + 1,
      }));
  }, [nationalStateSuburbs]);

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

  return {
    nationalStateSuburbs,
    rankedNationalStateSuburbs,
    activeStateStat,
    nationalRank1Suburb,
    nationalActiveCapital,
    nationalInspectionCardPosition,
    nationalBeaconMapPoint,
    nationalLeaderLineStart,
  };
}
