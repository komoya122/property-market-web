"use client";

import React from "react";
import styles from "./predictionLayout.module.css";

interface PredictionEmptyStateProps {
  accentColor: string;
  accentSoftBg: string;
  title?: string;
  description?: string;
}

export const PredictionEmptyState: React.FC<PredictionEmptyStateProps> = ({
  accentColor,
  accentSoftBg,
  title = "No prediction yet",
  description = "Fill in the property details and press Predict price.",
}) => (
  <div
    data-node-id="1167:21990"
    style={{
      flex: 1,
      width: "100%",
      minHeight: 360,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 12,
      padding: "40px 24px",
      boxSizing: "border-box",
      textAlign: "center",
    }}
  >
    <div
      data-node-id="1167:21992"
      style={{
        width: 52,
        height: 52,
        borderRadius: 26,
        background: accentSoftBg,
        color: accentColor,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
        <path
          d="M9 1.75L10.85 7.15L16.25 9L10.85 10.85L9 16.25L7.15 10.85L1.75 9L7.15 7.15L9 1.75Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>

    <div
      data-node-id="1167:21996"
      style={{
        fontSize: "var(--font-size-18)",
        fontWeight: "var(--font-weight-bold)",
        color: "var(--color-text)",
        lineHeight: 1.3,
      }}
    >
      {title}
    </div>

    <div
      data-node-id="1167:21998"
      style={{
        maxWidth: 340,
        fontSize: 13,
        fontWeight: "var(--font-weight-regular)",
        color: "var(--color-neutral-600)",
        lineHeight: "18.85px",
      }}
    >
      {description}
    </div>
  </div>
);

interface PredictionLoadingSkeletonProps {
  variant?: "property-price" | "price-forecast";
}

export const PredictionLoadingSkeleton: React.FC<PredictionLoadingSkeletonProps> = ({
  variant = "property-price",
}) => {
  if (variant === "price-forecast") {
    return (
      <div
        data-node-id="1167:22228"
        aria-busy="true"
        aria-label="Loading forecast results"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 18,
          width: "100%",
          paddingTop: 4,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <div className={styles.skeletonPulse} style={{ width: 210, height: 24, borderRadius: 8 }} />
          <div className={styles.skeletonPulse} style={{ width: 130, height: 26, borderRadius: 999 }} />
        </div>

        <div className={styles.skeletonPulse} style={{ width: "100%", height: 92, borderRadius: 10 }} />
        <div className={styles.skeletonPulse} style={{ width: "100%", height: 296, borderRadius: 10 }} />

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div className={styles.skeletonPulse} style={{ width: "100%", height: 34, borderRadius: 8 }} />
          <div className={styles.skeletonPulse} style={{ width: "100%", height: 38, borderRadius: 8 }} />
          <div className={styles.skeletonPulse} style={{ width: "100%", height: 38, borderRadius: 8 }} />
          <div className={styles.skeletonPulse} style={{ width: "100%", height: 38, borderRadius: 8 }} />
        </div>
      </div>
    );
  }

  return (
    <div
      data-node-id="1167:22228"
      aria-busy="true"
      aria-label="Loading prediction results"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 18,
        width: "100%",
        paddingTop: 4,
      }}
    >
      {/* Header skeleton */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <div className={styles.skeletonPulse} style={{ width: 180, height: 22, borderRadius: 8 }} />
        <div className={styles.skeletonPulse} style={{ width: 130, height: 24, borderRadius: 999 }} />
      </div>

      {/* Big price skeleton */}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div className={styles.skeletonPulse} style={{ width: 260, maxWidth: "100%", height: 52, borderRadius: 8 }} />
        <div className={styles.skeletonPulse} style={{ width: 290, maxWidth: "100%", height: 16, borderRadius: 8 }} />
      </div>

      {/* Range bar skeleton */}
      <div className={styles.skeletonPulse} style={{ width: "100%", height: 82, borderRadius: 10 }} />

      {/* 3 comparison tiles skeleton */}
      <div className={styles.tilesGrid}>
        <div className={styles.skeletonPulse} style={{ height: 84, borderRadius: 12 }} />
        <div className={styles.skeletonPulse} style={{ height: 84, borderRadius: 12 }} />
        <div className={styles.skeletonPulse} style={{ height: 84, borderRadius: 12 }} />
      </div>

      {/* What influences this price skeleton */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div className={styles.skeletonPulse} style={{ width: 170, height: 16, borderRadius: 8 }} />
        <div className={styles.skeletonPulse} style={{ width: "100%", height: 14, borderRadius: 8 }} />
        <div className={styles.skeletonPulse} style={{ width: "82%", height: 14, borderRadius: 8 }} />
        <div className={styles.skeletonPulse} style={{ width: "68%", height: 14, borderRadius: 8 }} />
        <div className={styles.skeletonPulse} style={{ width: "57%", height: 14, borderRadius: 8 }} />
        <div className={styles.skeletonPulse} style={{ width: "43%", height: 14, borderRadius: 8 }} />
      </div>

      {/* Similar recent sales skeleton */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10, paddingTop: 4 }}>
        <div className={styles.skeletonPulse} style={{ width: 150, height: 16, borderRadius: 8 }} />
        <div className={styles.skeletonPulse} style={{ width: "100%", height: 44, borderRadius: 8 }} />
        <div className={styles.skeletonPulse} style={{ width: "100%", height: 44, borderRadius: 8 }} />
        <div className={styles.skeletonPulse} style={{ width: "100%", height: 44, borderRadius: 8 }} />
      </div>
    </div>
  );
};
