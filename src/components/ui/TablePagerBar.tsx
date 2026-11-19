import React from "react";
import homeStyles from "@/components/home/homeStyles";

interface TablePagerBarProps {
  start: number;
  end: number;
  total: number;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export function TablePagerBar({
  start,
  end,
  total,
  page,
  totalPages,
  onPageChange,
  className,
}: TablePagerBarProps) {
  const prevDisabled = page <= 1;
  const nextDisabled = page >= totalPages;

  return (
    <footer
      className={className}
      style={homeStyles.tableFooter}
      data-node-id="235:8690"
      data-name="Table/Pager Bar"
    >
      <p
        style={{
          margin: 0,
          color: "var(--color-text-muted)",
          fontFamily: 'var(--font-family-base, "Plus Jakarta Sans"), var(--font-body), sans-serif',
          fontSize: 12,
          fontWeight: 400,
          lineHeight: "18px",
          whiteSpace: "nowrap",
        }}
        data-node-id="218:22612"
      >
        Showing {start.toLocaleString("en-AU")}-{end.toLocaleString("en-AU")} of {total.toLocaleString("en-AU")}
      </p>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          flexShrink: 0,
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
            color: prevDisabled ? "var(--color-neutral-400)" : "var(--color-secondary-600)",
            cursor: prevDisabled ? "not-allowed" : "pointer",
            fontFamily: 'var(--font-family-base, "Plus Jakarta Sans"), var(--font-body), sans-serif',
            fontSize: 12,
            fontWeight: prevDisabled ? 400 : 500,
            lineHeight: "18px",
            whiteSpace: "nowrap",
          }}
          disabled={prevDisabled}
          onClick={() => onPageChange(Math.max(page - 1, 1))}
        >
          Prev
        </button>
        <p
          data-node-id="218:22615"
          style={{
            margin: 0,
            color: "var(--color-text)",
            fontFamily: 'var(--font-family-base, "Plus Jakarta Sans"), var(--font-body), sans-serif',
            fontSize: 12,
            fontWeight: 500,
            lineHeight: "18px",
            fontVariantNumeric: "tabular-nums",
            whiteSpace: "nowrap",
          }}
        >
          {page} / {totalPages}
        </p>
        <button
          type="button"
          data-node-id="218:22616"
          style={{
            padding: 0,
            border: 0,
            background: "transparent",
            color: nextDisabled ? "var(--color-neutral-400)" : "var(--color-secondary-600)",
            cursor: nextDisabled ? "not-allowed" : "pointer",
            fontFamily: 'var(--font-family-base, "Plus Jakarta Sans"), var(--font-body), sans-serif',
            fontSize: 12,
            fontWeight: nextDisabled ? 400 : 500,
            lineHeight: "18px",
            whiteSpace: "nowrap",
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
