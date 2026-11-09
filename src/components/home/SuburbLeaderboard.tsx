"use client";

import React, { useState } from "react";
import { AustraliaState, PropertyType, SuburbLeaderboardItem } from "@/types/market";
import styles from "./Home.module.css";

interface SuburbLeaderboardProps {
  propertyType: PropertyType;
  selectedState: AustraliaState;
  suburbs: SuburbLeaderboardItem[];
  selectedSuburb: SuburbLeaderboardItem | null;
  onSuburbSelect: (suburb: SuburbLeaderboardItem) => void;
}

type SortField = "rank" | "suburb" | "state" | "medianPrice" | "yoyChange" | "volume" | "seifaDecile";
type SortDirection = "asc" | "desc";

export const SuburbLeaderboard: React.FC<SuburbLeaderboardProps> = ({
  propertyType,
  selectedState,
  suburbs,
  selectedSuburb,
  onSuburbSelect,
}) => {
  const [sortField, setSortField] = useState<SortField>("rank");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const sortedSuburbs = [...suburbs].sort((a, b) => {
    const aVal = a[sortField];
    const bVal = b[sortField];

    if (typeof aVal === "string") {
      return sortDirection === "asc"
        ? (aVal as string).localeCompare(bVal as string)
        : (bVal as string).localeCompare(aVal as string);
    }

    return sortDirection === "asc"
      ? (aVal as number) - (bVal as number)
      : (bVal as number) - (aVal as number);
  });

  const totalPages = Math.ceil(sortedSuburbs.length / itemsPerPage) || 1;
  const paginatedSuburbs = sortedSuburbs.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  return (
    <div className={`${styles.card} ${styles.leaderboardCard}`}>
      {/* Header */}
      <div className={styles.cardHeader}>
        <h2 className={styles.cardTitle}>
          Suburb leaderboard · {selectedState}
        </h2>
        <p className={styles.cardSubtitle}>
          {propertyType === "houses" ? "Houses" : "Units"}, sorted by Median Price. Click a row to fly to the suburb on the map.
        </p>
      </div>

      {/* Table Data */}
      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.th} onClick={() => handleSort("rank")}>
                Rank <span className={styles.sortArrow}>↑↓</span>
              </th>
              <th className={styles.th} onClick={() => handleSort("suburb")}>
                Suburb <span className={styles.sortArrow}>↑↓</span>
              </th>
              <th className={styles.th} onClick={() => handleSort("state")}>
                State <span className={styles.sortArrow}>↑↓</span>
              </th>
              <th className={styles.th} onClick={() => handleSort("medianPrice")}>
                Median <span className={styles.sortArrow}>↑↓</span>
              </th>
              <th className={styles.th} onClick={() => handleSort("yoyChange")}>
                YoY <span className={styles.sortArrow}>↑↓</span>
              </th>
              <th className={styles.th} onClick={() => handleSort("volume")}>
                Volume <span className={styles.sortArrow}>↑↓</span>
              </th>
              <th
                className={`${styles.th} ${styles.tdSeifa}`}
                onClick={() => handleSort("seifaDecile")}
              >
                SEIFA <span className={styles.sortArrow}>↑↓</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {paginatedSuburbs.map((item) => {
              const isSelected = selectedSuburb?.id === item.id;
              const formattedPrice = new Intl.NumberFormat("en-AU", {
                style: "currency",
                currency: "AUD",
                maximumFractionDigits: 0,
              }).format(item.medianPrice);

              const formattedYoy = `${item.yoyChange > 0 ? "+" : ""}${item.yoyChange}%`;

              return (
                <tr
                  key={item.id}
                  className={`${styles.tr} ${isSelected ? styles.trSelected : ""}`}
                  onClick={() => onSuburbSelect(item)}
                >
                  <td className={`${styles.td} ${styles.tdRank}`}>{item.rank}</td>
                  <td className={`${styles.td} ${styles.tdSuburb}`}>
                    <span
                      className={styles.colorChip}
                      style={{ backgroundColor: item.colorHex }}
                      aria-hidden="true"
                    />
                    {item.suburb}
                  </td>
                  <td className={`${styles.td} ${styles.tdState}`}>{item.state}</td>
                  <td className={`${styles.td} ${styles.tdPrice}`}>
                    {formattedPrice}
                  </td>
                  <td
                    className={`${styles.td} ${
                      item.yoyChange < 0 ? styles.yoyNegative : styles.yoyPositive
                    }`}
                  >
                    {formattedYoy}
                  </td>
                  <td className={`${styles.td} ${styles.tdVolume}`}>
                    {item.volume}
                  </td>
                  <td className={`${styles.td} ${styles.tdSeifa}`}>
                    {item.seifaDecile}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Footer / Pagination */}
      <div className={styles.tableFooter}>
        <span>
          Showing 1–{paginatedSuburbs.length} of {suburbs.length > 20 ? "1,207" : suburbs.length}
        </span>
        <div className={styles.paginationControls}>
          <button
            type="button"
            className={styles.pageBtn}
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
          >
            Prev
          </button>
          <span className={styles.pageCurrent}>
            {currentPage}/{totalPages}
          </span>
          <button
            type="button"
            className={styles.pageBtn}
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
};

