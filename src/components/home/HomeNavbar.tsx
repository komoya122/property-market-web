"use client";

import React from "react";
import Link from "next/link";
import { AustraliaState, PropertyType } from "@/types/market";
import homeStyles from "./homeStyles";
import { PropertyTypeToggle } from "./PropertyTypeToggle";
import { ResetViewButton } from "./ResetViewButton";
import { StateFilterDropdown } from "./StateFilterDropdown";
import { SuburbSearchBox } from "./SuburbSearchBox";

interface HomeNavbarProps {
  propertyType: PropertyType;
  onPropertyTypeChange: (type: PropertyType) => void;
  selectedState: AustraliaState;
  onStateChange: (state: AustraliaState) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onSelectSuggestion?: (suggestion: {
    salCode2021: string;
    suburbName: string;
    stateCode: string;
    stateName: string;
    postcode: string | null;
    centroidLat: number | null;
    centroidLon: number | null;
  }) => void;
  onResetView: () => void;
}

const brandIconStyle: React.CSSProperties = {
  display: "grid",
  width: 24,
  height: 24,
  flex: "0 0 24px",
  placeItems: "center",
  overflow: "hidden",
  borderRadius: 6,
  background: "var(--color-primary-900)",
};

export const HomeNavbar: React.FC<HomeNavbarProps> = ({
  propertyType,
  onPropertyTypeChange,
  selectedState,
  onStateChange,
  searchQuery,
  onSearchChange,
  onSelectSuggestion,
  onResetView,
}) => (
  <header style={homeStyles.navbar}>
    <Link style={homeStyles.brand} href="/" aria-label="Aussie Property home">
      <span style={brandIconStyle} aria-hidden="true">
        <img
          src="/icons/icon-house.svg"
          width="30"
          height="30"
          alt=""
          style={{ display: "block", filter: "brightness(0) invert(1)", transform: "scale(.52)" }}
        />
      </span>
      <span style={{ display: "flex", flexDirection: "column", gap: 1 }}>
        <span style={homeStyles.brandTitle}>Aussie Property</span>
        <span style={homeStyles.brandSubtitle}>Market Intelligence Platform</span>
      </span>
    </Link>

    <div style={homeStyles.navControls}>
      <PropertyTypeToggle value={propertyType} onChange={onPropertyTypeChange} />
      <StateFilterDropdown value={selectedState} onChange={onStateChange} />
      <SuburbSearchBox value={searchQuery} onChange={onSearchChange} onSelectSuggestion={onSelectSuggestion} />
      <ResetViewButton onClick={onResetView} />
    </div>
  </header>
);
