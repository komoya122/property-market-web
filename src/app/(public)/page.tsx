"use client";

import React, { useState, useMemo, useEffect } from "react";
import { AustraliaState, PropertyType, SuburbLeaderboardItem } from "@/types/market";
import { HomeNavbar } from "@/components/home/HomeNavbar";
import { AustraliaMap } from "@/components/map/AustraliaMap";
import { SuburbLeaderboard } from "@/components/home/SuburbLeaderboard";
import { computeAustralianStateStats } from "@/lib/geo/stateStats";
import { calculateCompositeScores } from "@/lib/geo/compositeScore";
import {
  DEFAULT_QUALITY_FILTERS,
  QualityFilters,
} from "@/components/home/FilterQualityRisk";
import homeStyles from "@/components/home/homeStyles";
import layoutStyles from "@/components/home/dashboardLayout.module.css";

interface ApiLeaderboardItem {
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

function availableInputCount(item: SuburbLeaderboardItem) {
  return [
    item.medianPrice,
    item.grossYield,
    item.yoyChange,
    item.volume,
    item.seifaDecile,
  ].filter((value) => value != null).length;
}

export default function HomePage() {
  const [propertyType, setPropertyType] = useState<PropertyType>("houses");
  const [selectedState, setSelectedState] = useState<AustraliaState>("All Australia");
  const [activeMapState, setActiveMapState] = useState<Exclude<AustraliaState, "All Australia"> | null>(null);
  const [selectedYear, setSelectedYear] = useState<string>("2026");
  const [availableYears, setAvailableYears] = useState<string[]>([]);
  const [hoveredLeaderboardState, setHoveredLeaderboardState] = useState<AustraliaState | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSuburb, setSelectedSuburb] = useState<SuburbLeaderboardItem | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [apiSuburbs, setApiSuburbs] = useState<SuburbLeaderboardItem[]>([]);
  const [qualityFilters, setQualityFilters] = useState<QualityFilters>(DEFAULT_QUALITY_FILTERS);
  const [apiError, setApiError] = useState<string | null>(null);
  const [resetToken, setResetToken] = useState(0);
  const scaleType: "log" | "linear" = "log";

  // Fetch available years from database metadata (defaulting to the newest year)
  useEffect(() => {
    fetch("/api/suburbs/years")
      .then((res) => {
        if (!res.ok) return null;
        return res.json() as Promise<{ data: (number | string)[] }>;
      })
      .then((json) => {
        if (json?.data && json.data.length > 0) {
          const strYears = json.data.map(String);
          setAvailableYears(strYears);
          const latestYear = strYears[0] ?? "2026";
          setSelectedYear(latestYear);
        }
      })
      .catch((err) => console.warn("Could not load available years:", err));
  }, []);

  // Effective state for leaderboard table (driven by clicked state on map when in National View)
  const effectiveTableState: AustraliaState =
    selectedState !== "All Australia" ? selectedState : activeMapState ?? "All Australia";

  useEffect(() => {
    const controller = new AbortController();
    setApiError(null);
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
          throw new Error(`Leaderboard request failed (${firstResponse.status})`);
        }

        const firstPage = await firstResponse.json() as {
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

        // Hitung Composite Score untuk penentuan ranking default seluruh suburb
        const scoreMap = calculateCompositeScores(mapped);
        const sortedByComposite = [...mapped].sort((a, b) => {
          const scoreA = scoreMap.get(a) ?? -1;
          const scoreB = scoreMap.get(b) ?? -1;
          if (scoreB !== scoreA) return scoreB - scoreA;
          return (b.medianPrice ?? 0) - (a.medianPrice ?? 0);
        });
        const rankMap = new Map(sortedByComposite.map((item, index) => [item.id, index + 1]));
        const rankedMapped = mapped.map((item) => ({
          ...item,
          rank: rankMap.get(item.id) ?? item.rank,
        }));

        setApiSuburbs(rankedMapped);
        setApiError(null);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        console.error("Could not load suburb leaderboard:", error);
        setApiSuburbs([]);
        setApiError("Leaderboard data could not be loaded.");
      }
    };

    void loadLeaderboard();
    return () => {
      controller.abort();
    };
  }, [propertyType, selectedState, selectedYear]);

  useEffect(() => {
    if (!selectedSuburb) return;
    const updatedSuburb = apiSuburbs.find(
      (item) => item.id === selectedSuburb.id,
    );
    if (updatedSuburb && updatedSuburb !== selectedSuburb) {
      setSelectedSuburb(updatedSuburb);
    }
  }, [apiSuburbs, selectedSuburb]);

  const qualityFilteredSuburbs = useMemo(() => {
    return apiSuburbs.filter((item) => {
      if (qualityFilters.observedOnly && item.dataStatus !== "published") return false;
      if (
        qualityFilters.minimumInputs != null &&
        availableInputCount(item) < qualityFilters.minimumInputs
      ) {
        return false;
      }
      if (
        item.medianPrice != null &&
        item.medianPrice > qualityFilters.maximumMedianPrice * 1_000_000
      ) {
        return false;
      }
      return (
        item.seifaDecile == null ||
        item.seifaDecile >= qualityFilters.minimumSeifaDecile
      );
    });
  }, [apiSuburbs, qualityFilters]);

  const stateStats = useMemo(() => {
    return computeAustralianStateStats(qualityFilteredSuburbs);
  }, [qualityFilteredSuburbs]);

  const stateRankMap = useMemo(() => {
    const byState = new Map<string, SuburbLeaderboardItem[]>();
    for (const item of qualityFilteredSuburbs) {
      const list = byState.get(item.state) ?? [];
      list.push(item);
      byState.set(item.state, list);
    }

    const map = new Map<string, number>();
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
        map.set(item.id, index + 1);
      });
    }

    return map;
  }, [qualityFilteredSuburbs]);

  const rankedSuburbs = useMemo(() => {
    return qualityFilteredSuburbs.map((item) => ({
      ...item,
      rank: stateRankMap.get(item.id) ?? item.rank,
    }));
  }, [qualityFilteredSuburbs, stateRankMap]);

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

  // Ensure qualityFilters.state tracks selectedState whenever the map moves to a suburb level
  useEffect(() => {
    if (selectedState !== "All Australia") {
      setQualityFilters((prev) =>
        prev.state === selectedState
          ? prev
          : {
              ...prev,
              state: selectedState,
              suburbs: prev.state === selectedState ? prev.suburbs : [],
              suburb: prev.state === selectedState ? prev.suburb : "",
            },
      );
    }
  }, [selectedState]);

  const handleQualityFiltersChange = (newFilters: QualityFilters) => {
    setQualityFilters(newFilters);
    if (newFilters.state !== selectedState) {
      if (newFilters.state === "All Australia") {
        setSelectedState("All Australia");
        setActiveMapState(null);
      } else {
        setSelectedState(newFilters.state);
        setActiveMapState(newFilters.state as Exclude<AustraliaState, "All Australia">);
      }
    }
  };

  const handleResetView = () => {
    setSelectedState("All Australia");
    setActiveMapState(null);
    setSelectedYear(availableYears[0] ?? "2026");
    setSearchQuery("");
    setSelectedSuburb(null);
    setIsDrawerOpen(false);
    setQualityFilters(DEFAULT_QUALITY_FILTERS);
    setResetToken((token) => token + 1);
  };

  const handleStateChange = (state: AustraliaState) => {
    setSelectedState(state);
    setActiveMapState(state === "All Australia" ? null : (state as Exclude<AustraliaState, "All Australia">));
    setSelectedSuburb(null);
    setIsDrawerOpen(false);
    setQualityFilters((prev) => ({
      ...prev,
      state,
      suburbs: state === prev.state ? prev.suburbs : [],
      suburb: state === prev.state ? prev.suburb : "",
    }));
  };

  const handleStateSelectFromTable = (state: AustraliaState) => {
    setSelectedSuburb(null);
    setIsDrawerOpen(false);
    if (state === "All Australia") {
      // Reset ke national view
      setActiveMapState(null);
      setSelectedState("All Australia");
      setQualityFilters((prev) => ({
        ...prev,
        state: "All Australia",
        suburbs: [],
        suburb: "",
      }));
    } else {
      const st = state as Exclude<AustraliaState, "All Australia">;
      // Hanya tampilkan card tooltip state di national view,
      // JANGAN navigasi ke suburb view (setSelectedState tetap "All Australia")
      setActiveMapState(st);
      // selectedState tetap "All Australia" agar map stay di national view
    }
  };

  const handleSuburbSelect = (suburb: SuburbLeaderboardItem | null) => {
    setSelectedSuburb(suburb);
    if (!suburb) {
      setIsDrawerOpen(false);
      return;
    }
    setIsDrawerOpen(true);
    if (suburb.state && suburb.state !== selectedState) {
      setSelectedState(suburb.state);
      setActiveMapState(suburb.state);
      setQualityFilters((prev) => ({
        ...prev,
        state: suburb.state,
        suburbs: [],
        suburb: "",
      }));
    }
  };

  const handleSuburbSelectFromTable = (suburb: SuburbLeaderboardItem) => {
    handleSuburbSelect(suburb);
    setIsDrawerOpen(true);
  };

  const handleSuggestionSelect = (suggestion: {
    salCode2021: string;
    suburbName: string;
    stateCode: string;
    stateName: string;
    postcode: string | null;
    centroidLat: number | null;
    centroidLon: number | null;
  }) => {
    const validStateCodes = new Set<SuburbLeaderboardItem["state"]>([
      "NSW",
      "VIC",
      "QLD",
      "WA",
      "SA",
      "TAS",
      "ACT",
      "NT",
    ]);

    const nextState = validStateCodes.has(suggestion.stateCode as SuburbLeaderboardItem["state"])
      ? (suggestion.stateCode as SuburbLeaderboardItem["state"])
      : "NSW";

    const existing = apiSuburbs.find((it) => it.id === suggestion.salCode2021);

    const nextSuburb: SuburbLeaderboardItem = existing ?? {
      id: suggestion.salCode2021,
      rank: 0,
      suburb: suggestion.suburbName,
      state: nextState,
      medianPrice: null,
      medianRent: null,
      grossYield: null,
      volume: null,
      yoyChange: null,
      seifaDecile: null,
      colorHex: "var(--color-neutral-300, #D1D5DB)",
      dataStatus: "not_published",
      coordinates: {
        x: suggestion.centroidLon ?? 0,
        y: suggestion.centroidLat ?? 0,
      },
    };

    setSearchQuery(suggestion.suburbName);
    setSelectedState(nextState);
    setActiveMapState(nextState);
    setSelectedSuburb(nextSuburb);
    setIsDrawerOpen(true);
    setQualityFilters((prev) => ({
      ...prev,
      state: nextState,
      suburbs: [],
      suburb: "",
    }));
  };

  return (
    <div
      style={homeStyles.page}
      className={layoutStyles.page}
      data-node-id={propertyType === "units" ? "188:3912" : "154:5891"}
      data-name={propertyType === "units" ? "Units Condition" : "Houses"}
      data-property-type={propertyType}
    >
      {/* Top Navigation Bar */}
      <HomeNavbar
        propertyType={propertyType}
        onPropertyTypeChange={setPropertyType}
        selectedState={selectedState}
        onStateChange={handleStateChange}
        selectedYear={selectedYear}
        onYearChange={setSelectedYear}
        availableYears={availableYears}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSelectSuggestion={handleSuggestionSelect}
        onResetView={handleResetView}
      />

      {/* Main Grid: Map & Suburb Leaderboard */}
      <main className={layoutStyles.mainGrid}>
        {/* Left Card: Australia Interactive Map */}
        <AustraliaMap
          propertyType={propertyType}
          selectedState={selectedState}
          onStateSelect={handleStateChange}
          suburbs={rankedSuburbs}
          selectedSuburb={selectedSuburb}
          hoveredLeaderboardState={hoveredLeaderboardState}
          onSuburbSelect={handleSuburbSelect}
          resetToken={resetToken}
          scaleType={scaleType}
          activeNationalState={activeMapState}
          onActiveNationalStateChange={setActiveMapState}
          stateStats={stateStats}
          selectedYear={selectedYear}
          isDrawerOpen={isDrawerOpen}
          onDrawerOpenChange={setIsDrawerOpen}
        />

        {/* Right Card: Suburb Leaderboard Table */}
        <SuburbLeaderboard
          propertyType={propertyType}
          selectedState={effectiveTableState}
          onStateSelect={handleStateSelectFromTable}
          suburbs={filteredSuburbs}
          allSuburbs={rankedSuburbs}
          selectedSuburb={selectedSuburb}
          onSuburbSelect={handleSuburbSelectFromTable}
          onHoverStateChange={setHoveredLeaderboardState}
          errorMessage={apiError}
          scaleType={scaleType}
          qualityFilters={qualityFilters}
          onQualityFiltersChange={handleQualityFiltersChange}
          stateStats={stateStats}
          selectedYear={selectedYear}
        />
      </main>
    </div>
  );
}
