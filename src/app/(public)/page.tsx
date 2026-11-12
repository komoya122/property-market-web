"use client";

import React, { useState, useMemo, useEffect } from "react";
import { AustraliaState, PropertyType, SuburbLeaderboardItem } from "@/types/market";
import { HomeNavbar } from "@/components/home/HomeNavbar";
import { AustraliaMap } from "@/components/map/AustraliaMap";
import { SuburbLeaderboard } from "@/components/home/SuburbLeaderboard";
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
  const [hoveredLeaderboardState, setHoveredLeaderboardState] = useState<AustraliaState | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSuburb, setSelectedSuburb] = useState<SuburbLeaderboardItem | null>(null);
  const [apiSuburbs, setApiSuburbs] = useState<SuburbLeaderboardItem[]>([]);
  const [qualityFilters, setQualityFilters] = useState<QualityFilters>(DEFAULT_QUALITY_FILTERS);
  const [apiError, setApiError] = useState<string | null>(null);
  const [resetToken, setResetToken] = useState(0);
  const scaleType: "log" | "linear" = "log";

  useEffect(() => {
    const controller = new AbortController();
    setApiSuburbs([]);
    setApiError(null);
    const loadLeaderboard = async () => {
      try {
        const params = new URLSearchParams({
          property_type: propertyType,
          limit: "10000",
          page: "1",
        });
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

        setApiSuburbs(mapped);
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
  }, [propertyType, selectedState]);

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
      if (availableInputCount(item) < qualityFilters.minimumInputs) return false;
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

  const filteredSuburbs = useMemo(() => {
    return qualityFilteredSuburbs.filter((item) => {
      const matchState =
        selectedState === "All Australia" || item.state === selectedState;
      const matchSearch =
        !searchQuery.trim() ||
        item.suburb.toLowerCase().includes(searchQuery.trim().toLowerCase());

      return matchState && matchSearch;
    });
  }, [qualityFilteredSuburbs, selectedState, searchQuery]);

  const handleResetView = () => {
    setSelectedState("All Australia");
    setSearchQuery("");
    setSelectedSuburb(null);
    setQualityFilters(DEFAULT_QUALITY_FILTERS);
    setResetToken((token) => token + 1);
  };

  const handleStateChange = (state: AustraliaState) => {
    setSelectedState(state);
    setSelectedSuburb(null);
  };

  const handleSuburbSelect = (suburb: SuburbLeaderboardItem) => {
    setSelectedSuburb(suburb);
    if (suburb.state && suburb.state !== selectedState) {
      setSelectedState(suburb.state);
    }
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

    const nextSuburb: SuburbLeaderboardItem = {
      id: suggestion.salCode2021,
      rank: 0,
      suburb: suggestion.suburbName,
      state: nextState,
      medianPrice: null,
      yoyChange: null,
      volume: null,
      seifaDecile: null,
      colorHex: "#E9E9E9",
      dataStatus: "published",
      coordinates: {
        x: suggestion.centroidLon ?? 0,
        y: suggestion.centroidLat ?? 0,
      },
    };

    setSearchQuery(suggestion.suburbName);
    setSelectedState(nextState);
    setSelectedSuburb(nextSuburb);
  };

  return (
    <div
      style={homeStyles.page}
      className={layoutStyles.page}
      data-node-id="154:5891"
      data-name="Houses"
    >
      {/* Top Navigation Bar */}
      <HomeNavbar
        propertyType={propertyType}
        onPropertyTypeChange={setPropertyType}
        selectedState={selectedState}
        onStateChange={handleStateChange}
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
          suburbs={qualityFilteredSuburbs}
          selectedSuburb={selectedSuburb}
          hoveredLeaderboardState={hoveredLeaderboardState}
          onSuburbSelect={handleSuburbSelect}
          resetToken={resetToken}
          scaleType={scaleType}
        />

        {/* Right Card: Suburb Leaderboard Table */}
        <SuburbLeaderboard
          propertyType={propertyType}
          selectedState={selectedState}
          suburbs={filteredSuburbs}
          selectedSuburb={selectedSuburb}
          onSuburbSelect={handleSuburbSelect}
          onHoverStateChange={setHoveredLeaderboardState}
          errorMessage={apiError}
          scaleType={scaleType}
          qualityFilters={qualityFilters}
          onQualityFiltersChange={setQualityFilters}
        />
      </main>
    </div>
  );
}
