"use client";

import React, { useState, useMemo } from "react";
import { AustraliaState, PropertyType, SuburbLeaderboardItem } from "@/types/market";
import {
  MOCK_HOUSES_LEADERBOARD,
  MOCK_UNITS_LEADERBOARD,
} from "@/data/mock-leaderboard";
import { HomeNavbar } from "@/components/home/HomeNavbar";
import { AustraliaMap } from "@/components/home/AustraliaMap";
import { SuburbLeaderboard } from "@/components/home/SuburbLeaderboard";
import styles from "@/components/home/Home.module.css";

export default function HomePage() {
  const [propertyType, setPropertyType] = useState<PropertyType>("houses");
  const [selectedState, setSelectedState] = useState<AustraliaState>("All Australia");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSuburb, setSelectedSuburb] = useState<SuburbLeaderboardItem | null>(null);

  // Filter suburbs by Property Type, State, and Search Query
  const filteredSuburbs = useMemo(() => {
    const sourceData =
      propertyType === "houses" ? MOCK_HOUSES_LEADERBOARD : MOCK_UNITS_LEADERBOARD;

    return sourceData.filter((item) => {
      const matchState =
        selectedState === "All Australia" || item.state === selectedState;
      const matchSearch =
        !searchQuery.trim() ||
        item.suburb.toLowerCase().includes(searchQuery.trim().toLowerCase());

      return matchState && matchSearch;
    });
  }, [propertyType, selectedState, searchQuery]);

  const handleResetView = () => {
    setSelectedState("All Australia");
    setSearchQuery("");
    setSelectedSuburb(null);
  };

  return (
    <div className={styles.pageContainer}>
      {/* Top Navigation Bar */}
      <HomeNavbar
        propertyType={propertyType}
        onPropertyTypeChange={setPropertyType}
        selectedState={selectedState}
        onStateChange={setSelectedState}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onResetView={handleResetView}
      />

      {/* Main Grid: Map & Suburb Leaderboard */}
      <main className={styles.mainGrid}>
        {/* Left Card: Australia Interactive Map */}
        <AustraliaMap
          propertyType={propertyType}
          selectedState={selectedState}
          onStateSelect={setSelectedState}
          suburbs={filteredSuburbs}
          selectedSuburb={selectedSuburb}
          onSuburbSelect={setSelectedSuburb}
        />

        {/* Right Card: Suburb Leaderboard Table */}
        <SuburbLeaderboard
          propertyType={propertyType}
          selectedState={selectedState}
          suburbs={filteredSuburbs}
          selectedSuburb={selectedSuburb}
          onSuburbSelect={setSelectedSuburb}
        />
      </main>
    </div>
  );
}
