import type { PropertyType } from "@/types/market";

export const CHOROPLETH_COLORS = [
  "var(--color-primary-300)", // step-1
  "var(--color-primary-400)", // step-2
  "var(--color-primary-500)", // step-3
  "var(--color-primary-600)", // step-4
  "var(--color-primary-700)", // step-5
  "var(--color-primary-800)", // step-6
  "var(--color-primary-900)", // step-7
] as const;

export const CHOROPLETH_COLORS_UNITS = [
  "var(--color-secondary-300)", // step-1
  "var(--color-secondary-400)", // step-2
  "var(--color-secondary-500)", // step-3
  "var(--color-secondary-600)", // step-4
  "var(--color-secondary-700)", // step-5
  "var(--color-secondary-800)", // step-6
  "var(--color-secondary-900)", // step-7
] as const;

export const NO_DATA_COLOR = "var(--color-choropleth-nodata-bg)";

export function getChoroplethColor(
  value: number | null | undefined,
  values: readonly number[],
  scale: "linear" | "log" = "log",
  propertyType: PropertyType = "houses",
): string {
  if (value == null || !Number.isFinite(value) || value <= 0) {
    return NO_DATA_COLOR;
  }

  const validValues = values.filter(
    (candidate) => Number.isFinite(candidate) && candidate > 0,
  );
  if (validValues.length === 0) return NO_DATA_COLOR;

  const colors =
    propertyType === "units" ? CHOROPLETH_COLORS_UNITS : CHOROPLETH_COLORS;
  const minimum = Math.min(...validValues);
  const maximum = Math.max(...validValues);
  if (minimum === maximum) return colors[2] ?? NO_DATA_COLOR;

  const transform = scale === "log" ? Math.log : (number: number) => number;
  const range = transform(maximum) - transform(minimum);
  const normalized = (transform(value) - transform(minimum)) / range;
  const index = Math.max(
    0,
    Math.min(
      colors.length - 1,
      Math.floor(normalized * colors.length),
    ),
  );

  return colors[index] ?? NO_DATA_COLOR;
}
