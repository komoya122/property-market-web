import React from "react";
import type { AustraliaState, PropertyType } from "@/types/market";
import homeStyles from "../home/homeStyles";
import { MapFloatingControls } from "./MapFloatingControls";

interface MapHeaderProps {
  selectedState: AustraliaState;
  propertyType: PropertyType;
  activeCapital: string;
  suburbCount: number;
  selectedYear?: string;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

export function MapHeader({
  selectedState,
  propertyType,
  activeCapital,
  suburbCount,
  selectedYear,
  onZoomIn,
  onZoomOut,
}: MapHeaderProps) {
  return (
    <header
      style={{
        ...homeStyles.mapHeader,
        position: "relative",
        height: 72,
        flex: "0 0 72px",
        alignItems: "center",
        margin: "20px 20px 0",
        padding: 0,
        borderBottom: 0,
      }}
    >
      <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
        <div>
          <h2
            style={{
              ...homeStyles.cardTitle,
              fontFamily: '"Plus Jakarta Sans", var(--font-display)',
              fontSize: 18,
              fontWeight: 700,
              lineHeight: "23px",
              color: "var(--color-text)",
            }}
          >
            {selectedState === "All Australia"
              ? `Australia · Median ${propertyType === "houses" ? "house" : "unit"} price`
              : `Greater ${activeCapital} · Suburb Choropleth`}
          </h2>
          <p
            style={{
              ...homeStyles.cardSubtitle,
              margin: "4px 0 0",
              color: "var(--color-text-muted)",
              fontFamily: '"Plus Jakarta Sans", var(--font-body)',
              fontSize: 12,
              lineHeight: "16px",
            }}
          >
            {selectedState === "All Australia"
              ? "Suburb median sale price by location"
              : `${suburbCount.toLocaleString("en-AU")} gazetted suburbs · Color mapped by Median Sale Price`}
          </p>
        </div>
        {selectedYear && (
          <div
            style={{
              background:
                propertyType === "units"
                  ? "var(--color-secondary-50)"
                  : "var(--color-primary-50)",
              padding: "0 12px",
              borderRadius: 10,
              height: 20,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <span
              style={{
                fontFamily: '"Plus Jakarta Sans", var(--font-body)',
                fontWeight: 600,
                fontSize: 14,
                lineHeight: "20px",
                color:
                  propertyType === "units"
                    ? "var(--color-secondary-900)"
                    : "var(--color-primary-900)",
              }}
            >
              {selectedYear}
            </span>
          </div>
        )}
      </div>
      <MapFloatingControls
        onZoomIn={onZoomIn}
        onZoomOut={onZoomOut}
      />
    </header>
  );
}
