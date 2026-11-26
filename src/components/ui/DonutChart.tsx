import React from "react";

interface DonutChartProps {
  value: number;
  maximum?: number;
  label?: string;
  size?: number;
}

export function DonutChart({
  value,
  maximum = 100,
  label,
  size = 56,
}: DonutChartProps) {
  const percentage = Math.min(100, Math.max(0, (value / maximum) * 100));
  return (
    <div
      role="img"
      aria-label={label ?? `${value} of ${maximum}`}
      style={{
        display: "grid",
        width: size,
        height: size,
        placeItems: "center",
        borderRadius: "50%",
        background: `conic-gradient(var(--color-primary-900) ${percentage}%, var(--color-primary-100) ${percentage}% 100%)`,
      }}
    >
      <span
        style={{
          display: "grid",
          width: size - 10,
          height: size - 10,
          placeItems: "center",
          borderRadius: "50%",
          background: "var(--color-bg)",
          color: "var(--color-text)",
          fontSize: "var(--font-size-10)",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {value}
      </span>
    </div>
  );
}
