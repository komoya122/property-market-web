"use client";

import React, { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Sidebar } from "@/components/navigation/Sidebar";
import { HomeNavbar } from "@/components/home/HomeNavbar";
import { MarketSummaryCards } from "@/components/home/MarketSummaryCards";
import { AustraliaMap } from "@/components/map/AustraliaMap";
import { SuburbLeaderboard } from "@/components/home/SuburbLeaderboard";
import { useDashboardData } from "@/components/home/hooks/useDashboardData";
import { useDashboardState } from "@/components/home/hooks/useDashboardState";
import layoutStyles from "@/components/home/dashboardLayout.module.css";
import { ErrorStatePage } from "@/components/errors/ErrorStatePage";
import { DEFAULT_QUALITY_FILTERS } from "@/components/filters/FilterQualityRisk";
import type { AustraliaState } from "@/types/market";

const STATE_CODES = new Set<string>(["NSW", "VIC", "QLD", "WA", "SA", "TAS", "ACT", "NT"]);

export default function MarketExplorerPage() {
  const router = useRouter();
  const scaleType: "log" | "linear" = "log";
  const dashboard = useDashboardState();
  const initialQueryAppliedRef = useRef(false);
  const pendingLandingRef = useRef<{
    q: string;
    sal: string | null;
    state: string | null;
    preserveSearch?: boolean;
  } | null>(null);

  // Read initial ?type=houses|units & ?q=...&sal=...&state=... from Landing Page search or View on Map
  useEffect(() => {
    if (typeof window === "undefined" || initialQueryAppliedRef.current) return;
    initialQueryAppliedRef.current = true;

    const params = new URLSearchParams(window.location.search);
    const typeParam = params.get("type");
    const yearParam = params.get("year")?.trim() ?? "";
    const qParam = params.get("q")?.trim() ?? "";
    const suburbParam = params.get("suburb")?.trim() ?? "";
    const salParam = params.get("sal")?.trim() ?? null;
    const stateParam = params.get("state")?.trim().toUpperCase() ?? null;

    if (typeParam === "units" || typeParam === "houses") {
      dashboard.setPropertyType(typeParam);
    }

    if (yearParam && /^\d{4}$/.test(yearParam)) {
      dashboard.setSelectedYear(yearParam);
    }

    if (salParam && stateParam && STATE_CODES.has(stateParam)) {
      const displayName = qParam || suburbParam;
      const preserveSearch = !qParam;
      pendingLandingRef.current = {
        q: displayName,
        sal: salParam,
        state: stateParam,
        preserveSearch,
      };
      dashboard.handleSuggestionSelect(
        {
          salCode2021: salParam,
          suburbName: displayName,
          stateCode: stateParam,
          stateName: stateParam,
          postcode: null,
          centroidLat: null,
          centroidLon: null,
        },
        [],
        { preserveSearch },
      );
    } else if (qParam) {
      const upperQ = qParam.toUpperCase();
      if (STATE_CODES.has(upperQ)) {
        dashboard.handleStateChange(upperQ as AustraliaState);
      } else {
        dashboard.setSearchQuery(qParam);
        pendingLandingRef.current = { q: qParam, sal: null, state: null };
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const {
    availableYears,
    apiSuburbs,
    isLoading,
    apiError,
    isServerError,
    retryLoad,
    stateStats,
    rankedSuburbs,
    filteredSuburbs,
  } = useDashboardData({
    propertyType: dashboard.propertyType,
    selectedState: dashboard.selectedState,
    effectiveTableState: dashboard.effectiveTableState,
    selectedYear: dashboard.selectedYear,
    searchQuery: dashboard.searchQuery,
    qualityFilters: dashboard.qualityFilters,
    onDefaultYearLoaded: dashboard.setSelectedYear,
  });

  // Once apiSuburbs loads, resolve pending landing search (select full suburb record & state)
  useEffect(() => {
    if (!pendingLandingRef.current || apiSuburbs.length === 0) return;
    const pending = pendingLandingRef.current;

    if (pending.sal && pending.state) {
      pendingLandingRef.current = null;
      dashboard.handleSuggestionSelect(
        {
          salCode2021: pending.sal,
          suburbName: pending.q,
          stateCode: pending.state,
          stateName: pending.state,
          postcode: null,
          centroidLat: null,
          centroidLon: null,
        },
        apiSuburbs,
        { preserveSearch: pending.preserveSearch },
      );
      return;
    }

    if (pending.q) {
      pendingLandingRef.current = null;
      const lowerQ = pending.q.toLowerCase();
      const exactMatch =
        apiSuburbs.find((s) => s.suburb.toLowerCase() === lowerQ) ??
        apiSuburbs.find((s) => s.suburb.toLowerCase().includes(lowerQ));
      if (exactMatch) {
        dashboard.handleSuburbSelect(exactMatch);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiSuburbs]);

  useEffect(() => {
    dashboard.syncSelectedSuburb(apiSuburbs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiSuburbs, dashboard.syncSelectedSuburb]);

  const navigateToSuburbDetail = (suburb: { id: string }) => {
    router.push(
      `/suburbs/${encodeURIComponent(suburb.id)}?type=${dashboard.propertyType}&year=${dashboard.selectedYear}`,
    );
  };

  if (isServerError) {
    return (
      <ErrorStatePage
        code="500"
        title="Something went wrong"
        description="We encountered an unexpected server or database error. Please try again in a moment."
        onRetry={retryLoad}
        secondaryHref="/"
        secondaryLabel="Back to Home"
      />
    );
  }

  return (
    <div
      className={layoutStyles.pageContainer}
      data-node-id="858:27990"
      data-name="Market Explorer"
    >
      {/* Global Navigation Sidebar (Market Explorer active) */}
      <Sidebar activeItemId="market-explorer" propertyType={dashboard.propertyType} />

      {/* Main Content */}
      <div
        className={layoutStyles.contentWrapper}
        data-node-id={dashboard.propertyType === "units" ? "855:27460" : "858:27990"}
        data-name={dashboard.propertyType === "units" ? "Market Explorer - Units" : "Market Explorer - Houses"}
        data-property-type={dashboard.propertyType}
      >
        {/* Top Navigation Bar */}
        <HomeNavbar
          propertyType={dashboard.propertyType}
          onPropertyTypeChange={dashboard.setPropertyType}
          selectedState={dashboard.selectedState}
          onStateChange={dashboard.handleStateChange}
          selectedYear={dashboard.selectedYear}
          onYearChange={dashboard.setSelectedYear}
          availableYears={availableYears}
          searchQuery={dashboard.searchQuery}
          onSearchChange={dashboard.setSearchQuery}
          onSelectSuggestion={(suggestion) =>
            dashboard.handleSuggestionSelect(suggestion, apiSuburbs)
          }
          onResetView={() => {
            dashboard.handleResetView(availableYears[0] ?? "2026");
          }}
        />

        {/* Market Explorer Title + 4 Average/Coverage KPI Cards */}
        <MarketSummaryCards
          propertyType={dashboard.propertyType}
          selectedState={dashboard.selectedState}
          suburbs={filteredSuburbs}
          allSuburbs={rankedSuburbs}
        />

        {/* Main Grid: Map (Left) & Top Suburbs Leaderboard (Right) */}
        <main className={layoutStyles.mainGrid}>
          {/* Left Card: Australia Interactive Map */}
          <AustraliaMap
            propertyType={dashboard.propertyType}
            selectedState={dashboard.selectedState}
            onStateSelect={dashboard.handleStateChange}
            suburbs={rankedSuburbs}
            allSuburbs={apiSuburbs}
            isLoadingData={isLoading}
            hasActiveFilters={
              dashboard.qualityFilters.maximumMedianPrice <
                DEFAULT_QUALITY_FILTERS.maximumMedianPrice ||
              dashboard.qualityFilters.minimumSeifaDecile >
                DEFAULT_QUALITY_FILTERS.minimumSeifaDecile ||
              Boolean(dashboard.qualityFilters.observedOnly) ||
              (dashboard.qualityFilters.minimumInputs ?? 0) > 0 ||
              (dashboard.qualityFilters.suburbs?.length ?? 0) > 0
            }
            selectedSuburb={dashboard.selectedSuburb}
            hoveredLeaderboardState={dashboard.hoveredLeaderboardState}
            onSuburbSelect={dashboard.handleSuburbSelect}
            onViewSuburbProfile={navigateToSuburbDetail}
            resetToken={dashboard.resetToken}
            scaleType={scaleType}
            activeNationalState={dashboard.activeMapState}
            onActiveNationalStateChange={dashboard.setActiveMapState}
            stateStats={stateStats}
            selectedYear={dashboard.selectedYear}
            isDrawerOpen={dashboard.isDrawerOpen}
            onDrawerOpenChange={dashboard.setIsDrawerOpen}
          />

          {/* Right Card: Top Suburbs Ranked Leaderboard */}
          <SuburbLeaderboard
            propertyType={dashboard.propertyType}
            selectedState={dashboard.effectiveTableState}
            onStateSelect={dashboard.handleStateSelectFromTable}
            suburbs={filteredSuburbs}
            allSuburbs={rankedSuburbs}
            selectedSuburb={dashboard.selectedSuburb}
            onSuburbSelect={dashboard.handleSuburbSelectFromTable}
            onHoverStateChange={dashboard.setHoveredLeaderboardState}
            errorMessage={apiError}
            scaleType={scaleType}
            qualityFilters={dashboard.qualityFilters}
            onQualityFiltersChange={dashboard.handleQualityFiltersChange}
            stateStats={stateStats}
            selectedYear={dashboard.selectedYear}
            viewVariant="top-suburbs"
          />
        </main>
      </div>
    </div>
  );
}
