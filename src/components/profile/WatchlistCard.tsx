"use client";

import React from "react";
import Link from "next/link";
import type { PropertyType } from "@/types/market";
import styles from "./profileLayout.module.css";
import { BookmarkIcon } from "./ProfileIcons";
import type { ProfileWatchlistItem } from "./types";

interface WatchlistCardProps {
  items: ProfileWatchlistItem[];
  propertyType: PropertyType;
}

function formatCompactPrice(value: number | null): string {
  if (value === null || !Number.isFinite(value) || value <= 0) return "—";
  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(2)}m`;
  }
  return `$${Math.round(value / 1_000)}k`;
}

function formatYoY(value: number | null): { text: string; positive: boolean } | null {
  if (value === null || !Number.isFinite(value)) return null;
  const pct = (value * 100).toFixed(1);
  return {
    text: value >= 0 ? `+${pct}%` : `${pct}%`,
    positive: value >= 0,
  };
}

export const WatchlistCard: React.FC<WatchlistCardProps> = ({
  items,
  propertyType,
}) => {
  const countLabel = items.length === 1 ? "1 suburb" : `${items.length} suburbs`;

  return (
    <section
      className={styles.card}
      aria-labelledby="watchlist-heading"
      data-node-id="1309:18789"
    >
      <div className={styles.cardHeaderRow}>
        <div className={styles.cardHeaderLeft}>
          <div className={styles.iconCircle}>
            <BookmarkIcon />
          </div>
          <h2 id="watchlist-heading" className={styles.cardTitle}>
            My watchlist
          </h2>
        </div>
        <span className={styles.countPill}>{countLabel}</span>
      </div>

      {items.length === 0 ? (
        <div className={styles.emptyWatchlist} data-node-id="1319:26339">
          <div className={styles.emptyIconCircle} aria-hidden="true">
            <BookmarkIcon />
          </div>
          <p className={styles.emptyTitle}>No suburbs yet</p>
          <p className={styles.emptyDesc}>
            Save suburbs to track their sold prices here.
          </p>
          <Link href="/market" className={styles.outlinePrimaryBtn}>
            Explore the market
          </Link>
        </div>
      ) : (
        <div className={styles.watchlistList}>
          {items.map((item) => {
            const median =
              propertyType === "units"
                ? (item.unitsMedianPrice ?? item.housesMedianPrice)
                : (item.housesMedianPrice ?? item.unitsMedianPrice);
            const yoy = formatYoY(item.yoyChange);

            return (
              <Link
                key={item.id}
                href={`/suburbs/${item.salCode2021}`}
                className={styles.watchlistRow}
              >
                <div className={styles.watchlistLeft}>
                  <span className={styles.watchlistSuburb}>{item.suburbName}</span>
                  <span className={styles.stateTag}>{item.stateCode}</span>
                </div>
                <div className={styles.watchlistRight}>
                  <span className={styles.priceValue}>{formatCompactPrice(median)}</span>
                  {yoy && (
                    <span className={yoy.positive ? styles.yoyPositive : styles.yoyNegative}>
                      {yoy.text}
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
};
