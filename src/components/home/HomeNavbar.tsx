"use client";

import React from "react";
import Link from "next/link";
import { AustraliaState, PropertyType } from "@/types/market";
import homeStyles from "./homeStyles";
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
}) => (
  <header
    style={homeStyles.navbar}
    data-node-id="116:711"
    data-name="Global Control Bar"
    data-property-type={propertyType}
  >
    <Link
      style={homeStyles.brand}
      href="/"
      aria-label="Aussie Property home"
      data-node-id="115:47"
      data-name="Brand Lockup"
    >
      <div
        style={{
          ...homeStyles.brandIcon,
          background:
            propertyType === "units"
              ? "var(--color-secondary-900)"
              : "var(--color-primary-900)",
        }}
        aria-hidden="true"
        data-node-id="115:48"
        data-name="Brand Mark"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 30 30"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          style={{ display: "block" }}
        >
          <path
            d="M17.8125 26.25V16.25C17.8125 16.1671 17.7796 16.0877 17.7209 16.0291C17.6623 15.9704 17.5829 15.9375 17.5 15.9375H12.5C12.4171 15.9375 12.3377 15.9704 12.2791 16.0291C12.2204 16.0877 12.1875 16.1671 12.1875 16.25V26.25C12.1875 26.7678 11.7678 27.1875 11.25 27.1875C10.7322 27.1875 10.3125 26.7678 10.3125 26.25V16.25C10.3125 15.6698 10.5431 15.1136 10.9534 14.7034C11.3636 14.2931 11.9198 14.0625 12.5 14.0625H17.5C18.0802 14.0625 18.6364 14.2931 19.0466 14.7034C19.4569 15.1136 19.6875 15.6698 19.6875 16.25V26.25C19.6875 26.7678 19.2678 27.1875 18.75 27.1875C18.2322 27.1875 17.8125 26.7678 17.8125 26.25Z"
            fill="#FFFFFF"
          />
          <path
            d="M25.3125 12.4994C25.3125 12.2723 25.2629 12.0475 25.1672 11.8415C25.0716 11.6354 24.9318 11.4522 24.7583 11.3056L24.7534 11.3019L16.0034 3.80314C15.7223 3.56781 15.3668 3.43815 15 3.43815C14.6329 3.43815 14.2766 3.56621 13.9954 3.80192L5.24658 11.3019L5.2417 11.3056C5.06818 11.4522 4.92843 11.6354 4.83276 11.8415C4.73714 12.0475 4.6875 12.2723 4.6875 12.4994V23.7494C4.6875 24.1638 4.85224 24.5624 5.14526 24.8554C5.43826 25.1482 5.83575 25.3119 6.25 25.3119H23.75C24.1642 25.3119 24.5617 25.1482 24.8547 24.8554C25.1478 24.5624 25.3125 24.1638 25.3125 23.7494V12.4994ZM27.1875 23.7494C27.1875 24.6611 26.8251 25.5364 26.1804 26.1811C25.5358 26.8255 24.6615 27.1869 23.75 27.1869H6.25C5.33847 27.1869 4.4642 26.8255 3.81958 26.1811C3.17492 25.5364 2.8125 24.6611 2.8125 23.7494V12.4994C2.8125 11.9997 2.922 11.5062 3.13232 11.0529C3.34278 10.5993 3.64888 10.1965 4.03076 9.8737L12.7759 2.3798L12.7808 2.37492C13.4012 1.85054 14.1876 1.56315 15 1.56315C15.7107 1.56315 16.4016 1.7831 16.9788 2.18937L17.2192 2.37492L17.2241 2.3798L25.968 9.8737C26.3499 10.1965 26.6572 10.5993 26.8677 11.0529C27.078 11.5062 27.1875 11.9997 27.1875 12.4994V23.7494Z"
            fill="#FFFFFF"
          />
        </svg>
      </div>
      <div
        style={{ display: "flex", flexDirection: "column", gap: 1 }}
        data-node-id="115:53"
        data-name="Brand Text"
      >
        <span style={homeStyles.brandTitle} data-node-id="115:54">
          Aussie Property
        </span>
        <span style={homeStyles.brandSubtitle} data-node-id="115:55">
          Market Intelligence Platform
        </span>
      </div>
    </Link>

    <div style={homeStyles.navControls} data-node-id="116:721" data-name="Controls">
      <PropertyTypeToggle value={propertyType} onChange={onPropertyTypeChange} />
      <StateFilterDropdown value={selectedState} onChange={onStateChange} propertyType={propertyType} />
      <YearFilterDropdown
        value={selectedYear}
        onChange={onYearChange ?? (() => {})}
        years={availableYears}
        propertyType={propertyType}
      />
      <SuburbSearchBox value={searchQuery} onChange={onSearchChange} onSelectSuggestion={onSelectSuggestion} />
    </div>
  </header>
);
