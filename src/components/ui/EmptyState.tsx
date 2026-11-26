import React from "react";
import homeStyles from "@/components/home/homeStyles";

interface EmptyStateProps {
  title?: string;
  message?: string;
  error?: boolean;
}

export function EmptyState({
  title = "No data available",
  message = "Data is currently unavailable",
  error = false,
}: EmptyStateProps) {
  return (
    <div style={homeStyles.emptyState} role={error ? "alert" : "status"}>
      <span style={homeStyles.emptyIcon} aria-hidden="true">
        <img src="/icons/icon-house.svg" width="30" height="30" alt="" />
      </span>
      <strong style={{ fontSize: "var(--font-size-12)", fontWeight: "var(--font-weight-medium)" }}>
        {title}
      </strong>
      <span style={{ color: "var(--color-text-muted)", fontSize: "var(--font-size-12)" }}>
        {message}
      </span>
    </div>
  );
}
