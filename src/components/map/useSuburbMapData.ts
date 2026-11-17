import { useCallback, useMemo } from "react";
import type { AustraliaState, PropertyType, SuburbLeaderboardItem } from "@/types/market";
import type { AustraliaMapData, MapSuburbFeature } from "@/lib/geo/topojsonLoader";
import { getChoroplethColor, NO_DATA_COLOR } from "@/lib/geo/choropleth";
import { calculateCompositeScores } from "@/lib/geo/compositeScore";
import {
  CAPITAL_NAME_BY_STATE,
  MAP_VIEWBOX,
  getStateCode,
  getSuburbKey,
  makeUnpublishedItem,
  type ViewTransform,
} from "./mapConstants";

interface UseSuburbMapDataProps {
  suburbs: SuburbLeaderboardItem[];
  selectedState: AustraliaState;
  selectedSuburb: SuburbLeaderboardItem | null;
  propertyType: PropertyType;
  scaleType: "log" | "linear";
  mapData: AustraliaMapData | null;
  view: ViewTransform;
}

export function useSuburbMapData({
  suburbs,
  selectedState,
  selectedSuburb,
  propertyType,
  scaleType,
  mapData,
  view,
}: UseSuburbMapDataProps) {
  const isStateSelected = selectedState !== "All Australia";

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

  const stateSuburbs = useMemo(() => {
    if (!isStateSelected) return [];
    return suburbs.filter((item) => item.state === selectedState);
  }, [isStateSelected, selectedState, suburbs]);

  const rankedStateSuburbs = useMemo(() => {
    if (!stateSuburbs.length) return [];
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

  return {
    isStateSelected,
    dataByCode,
    dataByName,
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
  };
}
