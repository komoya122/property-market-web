"use client";

import { useEffect, useMemo, useState } from "react";
import { AustraliaState, PropertyType, SuburbLeaderboardItem } from "@/types/market";
import { computeAustralianStateStats } from "@/lib/geo/stateStats";
import { calculateCompositeScores } from "@/lib/geo/compositeScore";
import {
  DEFAULT_QUALITY_FILTERS,
  type QualityFilters,
} from "@/components/filters/FilterQualityRisk";

export interface ApiLeaderboardItem {
  rank: number;
  salCode2021: string;
  suburb: string;
  state: string;
  medianPrice: number | null;
  medianRent: number | null;
  grossYield: number | null;
  yoyChange: number | null;
  salesVolume: number | null;
  seifaDecile: number | null;
  dataStatus: string;
  colorHex: string;
  coordinates: {
    lat: number | null;
    lon: number | null;
  };
}

export function availableInputCount(item: SuburbLeaderboardItem): number {
  return [
    item.medianPrice,
    item.grossYield,
    item.yoyChange,
    item.volume,
    item.seifaDecile,
  ].filter((value) => value != null).length;
}

export function filterQualitySuburbs(
  suburbs: SuburbLeaderboardItem[],
  qualityFilters: QualityFilters,
): SuburbLeaderboardItem[] {
  const hasPriceFilter =
    qualityFilters.maximumMedianPrice < DEFAULT_QUALITY_FILTERS.maximumMedianPrice;
  const hasSeifaFilter =
    qualityFilters.minimumSeifaDecile > DEFAULT_QUALITY_FILTERS.minimumSeifaDecile;
  const selectedSuburbNames =
    qualityFilters.suburbs && qualityFilters.suburbs.length > 0
      ? new Set(qualityFilters.suburbs.map((name) => name.trim().toLowerCase()))
      : null;

  return suburbs.filter((item) => {
    if (qualityFilters.observedOnly && item.dataStatus !== "published") return false;
    if (
      qualityFilters.minimumInputs != null &&
      availableInputCount(item) < qualityFilters.minimumInputs
    ) {
      return false;
    }
    if (
      selectedSuburbNames &&
      !selectedSuburbNames.has(item.suburb.trim().toLowerCase())
    ) {
      return false;
    }
    if (hasPriceFilter) {
      if (item.dataStatus === "not_published" || item.medianPrice == null) {
        return false;
      }
      if (item.medianPrice > qualityFilters.maximumMedianPrice * 1_000_000) {
        return false;
      }
    } else if (
      item.medianPrice != null &&
      item.medianPrice > qualityFilters.maximumMedianPrice * 1_000_000
    ) {
      return false;
    }
    if (hasSeifaFilter) {
      if (item.seifaDecile == null) return false;
      return item.seifaDecile >= qualityFilters.minimumSeifaDecile;
    }
    return (
      item.seifaDecile == null ||
      item.seifaDecile >= qualityFilters.minimumSeifaDecile
    );
  });
}

export function rankSuburbsByState(
  suburbs: SuburbLeaderboardItem[],
): SuburbLeaderboardItem[] {
  const byState = new Map<string, SuburbLeaderboardItem[]>();
  for (const item of suburbs) {
    const list = byState.get(item.state) ?? [];
    list.push(item);
    byState.set(item.state, list);
  }

  const stateRankMap = new Map<string, number>();
  for (const [, list] of byState.entries()) {
    const scoreMap = calculateCompositeScores(list);
    const sorted = [...list].sort((a, b) => {
      const scoreA = scoreMap.get(a) ?? -1;
      const scoreB = scoreMap.get(b) ?? -1;
      if (scoreB !== scoreA) return scoreB - scoreA;
      const aPrice = a.medianPrice ?? 0;
      const bPrice = b.medianPrice ?? 0;
      if (bPrice !== aPrice) return bPrice - aPrice;
      return a.suburb.localeCompare(b.suburb);
    });
    sorted.forEach((item, index) => {
      stateRankMap.set(item.id, index + 1);
    });
  }

  return suburbs.map((item) => ({
    ...item,
    rank: stateRankMap.get(item.id) ?? item.rank,
  }));
}

interface UseDashboardDataParams {
  propertyType: PropertyType;
  selectedState: AustraliaState;
  effectiveTableState: AustraliaState;
  selectedYear: string;
  searchQuery: string;
  qualityFilters: QualityFilters;
  onDefaultYearLoaded?: (latestYear: string) => void;
}

export function useDashboardData({
  propertyType,
  selectedState,
  effectiveTableState,
  selectedYear,
  searchQuery,
  qualityFilters,
  onDefaultYearLoaded,
}: UseDashboardDataParams) {
  const [availableYears, setAvailableYears] = useState<string[]>([]);
  const [apiSuburbs, setApiSuburbs] = useState<SuburbLeaderboardItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isServerError, setIsServerError] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  // Fetch available years from database metadata (defaulting to the newest year)
  useEffect(() => {
    fetch("/api/suburbs/years")
      .then((res) => {
        if (!res.ok) return null;
        return res.json() as Promise<{ data: (number | string)[] }>;
      })
      .then((json) => {
        if (json?.data && json.data.length > 0) {
          const strYears = json.data
            .map(String)
            .filter((y) => {
              const num = parseInt(y, 10);
              return num >= 2021 && num <= 2026;
            });
          setAvailableYears(strYears);
          const latestYear = strYears[0] ?? "2026";
          onDefaultYearLoaded?.(latestYear);
        }
      })
      .catch((err) => console.warn("Could not load available years:", err));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setApiError(null);
    setIsServerError(false);
    const loadLeaderboard = async () => {
      try {
        const params = new URLSearchParams({
          property_type: propertyType,
          limit: "10000",
          page: "1",
        });
        if (selectedYear) {
          params.set("year", selectedYear);
        }
        if (selectedState !== "All Australia") {
          params.set("state", selectedState);
        }

        const firstResponse = await fetch(
          `/api/suburbs/leaderboard?${params}`,
          { signal: controller.signal },
        );
        if (!firstResponse.ok) {
          if (firstResponse.status >= 500) {
            setIsServerError(true);
          }
          throw new Error(`Leaderboard request failed (${firstResponse.status})`);
        }

        const firstPage = (await firstResponse.json()) as {
          data: ApiLeaderboardItem[];
          pagination: { totalPages: number };
        };
        const remainingPages = await Promise.all(
          Array.from(
            { length: Math.max(0, firstPage.pagination.totalPages - 1) },
            async (_, index) => {
              const pageParams = new URLSearchParams(params);
              pageParams.set("page", String(index + 2));
              const response = await fetch(
                `/api/suburbs/leaderboard?${pageParams}`,
                { signal: controller.signal },
              );
              if (!response.ok) {
                if (response.status >= 500) {
                  setIsServerError(true);
                }
                throw new Error(`Leaderboard request failed (${response.status})`);
              }
              return response.json() as Promise<{ data: ApiLeaderboardItem[] }>;
            },
          ),
        );
        const items = [
          ...firstPage.data,
          ...remainingPages.flatMap((page) => page.data),
        ];
        const mapped: SuburbLeaderboardItem[] = items.map((item) => {
          const isPublished = item.dataStatus !== "not_published";
          return {
            id: item.salCode2021,
            rank: item.rank,
            suburb: item.suburb,
            state: item.state as SuburbLeaderboardItem["state"],
            medianPrice: isPublished ? item.medianPrice : null,
            medianRent: isPublished ? item.medianRent : null,
            grossYield: isPublished ? item.grossYield : null,
            yoyChange: isPublished ? item.yoyChange : null,
            volume: isPublished ? item.salesVolume : null,
            seifaDecile: item.seifaDecile,
            colorHex: item.colorHex,
            dataStatus: item.dataStatus,
            coordinates: {
              x: item.coordinates.lon ?? 0,
              y: item.coordinates.lat ?? 0,
            },
          };
        });

        // Calculate Composite Score for default nationwide suburb ranking
        const scoreMap = calculateCompositeScores(mapped);
        const sortedByComposite = [...mapped].sort((a, b) => {
          const scoreA = scoreMap.get(a) ?? -1;
          const scoreB = scoreMap.get(b) ?? -1;
          if (scoreB !== scoreA) return scoreB - scoreA;
          return (b.medianPrice ?? 0) - (a.medianPrice ?? 0);
        });
        const rankMap = new Map(
          sortedByComposite.map((item, index) => [item.id, index + 1]),
        );
        const rankedMapped = mapped.map((item) => ({
          ...item,
          rank: rankMap.get(item.id) ?? item.rank,
        }));

        setApiSuburbs(rankedMapped);
        setApiError(null);
        setIsLoading(false);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        console.error("Could not load suburb leaderboard:", error);
        setApiSuburbs([]);
        setApiError("Leaderboard data could not be loaded.");
        setIsLoading(false);
      }
    };

    void loadLeaderboard();
    return () => {
      controller.abort();
    };
  }, [propertyType, selectedState, selectedYear, reloadToken]);

  const qualityFilteredSuburbs = useMemo(
    () => filterQualitySuburbs(apiSuburbs, qualityFilters),
    [apiSuburbs, qualityFilters],
  );

  const stateStats = useMemo(
    () => computeAustralianStateStats(qualityFilteredSuburbs),
    [qualityFilteredSuburbs],
  );

  const rankedSuburbs = useMemo(
    () => rankSuburbsByState(qualityFilteredSuburbs),
    [qualityFilteredSuburbs],
  );

  const filteredSuburbs = useMemo(() => {
    return rankedSuburbs.filter((item) => {
      const matchState =
        effectiveTableState === "All Australia" || item.state === effectiveTableState;
      const matchSearch =
        !searchQuery.trim() ||
        item.suburb.toLowerCase().includes(searchQuery.trim().toLowerCase());

      return matchState && matchSearch;
    });
  }, [rankedSuburbs, effectiveTableState, searchQuery]);

  return {
    availableYears,
    apiSuburbs,
    isLoading,
    apiError,
    isServerError,
    retryLoad: () => setReloadToken((prev) => prev + 1),
    stateStats,
    rankedSuburbs,
    filteredSuburbs,
  };
}
