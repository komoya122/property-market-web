"use client";

import { useCallback, useEffect, useState } from "react";
import { AustraliaState, PropertyType, SuburbLeaderboardItem } from "@/types/market";
import {
  DEFAULT_QUALITY_FILTERS,
  QualityFilters,
} from "@/components/filters/FilterQualityRisk";
import { useAuthPreferences } from "@/components/auth/AuthSessionContext";

export interface SuburbSuggestion {
  salCode2021: string;
  suburbName: string;
  stateCode: string;
  stateName: string;
  postcode: string | null;
  centroidLat: number | null;
  centroidLon: number | null;
}

const VALID_STATE_CODES = new Set<SuburbLeaderboardItem["state"]>([
  "NSW",
  "VIC",
  "QLD",
  "WA",
  "SA",
  "TAS",
  "ACT",
  "NT",
]);

export function useDashboardState() {
  const authPreferences = useAuthPreferences();
  const initialDefaultState: AustraliaState =
    authPreferences?.defaultState &&
    VALID_STATE_CODES.has(authPreferences.defaultState as SuburbLeaderboardItem["state"])
      ? (authPreferences.defaultState as AustraliaState)
      : "All Australia";

  const [propertyType, setPropertyType] = useState<PropertyType>(
    authPreferences?.defaultPropertyType === "units" ? "units" : "houses",
  );
  const [selectedState, setSelectedState] = useState<AustraliaState>(initialDefaultState);
  const [activeMapState, setActiveMapState] = useState<
    Exclude<AustraliaState, "All Australia"> | null
  >(null);
  const [selectedYear, setSelectedYear] = useState<string>("2026");
  const [hoveredLeaderboardState, setHoveredLeaderboardState] =
    useState<AustraliaState | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSuburb, setSelectedSuburb] =
    useState<SuburbLeaderboardItem | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [qualityFilters, setQualityFilters] = useState<QualityFilters>(
    DEFAULT_QUALITY_FILTERS,
  );
  const [resetToken, setResetToken] = useState(0);

  // Effective state for leaderboard table (driven by clicked state on map when in National View)
  const effectiveTableState: AustraliaState =
    selectedState !== "All Australia"
      ? selectedState
      : activeMapState ?? "All Australia";

  // Ensure qualityFilters.state tracks selectedState whenever the map moves to a suburb level
  useEffect(() => {
    if (selectedState !== "All Australia") {
      setQualityFilters((prev) =>
        prev.state === selectedState
          ? prev
          : {
              ...prev,
              state: selectedState,
              suburbs: [],
              suburb: "",
            },
      );
    }
  }, [selectedState]);

  const syncSelectedSuburb = useCallback((apiSuburbs: SuburbLeaderboardItem[]) => {
    setSelectedSuburb((current) => {
      if (!current) return current;
      const updated = apiSuburbs.find((item) => item.id === current.id);
      return updated && updated !== current ? updated : current;
    });
  }, []);

  const handleQualityFiltersChange = useCallback(
    (newFilters: QualityFilters) => {
      setQualityFilters(newFilters);
      if (newFilters.state !== selectedState) {
        if (newFilters.state === "All Australia") {
          setSelectedState("All Australia");
          setActiveMapState(null);
        } else {
          setSelectedState(newFilters.state);
          setActiveMapState(
            newFilters.state as Exclude<AustraliaState, "All Australia">,
          );
        }
      }
    },
    [selectedState],
  );

  const handleResetView = useCallback((latestYear = "2026") => {
    setSelectedState("All Australia");
    setActiveMapState(null);
    setSelectedYear(latestYear);
    setSearchQuery("");
    setSelectedSuburb(null);
    setIsDrawerOpen(false);
    setQualityFilters(DEFAULT_QUALITY_FILTERS);
    setResetToken((token) => token + 1);
  }, []);

  const handleStateChange = useCallback((state: AustraliaState) => {
    setSelectedState(state);
    setActiveMapState(
      state === "All Australia"
        ? null
        : (state as Exclude<AustraliaState, "All Australia">),
    );
    setSearchQuery("");
    setSelectedSuburb(null);
    setIsDrawerOpen(false);
    setQualityFilters((prev) => ({
      ...prev,
      state,
      suburbs: state === prev.state ? prev.suburbs : [],
      suburb: state === prev.state ? prev.suburb : "",
    }));
  }, []);

  const handleStateSelectFromTable = useCallback((state: AustraliaState) => {
    setSelectedSuburb(null);
    setIsDrawerOpen(false);
    if (state === "All Australia") {
      setActiveMapState(null);
      setSelectedState("All Australia");
      setSearchQuery("");
      setQualityFilters((prev) => ({
        ...prev,
        state: "All Australia",
        suburbs: [],
        suburb: "",
      }));
    } else {
      // Show state inspection tooltip card in national view without leaving National View
      setActiveMapState(state as Exclude<AustraliaState, "All Australia">);
    }
  }, []);

  const handleSuburbSelect = useCallback(
    (suburb: SuburbLeaderboardItem | null) => {
      setSelectedSuburb(suburb);
      if (!suburb) {
        setIsDrawerOpen(false);
        return;
      }
      setIsDrawerOpen(false);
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
    },
    [selectedState],
  );

  const handleSuburbSelectFromTable = useCallback(
    (suburb: SuburbLeaderboardItem) => {
      handleSuburbSelect(suburb);
    },
    [handleSuburbSelect],
  );

  const handleSuggestionSelect = useCallback(
    (
      suggestion: SuburbSuggestion,
      apiSuburbs: SuburbLeaderboardItem[],
      options?: { preserveSearch?: boolean },
    ) => {
      const nextState = VALID_STATE_CODES.has(
        suggestion.stateCode as SuburbLeaderboardItem["state"],
      )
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

      if (!options?.preserveSearch) {
        setSearchQuery(suggestion.suburbName);
      }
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
    },
    [],
  );

  return {
    propertyType,
    setPropertyType,
    selectedState,
    activeMapState,
    setActiveMapState,
    effectiveTableState,
    selectedYear,
    setSelectedYear,
    hoveredLeaderboardState,
    setHoveredLeaderboardState,
    searchQuery,
    setSearchQuery,
    selectedSuburb,
    isDrawerOpen,
    setIsDrawerOpen,
    qualityFilters,
    resetToken,
    syncSelectedSuburb,
    handleQualityFiltersChange,
    handleResetView,
    handleStateChange,
    handleStateSelectFromTable,
    handleSuburbSelect,
    handleSuburbSelectFromTable,
    handleSuggestionSelect,
  };
}
