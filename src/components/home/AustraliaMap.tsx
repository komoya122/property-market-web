"use client";

import React, { useState } from "react";
import { AustraliaState, PropertyType, SuburbLeaderboardItem } from "@/types/market";
import styles from "./Home.module.css";

interface AustraliaMapProps {
  propertyType: PropertyType;
  selectedState: AustraliaState;
  onStateSelect: (state: AustraliaState) => void;
  suburbs: SuburbLeaderboardItem[];
  selectedSuburb: SuburbLeaderboardItem | null;
  onSuburbSelect: (suburb: SuburbLeaderboardItem) => void;
}

interface StatePathConfig {
  id: "WA" | "NT" | "SA" | "QLD" | "NSW" | "VIC" | "TAS";
  name: string;
  path: string;
  labelCoord: { x: number; y: number };
}

// Koordinat vektor path yang proporsional untuk 8 region Australia (viewBox 0 0 880 740)
const AUSTRALIA_STATE_PATHS: StatePathConfig[] = [
  {
    id: "WA",
    name: "Western Australia",
    path: "M 320,180 L 320,530 C 300,515 265,505 235,500 C 185,490 145,510 115,530 C 100,500 80,450 70,390 C 55,340 60,300 80,260 C 110,220 145,190 185,160 C 220,140 250,130 280,125 C 300,135 315,160 320,180 Z",
    labelCoord: { x: 190, y: 340 },
  },
  {
    id: "NT",
    name: "Northern Territory",
    path: "M 320,180 C 330,160 350,130 380,105 C 410,90 445,90 475,115 C 490,130 500,165 500,210 L 500,340 L 320,340 Z",
    labelCoord: { x: 410, y: 220 },
  },
  {
    id: "SA",
    name: "South Australia",
    path: "M 320,340 L 530,340 L 530,590 C 515,575 505,550 490,540 C 475,555 460,575 440,550 C 420,535 390,525 350,525 L 320,530 Z",
    labelCoord: { x: 425, y: 440 },
  },
  {
    id: "QLD",
    name: "Queensland",
    path: "M 500,210 C 510,180 540,150 565,115 C 585,80 595,65 605,75 C 610,95 615,130 635,175 C 665,220 705,275 745,335 C 770,375 785,410 790,430 L 530,430 L 530,340 L 500,340 Z",
    labelCoord: { x: 630, y: 280 },
  },
  {
    id: "NSW",
    name: "New South Wales",
    path: "M 530,430 L 790,430 C 785,465 770,505 755,545 C 740,575 725,595 715,605 L 610,565 C 575,545 545,535 530,530 Z",
    labelCoord: { x: 650, y: 490 },
  },
  {
    id: "VIC",
    name: "Victoria",
    path: "M 530,530 C 545,535 575,545 610,565 L 715,605 C 700,625 675,640 645,635 C 625,630 600,615 570,610 C 545,600 535,595 530,590 Z",
    labelCoord: { x: 620, y: 600 },
  },
  {
    id: "TAS",
    name: "Tasmania",
    path: "M 645,665 C 665,650 690,655 700,675 C 705,700 695,730 675,735 C 655,735 640,715 635,690 C 635,675 640,668 645,665 Z",
    labelCoord: { x: 670, y: 695 },
  },
];

export const AustraliaMap: React.FC<AustraliaMapProps> = ({
  propertyType,
  selectedState,
  onStateSelect,
  suburbs,
  selectedSuburb,
  onSuburbSelect,
}) => {
  const [zoomLevel, setZoomLevel] = useState(1);
  const [hoveredState, setHoveredState] = useState<string | null>(null);

  const handleZoomIn = () => {
    setZoomLevel((prev) => Math.min(prev + 0.25, 2.0));
  };

  const handleZoomOut = () => {
    setZoomLevel((prev) => Math.max(prev - 0.25, 0.8));
  };

  return (
    <div className={`${styles.card} ${styles.mapCard}`}>
      {/* Top Header & Floating Zoom Controls */}
      <div className={styles.mapHeaderWrapper}>
        <div className={styles.cardHeader}>
          <h2 className={styles.cardTitle}>
            Australia · Median {propertyType === "houses" ? "house" : "unit"} price
          </h2>
          <p className={styles.cardSubtitle}>
            Suburb median sale price by location
          </p>
        </div>

        {/* Floating Zoom Controls */}
        <div className={styles.zoomControls}>
          <button
            type="button"
            className={styles.zoomBtn}
            onClick={handleZoomIn}
            title="Perbesar peta"
            aria-label="Perbesar peta"
          >
            +
          </button>
          <button
            type="button"
            className={styles.zoomBtn}
            onClick={handleZoomOut}
            title="Perkecil peta"
            aria-label="Perkecil peta"
          >
            −
          </button>
        </div>
      </div>

      {/* SVG Canvas Map Area */}
      <div className={styles.mapCanvasWrapper}>
        <svg
          viewBox="0 0 880 750"
          className={styles.australiaSvg}
          style={{ transform: `scale(${zoomLevel})` }}
          aria-label="Peta Choropleth Interaktif Australia"
        >
          {/* State Polygons */}
          <g id="australia-states">
            {AUSTRALIA_STATE_PATHS.map((state) => {
              const isSelected = selectedState === state.id;
              return (
                <path
                  key={state.id}
                  id={`state-${state.id}`}
                  d={state.path}
                  className={`${styles.statePath} ${
                    isSelected ? styles.statePathActive : ""
                  }`}
                  onMouseEnter={() => setHoveredState(state.name)}
                  onMouseLeave={() => setHoveredState(null)}
                  onClick={() =>
                    onStateSelect(isSelected ? "All Australia" : state.id)
                  }
                >
                  <title>{state.name}</title>
                </path>
              );
            })}
          </g>

          {/* Suburb Points / Centroids */}
          <g id="suburb-markers">
            {suburbs.map((suburb) => {
              const isSelected = selectedSuburb?.id === suburb.id;
              return (
                <g
                  key={suburb.id}
                  className={styles.suburbPin}
                  onClick={() => onSuburbSelect(suburb)}
                >
                  {/* Outer Pulsing Ring if Selected */}
                  {isSelected && (
                    <circle
                      cx={suburb.coordinates.x}
                      cy={suburb.coordinates.y}
                      r="12"
                      fill="#F46523"
                      opacity="0.3"
                      className={styles.pinPulse}
                    />
                  )}
                  {/* Pin Dot */}
                  <circle
                    cx={suburb.coordinates.x}
                    cy={suburb.coordinates.y}
                    r={isSelected ? "6" : "3.5"}
                    fill={isSelected ? "#F46523" : "#FFFFFF"}
                    stroke={isSelected ? "#FFFFFF" : "#F46523"}
                    strokeWidth="1.5"
                  />
                </g>
              );
            })}
          </g>
        </svg>

        {/* Tooltip for Active / Hovered State or Suburb */}
        {selectedSuburb && (
          <div
            className={styles.mapTooltip}
            style={{
              left: `${(selectedSuburb.coordinates.x / 880) * 100}%`,
              top: `${(selectedSuburb.coordinates.y / 750) * 100}%`,
            }}
          >
            <strong>{selectedSuburb.suburb}</strong> ({selectedSuburb.state}) • $
            {(selectedSuburb.medianPrice / 1_000_000).toFixed(2)}M
          </div>
        )}

        {hoveredState && !selectedSuburb && (
          <div
            className={styles.mapTooltip}
            style={{ left: "50%", bottom: "60px" }}
          >
            Wilayah: <strong>{hoveredState}</strong> (Klik untuk filter)
          </div>
        )}
      </div>

      {/* Map Bottom Bar: Legend & Sample License Badge */}
      <div className={styles.mapBottomBar}>
        <div className={styles.legendRow}>
          <span>$442k</span>
          <div className={styles.gradientBar} aria-hidden="true" />
          <span>$3.40m</span>
          <span style={{ marginLeft: "14px" }}>
            <span className={styles.noDataDot} />
            No published data
          </span>
        </div>

        <div className={styles.licenseBadge}>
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
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
          Sample data / Commercial License Required
        </div>
      </div>
    </div>
  );
};

