import React from "react";
import { LandingPage } from "@/components/landing/LandingPage";
"use client";

import React, { useEffect } from "react";
import { Sidebar } from "@/components/navigation/Sidebar";
import { HomeNavbar } from "@/components/home/HomeNavbar";
import { AustraliaMap } from "@/components/map/AustraliaMap";
import { SuburbLeaderboard } from "@/components/home/SuburbLeaderboard";
import { useDashboardData } from "@/components/home/hooks/useDashboardData";
import { useDashboardState } from "@/components/home/hooks/useDashboardState";
import homeStyles from "@/components/home/homeStyles";
import layoutStyles from "@/components/home/dashboardLayout.module.css";

export default function HomePage() {
  return <LandingPage />;
  const scaleType: "log" | "linear" = "log";
  const dashboard = useDashboardState();

  const {
    availableYears,
    apiSuburbs,
    apiError,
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

  useEffect(() => {
    dashboard.syncSelectedSuburb(apiSuburbs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiSuburbs, dashboard.syncSelectedSuburb]);

  return (
    <div
      className={layoutStyles.pageContainer}
      data-node-id="779:24285"
      data-name="Frame 4643"
    >
      {/* Global Navigation Sidebar */}
      <Sidebar activeItemId="dashboard" />

      {/* Main Content Dashboard */}
      <div
        className={layoutStyles.contentWrapper}
        data-node-id={dashboard.propertyType === "units" ? "188:3912" : "154:5891"}
        data-name={dashboard.propertyType === "units" ? "Units Condition" : "Houses"}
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
          onResetView={() => dashboard.handleResetView(availableYears[0] ?? "2026")}
        />

        {/* Main Grid: Map & Suburb Leaderboard */}
        <main className={layoutStyles.mainGrid}>
          {/* Left Card: Australia Interactive Map */}
          <AustraliaMap
            propertyType={dashboard.propertyType}
            selectedState={dashboard.selectedState}
            onStateSelect={dashboard.handleStateChange}
            suburbs={rankedSuburbs}
            selectedSuburb={dashboard.selectedSuburb}
            hoveredLeaderboardState={dashboard.hoveredLeaderboardState}
            onSuburbSelect={dashboard.handleSuburbSelect}
            resetToken={dashboard.resetToken}
            scaleType={scaleType}
            activeNationalState={dashboard.activeMapState}
            onActiveNationalStateChange={dashboard.setActiveMapState}
            stateStats={stateStats}
            selectedYear={dashboard.selectedYear}
            isDrawerOpen={dashboard.isDrawerOpen}
            onDrawerOpenChange={dashboard.setIsDrawerOpen}
          />

          {/* Right Card: Suburb Leaderboard Table */}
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
          />
        </main>
      </div>
    </div>
  );
}
