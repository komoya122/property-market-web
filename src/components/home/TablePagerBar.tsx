import React from "react";
import homeStyles from "./homeStyles";

interface TablePagerBarProps {
  start: number;
  end: number;
  total: number;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function TablePagerBar({
  start,
  end,
  total,
  page,
  totalPages,
  onPageChange,
}: TablePagerBarProps) {
  const pageButton: React.CSSProperties = {
    padding: 4,
    border: 0,
    background: "transparent",
    color: "var(--color-secondary-900)",
    cursor: "pointer",
    font: "inherit",
    fontSize: "var(--font-size-10)",
  };

  return (
    <footer style={homeStyles.tableFooter}>
      <span>
        Showing {start}–{end} of {total.toLocaleString("en-AU")}
      </span>
      <div style={{ display: "inline-flex", alignItems: "center", gap: "var(--space-8)" }}>
        <button
          type="button"
          style={{ ...pageButton, ...(page === 1 ? { color: "var(--color-neutral-400)", cursor: "not-allowed" } : {}) }}
          disabled={page === 1}
          onClick={() => onPageChange(Math.max(page - 1, 1))}
        >
          Prev
        </button>
        <span style={{ color: "var(--color-text)", fontVariantNumeric: "tabular-nums" }}>
          {page}/{totalPages}
        </span>
        <button
          type="button"
          style={{ ...pageButton, ...(page === totalPages ? { color: "var(--color-neutral-400)", cursor: "not-allowed" } : {}) }}
          disabled={page === totalPages}
          onClick={() => onPageChange(Math.min(page + 1, totalPages))}
        >
          Next
        </button>
      </div>
    </footer>
  );
}
