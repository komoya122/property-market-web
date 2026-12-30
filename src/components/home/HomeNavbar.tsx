"use client";

import React from "react";
import Link from "next/link";
import { AustraliaState, PropertyType } from "@/types/market";
import homeStyles from "./homeStyles";
import layoutStyles from "./dashboardLayout.module.css";
import { PropertyTypeToggle } from "@/components/filters/PropertyTypeToggle";
import { StateFilterDropdown } from "@/components/filters/StateFilterDropdown";
import { SuburbSearchBox } from "./SuburbSearchBox";
import { YearFilterDropdown } from "@/components/filters/YearFilterDropdown";

interface HomeNavbarProps {
  propertyType: PropertyType;
  onPropertyTypeChange: (type: PropertyType) => void;
  selectedState: AustraliaState;
  onStateChange: (state: AustraliaState) => void;
  selectedYear?: string;
  onYearChange?: (year: string) => void;
  availableYears?: string[];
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
  onResetView?: () => void;
  showStateFilter?: boolean;
  showYearFilter?: boolean;
}

export const HomeNavbar: React.FC<HomeNavbarProps> = ({
  propertyType,
  onPropertyTypeChange,
  selectedState,
  onStateChange,
  selectedYear = "2026",
  onYearChange,
  availableYears,
  searchQuery,
  onSearchChange,
  onSelectSuggestion,
  showStateFilter = true,
  showYearFilter = true,
}) => (
  <header
    className={layoutStyles.navbar}
    style={homeStyles.navbar}
    data-node-id="116:711"
    data-name="Global Control Bar"
    data-property-type={propertyType}
  >
    <Link
      style={homeStyles.brand}
      href="/"
      aria-label="Australia Property home"
      data-node-id="115:47"
      data-name="Brand Lockup"
    >
      <div
        style={{ display: "flex", flexDirection: "column", gap: 1 }}
        data-node-id="115:53"
        data-name="Brand Text"
      >
        <span style={homeStyles.brandTitle} data-node-id="115:54">
          Australia Property
        </span>
        <span style={homeStyles.brandSubtitle} data-node-id="115:55">
          Market Intelligence Platform
        </span>
      </div>
    </Link>

    <div
      className={layoutStyles.navControls}
      style={homeStyles.navControls}
      data-node-id="116:721"
      data-name="Controls"
    >
      <PropertyTypeToggle value={propertyType} onChange={onPropertyTypeChange} />
      {showStateFilter && (
        <StateFilterDropdown value={selectedState} onChange={onStateChange} propertyType={propertyType} />
      )}
      {showYearFilter && (
        <YearFilterDropdown
          value={selectedYear}
          onChange={onYearChange ?? (() => {})}
          years={availableYears}
          propertyType={propertyType}
        />
      )}
      <SuburbSearchBox value={searchQuery} onChange={onSearchChange} onSelectSuggestion={onSelectSuggestion} />
    </div>
  </header>
);
