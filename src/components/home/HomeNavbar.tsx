"use client";

import React from "react";
import { AustraliaState, PropertyType } from "@/types/market";
import styles from "./Home.module.css";

interface HomeNavbarProps {
  propertyType: PropertyType;
  onPropertyTypeChange: (type: PropertyType) => void;
  selectedState: AustraliaState;
  onStateChange: (state: AustraliaState) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onResetView: () => void;
}

const AUSTRALIA_STATES: AustraliaState[] = [
  "All Australia",
  "NSW",
  "VIC",
  "QLD",
  "WA",
  "SA",
  "TAS",
  "ACT",
  "NT",
];

export const HomeNavbar: React.FC<HomeNavbarProps> = ({
  propertyType,
  onPropertyTypeChange,
  selectedState,
  onStateChange,
  searchQuery,
  onSearchChange,
  onResetView,
}) => {
  return (
    <header className={styles.navbar}>
      {/* Brand & Logo */}
      <div className={styles.brand}>
        <div className={styles.brandIcon} aria-hidden="true">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 9.5L12 3l9 6.5V20a1.5 1.5 0 0 1-1.5 1.5H4.5A1.5 1.5 0 0 1 3 20V9.5z" />
            <polyline points="9 21 9 12 15 12 15 21" />
          </svg>
        </div>
        <div className={styles.brandInfo}>
          <span className={styles.brandTitle}>Aussie Property</span>
          <span className={styles.brandSubtitle}>
            Market Intelligence Platform
          </span>
        </div>
      </div>

      {/* Controls & Filters */}
      <div className={styles.navControls}>
        {/* Houses / Units Segmented Toggle */}
        <div className={styles.segmentedToggle} role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={propertyType === "houses"}
            className={`${styles.toggleBtn} ${
              propertyType === "houses" ? styles.toggleBtnActive : ""
            }`}
            onClick={() => onPropertyTypeChange("houses")}
          >
            Houses
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={propertyType === "units"}
            className={`${styles.toggleBtn} ${
              propertyType === "units" ? styles.toggleBtnActive : ""
            }`}
            onClick={() => onPropertyTypeChange("units")}
          >
            Units
          </button>
        </div>

        {/* State Dropdown Filter */}
        <div className={styles.selectWrapper}>
          <span className={styles.selectIcon} aria-hidden="true">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
          </span>
          <select
            className={styles.stateSelect}
            value={selectedState}
            onChange={(e) => onStateChange(e.target.value as AustraliaState)}
            aria-label="Filter berdasarkan State Australia"
          >
            {AUSTRALIA_STATES.map((state) => (
              <option key={state} value={state}>
                {state}
              </option>
            ))}
          </select>
          <span className={styles.selectChevron} aria-hidden="true">
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </span>
        </div>

        {/* Search Suburb Input */}
        <div className={styles.searchWrapper}>
          <span className={styles.searchIcon} aria-hidden="true">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </span>
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Search suburb"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        {/* Reset View Button */}
        <button
          type="button"
          className={styles.resetBtn}
          onClick={onResetView}
          title="Reset tampilan peta dan filter"
        >
          <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
          </svg>
          Reset view
        </button>
      </div>
    </header>
  );
};

