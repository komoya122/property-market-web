import type {
  ForecastFormState,
  PropertyPriceFormState,
} from "./types";

export interface PropertyInfluenceItem {
  label: string;
  value: string;
  widthPct: number;
  positive: boolean;
}

export interface RecentSaleItem {
  address: string;
  meta: string;
  price: number;
}

export interface PropertyEstimateResult {
  mid: number;
  low: number;
  high: number;
  suburbMedian: number;
  vsSuburbPct: string;
  salesCount: number;
  accuracyPct: string;
  influences: PropertyInfluenceItem[];
  recentSales: RecentSaleItem[];
}

export interface ForecastChartPoint {
  year: number;
  mid: number;
  low: number;
  high: number;
  isForecast: boolean;
}

export interface ForecastTableRow {
  year: number;
  low: number;
  mid: number;
  high: number;
  changePct: string;
}

export interface ForecastSeriesResult {
  base2026: number;
  targetYear: number;
  cagrPct: string;
  lastForecast: ForecastTableRow;
  forecastRows: ForecastTableRow[];
  allPoints: ForecastChartPoint[];
}

const STATE_BASE_FACTOR: Record<string, number> = {
  ACT: 1.28,
  NSW: 1.48,
  NT: 0.86,
  QLD: 1.0,
  SA: 0.94,
  TAS: 0.91,
  VIC: 1.24,
  WA: 1.08,
};

const SUBTYPE_FACTOR: Record<string, number> = {
  House: 1.0,
  Apartment: 0.78,
  Townhouse: 0.88,
  Unit: 0.76,
  Villa: 0.84,
  Land: 0.68,
  Rural: 1.15,
  Other: 0.85,
};

const STATE_MEDIAN_2026: Record<string, number> = {
  ACT: 760_000,
  NSW: 890_000,
  NT: 520_000,
  QLD: 598_000,
  SA: 560_000,
  TAS: 545_000,
  VIC: 740_000,
  WA: 645_000,
};

export function calculatePropertyEstimate(
  submittedForm: PropertyPriceFormState,
): PropertyEstimateResult {
  const isDefault =
    submittedForm.state === "QLD" &&
    submittedForm.suburb === "Pimpama" &&
    submittedForm.postcode === "4209" &&
    submittedForm.subtype === "House" &&
    submittedForm.bedrooms === 3 &&
    submittedForm.bathrooms === 2 &&
    submittedForm.landSize === "650";

  if (isDefault) {
    return {
      mid: 612_000,
      low: 548_000,
      high: 689_000,
      suburbMedian: 598_000,
      vsSuburbPct: "+2.3%",
      salesCount: 126,
      accuracyPct: "±8.4%",
      influences: [
        { label: "Suburb", value: "+$42k", widthPct: 84, positive: true },
        { label: "Land size", value: "+$28k", widthPct: 56, positive: true },
        { label: "Bedrooms", value: "+$15k", widthPct: 30, positive: true },
        { label: "Property type", value: "-$9k", widthPct: 18, positive: false },
        { label: "Sale method", value: "+$4k", widthPct: 8, positive: true },
      ],
      recentSales: [
        { address: "12 Example Street, Pimpama", meta: "House · 3 bed · Sold Oct 2026", price: 605_000 },
        { address: "8 Sample Court, Pimpama", meta: "House · 4 bed · Sold Sep 2026", price: 640_000 },
        { address: "21 Demo Avenue, Pimpama", meta: "House · 3 bed · Sold Aug 2026", price: 598_000 },
      ],
    };
  }

  const baseMedian = 598_000 * (STATE_BASE_FACTOR[submittedForm.state] ?? 1);
  const subtypeMult = SUBTYPE_FACTOR[submittedForm.subtype] ?? 1;
  const bedAdj = (submittedForm.bedrooms - 3) * 32_000;
  const bathAdj = (submittedForm.bathrooms - 2) * 18_000;
  const landNum = Number(submittedForm.landSize) || 0;
  const landAdj = landNum > 0 ? Math.round((landNum - 650) * 160) : 0;

  const mid = Math.max(
    250_000,
    Math.round((baseMedian * subtypeMult + bedAdj + bathAdj + landAdj) / 1000) * 1000,
  );
  const low = Math.round((mid * 0.895) / 1000) * 1000;
  const high = Math.round((mid * 1.125) / 1000) * 1000;
  const suburbMedian = Math.round((baseMedian * subtypeMult) / 1000) * 1000;
  const diffPct = (((mid - suburbMedian) / Math.max(1, suburbMedian)) * 100).toFixed(1);
  const suburbLabel = submittedForm.suburb || submittedForm.state || "Australia";

  return {
    mid,
    low,
    high,
    suburbMedian,
    vsSuburbPct: `${Number(diffPct) >= 0 ? "+" : ""}${diffPct}%`,
    salesCount: 94 + ((submittedForm.bedrooms * 11) % 58),
    accuracyPct: "±8.4%",
    influences: [
      { label: "Suburb", value: "+$42k", widthPct: 84, positive: true },
      {
        label: "Land size",
        value:
          landAdj >= 0
            ? `+$${Math.max(8, Math.round(28 + landAdj / 4000))}k`
            : `-$${Math.abs(Math.round(landAdj / 2000))}k`,
        widthPct: 56,
        positive: landAdj >= 0,
      },
      {
        label: "Bedrooms",
        value:
          bedAdj >= 0
            ? `+$${Math.max(15, Math.round(15 + bedAdj / 1000))}k`
            : `-$${Math.abs(Math.round(bedAdj / 1000))}k`,
        widthPct: Math.min(80, Math.max(16, 30 + submittedForm.bedrooms * 4)),
        positive: bedAdj >= 0,
      },
      {
        label: "Property type",
        value: submittedForm.subtype === "House" ? "-$9k" : "+$12k",
        widthPct: 22,
        positive: submittedForm.subtype !== "House",
      },
      { label: "Sale method", value: "+$4k", widthPct: 10, positive: true },
    ],
    recentSales: [
      {
        address: `12 Example Street, ${suburbLabel}`,
        meta: `${submittedForm.subtype} · ${submittedForm.bedrooms} bed · Sold Oct 2026`,
        price: Math.round((mid * 0.988) / 1000) * 1000,
      },
      {
        address: `8 Sample Court, ${suburbLabel}`,
        meta: `${submittedForm.subtype} · ${Math.min(6, submittedForm.bedrooms + 1)} bed · Sold Sep 2026`,
        price: Math.round((mid * 1.045) / 1000) * 1000,
      },
      {
        address: `21 Demo Avenue, ${suburbLabel}`,
        meta: `${submittedForm.subtype} · ${submittedForm.bedrooms} bed · Sold Aug 2026`,
        price: Math.round((mid * 0.977) / 1000) * 1000,
      },
    ],
  };
}

export function calculateForecastSeries(
  submittedForm: ForecastFormState,
): ForecastSeriesResult {
  const isDefault =
    submittedForm.state === "QLD" &&
    submittedForm.suburb === "Pimpama" &&
    submittedForm.subtype === "House" &&
    submittedForm.horizonYears === 3;

  const base2026 = isDefault
    ? 598_000
    : Math.round(
        ((STATE_MEDIAN_2026[submittedForm.state] ?? 598_000) *
          (submittedForm.subtype === "House" ? 1 : 0.78)) /
          1000,
      ) * 1000;

  const historicalPoints: ForecastChartPoint[] = isDefault
    ? [
        { year: 2020, mid: 452_000, low: 452_000, high: 452_000, isForecast: false },
        { year: 2021, mid: 506_000, low: 506_000, high: 506_000, isForecast: false },
        { year: 2022, mid: 556_000, low: 556_000, high: 556_000, isForecast: false },
        { year: 2023, mid: 534_000, low: 534_000, high: 534_000, isForecast: false },
        { year: 2024, mid: 572_000, low: 572_000, high: 572_000, isForecast: false },
        { year: 2025, mid: 585_000, low: 585_000, high: 585_000, isForecast: false },
        { year: 2026, mid: 598_000, low: 598_000, high: 598_000, isForecast: false },
      ]
    : [
        { year: 2020, mid: Math.round(base2026 * 0.76), low: Math.round(base2026 * 0.76), high: Math.round(base2026 * 0.76), isForecast: false },
        { year: 2021, mid: Math.round(base2026 * 0.84), low: Math.round(base2026 * 0.84), high: Math.round(base2026 * 0.84), isForecast: false },
        { year: 2022, mid: Math.round(base2026 * 0.93), low: Math.round(base2026 * 0.93), high: Math.round(base2026 * 0.93), isForecast: false },
        { year: 2023, mid: Math.round(base2026 * 0.89), low: Math.round(base2026 * 0.89), high: Math.round(base2026 * 0.89), isForecast: false },
        { year: 2024, mid: Math.round(base2026 * 0.95), low: Math.round(base2026 * 0.95), high: Math.round(base2026 * 0.95), isForecast: false },
        { year: 2025, mid: Math.round(base2026 * 0.98), low: Math.round(base2026 * 0.98), high: Math.round(base2026 * 0.98), isForecast: false },
        { year: 2026, mid: base2026, low: base2026, high: base2026, isForecast: false },
      ];

  const defaultForecastRows: ForecastTableRow[] = [
    { year: 2027, low: 561_000, mid: 621_000, high: 688_000, changePct: "+3.8%" },
    { year: 2028, low: 596_000, mid: 648_000, high: 705_000, changePct: "+4.3%" },
    { year: 2029, low: 612_000, mid: 671_000, high: 738_000, changePct: "+3.5%" },
    { year: 2030, low: 634_000, mid: 696_000, high: 769_000, changePct: "+3.7%" },
    { year: 2031, low: 656_000, mid: 722_000, high: 801_000, changePct: "+3.7%" },
  ];

  const forecastRows: ForecastTableRow[] = isDefault
    ? defaultForecastRows.slice(0, submittedForm.horizonYears)
    : Array.from({ length: submittedForm.horizonYears }, (_, idx) => {
        const step = idx + 1;
        const growth = Math.pow(1.039, step);
        const mid = Math.round((base2026 * growth) / 1000) * 1000;
        const spread = 0.065 + step * 0.012;
        const low = Math.round((mid * (1 - spread)) / 1000) * 1000;
        const high = Math.round((mid * (1 + spread)) / 1000) * 1000;
        return {
          year: 2026 + step,
          low,
          mid,
          high,
          changePct: step === 2 ? "+4.3%" : step === 3 ? "+3.5%" : "+3.8%",
        };
      });

  const allPoints: ForecastChartPoint[] = [
    ...historicalPoints,
    ...forecastRows.map((r) => ({
      year: r.year,
      mid: r.mid,
      low: r.low,
      high: r.high,
      isForecast: true,
    })),
  ];

  const lastForecast = forecastRows[forecastRows.length - 1]!;
  const targetYear = 2026 + submittedForm.horizonYears;
  const cagrPct = (
    (Math.pow(lastForecast.mid / Math.max(1, base2026), 1 / submittedForm.horizonYears) - 1) *
    100
  ).toFixed(1);

  return {
    base2026,
    targetYear,
    cagrPct,
    lastForecast,
    forecastRows,
    allPoints,
  };
}
