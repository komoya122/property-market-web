"use client";

import React, { useState, useMemo, useEffect } from "react";
import { AustraliaState, PropertyType, SuburbLeaderboardItem } from "@/types/market";
import {
  MOCK_HOUSES_LEADERBOARD,
  MOCK_UNITS_LEADERBOARD,
} from "@/data/mock-leaderboard";
import { HomeNavbar } from "@/components/home/HomeNavbar";
import { AustraliaMap } from "@/components/home/AustraliaMap";
import { SuburbLeaderboard } from "@/components/home/SuburbLeaderboard";
import styles from "@/components/home/Home.module.css";

interface ApiLeaderboardItem {
  rank: number;
  salCode2021: string;
  suburb: string;
  state: string;
  medianPrice: number | null;
  yoyChange: number | null;
  salesVolume: number | null;
  seifaDecile: number | null;
  colorHex: string;
  coordinates: {
    lat: number | null;
    lon: number | null;
  };
}

export default function HomePage() {
  const [propertyType, setPropertyType] = useState<PropertyType>("houses");
  const [selectedState, setSelectedState] = useState<AustraliaState>("All Australia");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSuburb, setSelectedSuburb] = useState<SuburbLeaderboardItem | null>(null);
  const [apiSuburbs, setApiSuburbs] = useState<SuburbLeaderboardItem[] | null>(null);

  // Ambil data real-time dari API /api/suburbs/leaderboard saat filter berubah
  useEffect(() => {
    let isMounted = true;
    const params = new URLSearchParams();
    if (selectedState !== "All Australia") {
      params.set("state", selectedState);
    }
    params.set("property_type", propertyType);
    params.set("limit", "50");

    fetch(`/api/suburbs/leaderboard?${params.toString()}`)
      .then((res) => {
        if (!res.ok) throw new Error("Gagal mengambil data dari API");
        return res.json();
      })
      .then((json: { data: ApiLeaderboardItem[] }) => {
        if (!isMounted || !json.data || json.data.length === 0) return;

        const mapped: SuburbLeaderboardItem[] = json.data.map((item) => ({
          id: item.salCode2021,
          rank: item.rank,
          suburb: item.suburb,
          state: item.state as SuburbLeaderboardItem["state"],
          medianPrice: item.medianPrice ?? 0,
          yoyChange: item.yoyChange ?? 0,
          volume: item.salesVolume ?? 0,
          seifaDecile: item.seifaDecile ?? 8,
          colorHex: item.colorHex || "#EA580C",
          coordinates: {
            x: item.coordinates.lon ?? 750,
            y: item.coordinates.lat ?? 550,
          },
        }));

        setApiSuburbs(mapped);
      })
      .catch(() => {
        // Jika API belum tersedia atau DB offline, otomatis gunakan dataset fallback
        setApiSuburbs(null);
      });

    return () => {
      isMounted = false;
    };
  }, [propertyType, selectedState]);

  // Filter suburbs by Search Query
  const filteredSuburbs = useMemo(() => {
    const baseData =
      apiSuburbs && apiSuburbs.length > 0
        ? apiSuburbs
        : propertyType === "houses"
          ? MOCK_HOUSES_LEADERBOARD
          : MOCK_UNITS_LEADERBOARD;

    return baseData.filter((item) => {
      const matchState =
        selectedState === "All Australia" || item.state === selectedState;
      const matchSearch =
        !searchQuery.trim() ||
        item.suburb.toLowerCase().includes(searchQuery.trim().toLowerCase());

      return matchState && matchSearch;
    });
  }, [apiSuburbs, propertyType, selectedState, searchQuery]);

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
