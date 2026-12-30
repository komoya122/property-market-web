import type { PropertyType } from "@/types/market";

export interface SuburbProfileData {
  identity: {
    salCode2021: string;
    suburbName: string;
    stateCode: string;
    stateName: string;
    postcode: string | null;
    areaSqkm: number | null;
    coordinates?: {
      lat: number | null;
      lon: number | null;
    };
  };
  marketProfile: {
    propertyType?: string;
    medianPrice: number | null;
    secondaryMedianPrice?: number | null;
    medianRent: number | null;
    grossYield: number | null;
    salesVolume: number | null;
    priceChange12mPct: number | null;
    vacancyRate?: number | null;
    dataStatus: string;
  };
  seifa: {
    irsadScore: number | null;
    irsadDecile: number | null;
    irsdScore?: number | null;
    irsdDecile?: number | null;
    ierScore: number | null;
    ierDecile: number | null;
    ieoScore: number | null;
    ieoDecile: number | null;
  } | null;
  demographics?: {
    usualResidentPop: number | null;
    medianAge: number | null;
    medianTotHhdIncWeekly: number | null;
    tenure?: {
      pctOwnedOutright: number | null;
      pctMortgaged: number | null;
      pctRented: number | null;
    };
  } | null;
  schools: {
    totalSchools: number;
    averageIcseaScore: number | null;
    nearestEliteSchool?: string | null;
    items?: Array<{
      schoolId?: string;
      schoolName: string;
      schoolSector: string | null;
      schoolType: string | null;
      icseaScore: number | null;
      totalEnrolments?: number | null;
      distanceKm?: number | null;
    }>;
  };
  crime?: {
    financialYear: string | null;
    incidentCount: number | null;
    ratePer1kPop: number | null;
    ratePer100kPop: number | null;
    policeAgency: string | null;
    offenceGroup: string | null;
    isStateFallback?: boolean;
    stateAvgTotal?: number | null;
    categories?: Array<{
      label: string;
      value: number;
      stateAvg: number;
    }>;
  } | null;
  salesHistory?: Array<{
    year: number;
    medianPrice: number;
    grossYield: number | null;
  }>;
  stateBenchmarkHistory?: Array<{
    year: number;
    medianPrice: number;
  }>;
  dataQuality?: {
    score?: number;
    level?: string;
  } | null;
  disclaimer?: string;
}

export interface SuburbSectionBaseProps {
  data: SuburbProfileData;
  propertyType: PropertyType;
}

export function formatCompactAud(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value) || value <= 0) return "—";
  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(2)}m`;
  }
  return `$${Math.round(value / 1_000)}k`;
}

export function formatWholeAud(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value) || value <= 0) return "—";
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
    maximumFractionDigits: 0,
  }).format(value);
}
