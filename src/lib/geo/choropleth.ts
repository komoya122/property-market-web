export const CHOROPLETH_COLORS = [
  "var(--color-primary-50)",
  "var(--color-primary-200)",
  "var(--color-primary-300)",
  "var(--color-primary-600)",
  "var(--color-primary-800)",
  "var(--color-primary-900)",
] as const;

export const NO_DATA_COLOR = "var(--color-choropleth-nodata-bg)";

export function getChoroplethColor(
  value: number | null | undefined,
  values: readonly number[],
  scale: "linear" | "log" = "log",
): string {
  if (value == null || !Number.isFinite(value) || value <= 0) {
    return NO_DATA_COLOR;
  }

  const validValues = values.filter(
    (candidate) => Number.isFinite(candidate) && candidate > 0,
  );
  if (validValues.length === 0) return NO_DATA_COLOR;

  const minimum = Math.min(...validValues);
  const maximum = Math.max(...validValues);
  if (minimum === maximum) return CHOROPLETH_COLORS[2] ?? NO_DATA_COLOR;

  const transform = scale === "log" ? Math.log : (number: number) => number;
  const range = transform(maximum) - transform(minimum);
  const normalized = (transform(value) - transform(minimum)) / range;
  const index = Math.max(
    0,
    Math.min(
      CHOROPLETH_COLORS.length - 1,
      Math.floor(normalized * CHOROPLETH_COLORS.length),
    ),
  );

  return CHOROPLETH_COLORS[index] ?? NO_DATA_COLOR;
}
