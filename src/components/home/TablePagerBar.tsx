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
  const prevDisabled = page <= 1;
  const nextDisabled = page >= totalPages;

  return (
    <footer
      style={homeStyles.tableFooter}
      data-node-id="235:8690"
      data-name="Table/Pager Bar"
    >
      <span
        style={{
          color: "var(--color-text-muted)",
          fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
          fontSize: 12,
          fontWeight: 400,
          lineHeight: "18px",
        }}
        data-node-id="218:22612"
      >
        Showing {start}-{end} of {total.toLocaleString("en-AU")}
      </span>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
        }}
        data-node-id="218:22613"
        data-name="Frame"
      >
        <button
          type="button"
          data-node-id="218:22614"
          style={{
            padding: 0,
            border: 0,
            background: "transparent",
            color: prevDisabled ? "var(--color-neutral-400)" : "var(--color-text-muted)",
            cursor: prevDisabled ? "not-allowed" : "pointer",
            fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
            fontSize: 12,
            fontWeight: 400,
            lineHeight: "18px",
          }}
          disabled={prevDisabled}
          onClick={() => onPageChange(Math.max(page - 1, 1))}
        >
          Prev
        </button>
        <span
          data-node-id="218:22615"
          style={{
            color: "var(--color-text)",
            fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
            fontSize: 12,
            fontWeight: 500,
            lineHeight: "18px",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {page} / {totalPages}
        </span>
        <button
          type="button"
          data-node-id="218:22616"
          style={{
            padding: 0,
            border: 0,
            background: "transparent",
            color: nextDisabled ? "var(--color-neutral-400)" : "var(--color-secondary-600)",
            cursor: nextDisabled ? "not-allowed" : "pointer",
            fontFamily: '"Plus Jakarta Sans", var(--font-body), sans-serif',
            fontSize: 12,
            fontWeight: 500,
            lineHeight: "18px",
          }}
          disabled={nextDisabled}
          onClick={() => onPageChange(Math.min(page + 1, totalPages))}
        >
          Next
        </button>
      </div>
    </footer>
  );
}
