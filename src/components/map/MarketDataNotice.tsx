import React from "react";

interface MarketDataNoticeProps {
  state?: string;
  status?: string;
  message?: string;
}

export function MarketDataNotice({
  state = "NT",
  status = "Not Published",
  message = "Sales data not released by state registry",
}: MarketDataNoticeProps) {
  return (
    <div
      role="note"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "var(--space-8)",
        padding: "var(--space-8) var(--space-12)",
        borderRadius: "var(--radius-input)",
        background: "var(--color-primary-900)",
        color: "var(--color-primary-contrast)",
        fontSize: "var(--font-size-10)",
        whiteSpace: "nowrap",
      }}
    >
      <strong>{state} · {status}</strong>
      <span aria-hidden="true" style={{ color: "var(--color-primary-100)" }}>|</span>
      <span style={{ color: "var(--color-primary-50)" }}>{message}</span>
    </div>
  );
}
