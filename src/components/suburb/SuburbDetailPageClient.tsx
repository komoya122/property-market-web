"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AustraliaState, PropertyType } from "@/types/market";
import { Sidebar } from "@/components/navigation/Sidebar";
import { HomeNavbar } from "@/components/home/HomeNavbar";
import layoutStyles from "@/components/home/dashboardLayout.module.css";
import { SuburbOverviewSection } from "./SuburbOverviewSection";
import { SuburbPriceTrendCard } from "./SuburbPriceTrendCard";
import { SuburbYieldVacancyCard } from "./SuburbYieldVacancyCard";
import { SuburbForecastCard } from "./SuburbForecastCard";
import { SuburbPeopleCard } from "./SuburbPeopleCard";
import { SuburbTenureCard } from "./SuburbTenureCard";
import { SuburbSocioEconomicCard } from "./SuburbSocioEconomicCard";
import { SuburbSchoolsCard } from "./SuburbSchoolsCard";
import { SuburbCrimeCard } from "./SuburbCrimeCard";
import type { SuburbProfileData } from "./types";

interface SuburbDetailPageClientProps {
  salCode: string;
  initialPropertyType?: PropertyType;
  initialYear?: string;
  initialData?: SuburbProfileData | null;
}

const METRO_BY_STATE: Record<string, string> = {
  NSW: "Sydney",
  VIC: "Melbourne",
  QLD: "Brisbane",
  WA: "Perth",
  SA: "Adelaide",
  TAS: "Hobart",
  ACT: "Canberra",
  NT: "Darwin",
};

export const SuburbDetailPageClient: React.FC<SuburbDetailPageClientProps> = ({
  salCode,
  initialPropertyType = "houses",
  initialYear = "2026",
  initialData = null,
}) => {
  const router = useRouter();
  const [propertyType, setPropertyType] = useState<PropertyType>(initialPropertyType);
  const [selectedYear, setSelectedYear] = useState<string>(initialYear);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [data, setData] = useState<SuburbProfileData | null>(initialData);
  const [loading, setLoading] = useState<boolean>(!initialData);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({
      property_type: propertyType,
      year: selectedYear,
    });

    fetch(`/api/suburbs/${encodeURIComponent(salCode)}/quick-inspect?${params.toString()}`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("Suburb market profile could not be loaded.");
        }
        return res.json() as Promise<{ data: SuburbProfileData }>;
      })
      .then((json) => {
        if (json?.data) {
          setData(json.data);
        }
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed to load suburb profile.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [salCode, propertyType, selectedYear]);

  const activeState: AustraliaState =
    (data?.identity.stateCode as AustraliaState | undefined) ?? "All Australia";

  const metroLabel = data
    ? `${METRO_BY_STATE[data.identity.stateCode] ?? data.identity.stateName}, ${data.identity.stateCode}`
    : "";

  const handleViewOnMap = () => {
    if (!data) {
      router.push("/market");
      return;
    }
    const q = new URLSearchParams({
      type: propertyType,
      state: data.identity.stateCode,
      sal: data.identity.salCode2021,
      q: data.identity.suburbName,
    });
    router.push(`/market?${q.toString()}`);
  };

  return (
    <div className={layoutStyles.pageContainer} data-node-id="808:26112">
      <Sidebar activeItemId="market-explorer" />

      <div className={layoutStyles.contentWrapper}>
        <HomeNavbar
          propertyType={propertyType}
          onPropertyTypeChange={setPropertyType}
          selectedState={activeState}
          onStateChange={(nextState) => {
            const q = new URLSearchParams({ type: propertyType });
            if (nextState !== "All Australia") q.set("state", nextState);
            router.push(`/market?${q.toString()}`);
          }}
          selectedYear={selectedYear}
          onYearChange={setSelectedYear}
          availableYears={["2026", "2025", "2024", "2023", "2022", "2021"]}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSelectSuggestion={(suggestion) => {
            router.push(
              `/suburbs/${encodeURIComponent(suggestion.salCode2021)}?type=${propertyType}&year=${selectedYear}`,
            );
          }}
        />

        {/* Breadcrumb */}
        <div
          style={{
            marginTop: 18,
            marginBottom: 14,
            display: "flex",
            alignItems: "center",
            gap: 6,
            fontSize: 12,
            fontWeight: 500,
            color: "var(--color-neutral-500)",
          }}
        >
          <Link
            href={`/market?type=${propertyType}`}
            style={{ color: "var(--color-neutral-500)", textDecoration: "none" }}
          >
            Market Explorer
          </Link>
          <span>/</span>
          <strong style={{ color: "var(--color-neutral-900)", fontWeight: 600 }}>
            {metroLabel || "Suburb profile"}
          </strong>
        </div>

        {loading && !data ? (
          <div
            style={{
              background: "var(--color-bg)",
              border: "1px solid var(--color-neutral-50)",
              borderRadius: 10,
              padding: 32,
              color: "var(--color-neutral-500)",
              fontSize: 14,
            }}
          >
            Loading suburb profile...
          </div>
        ) : error && !data ? (
          <div
            style={{
              background: "var(--color-bg)",
              border: "1px solid var(--color-danger-200, #fecaca)",
              borderRadius: 10,
              padding: 32,
              color: "var(--color-danger-900)",
              fontSize: 14,
            }}
          >
            {error}
          </div>
        ) : data ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 24, paddingBottom: 32 }}>
            {/* 1. Suburb Overview */}
            <SuburbOverviewSection
              data={data}
              propertyType={propertyType}
              onPropertyTypeChange={setPropertyType}
              onViewOnMap={handleViewOnMap}
            />

            {/* 2. Market insights */}
            <section aria-label="Market insights" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--color-neutral-900)" }}>
                Market insights
              </h2>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1.65fr))",
                  gap: 16,
                }}
              >
                <div style={{ gridColumn: "span 1" }}>
                  <SuburbPriceTrendCard data={data} propertyType={propertyType} />
                </div>
                <div>
                  <SuburbYieldVacancyCard data={data} propertyType={propertyType} />
                </div>
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
                  gap: 16,
                }}
              >
                <SuburbForecastCard data={data} propertyType={propertyType} />
                <SuburbPeopleCard data={data} propertyType={propertyType} />
              </div>
            </section>

            {/* 3. Community */}
            <section aria-label="Community" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "var(--color-neutral-900)" }}>
                Community
              </h2>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
                  gap: 16,
                }}
              >
                <SuburbTenureCard data={data} propertyType={propertyType} />
                <SuburbSocioEconomicCard data={data} propertyType={propertyType} />
                <SuburbSchoolsCard data={data} propertyType={propertyType} />
              </div>

              <SuburbCrimeCard data={data} propertyType={propertyType} />
            </section>

            {/* Footer Disclaimer */}
            <p
              style={{
                margin: 0,
                fontSize: 11,
                color: "var(--color-neutral-500)",
              }}
            >
              {data.disclaimer ?? "Sample data · indicative only, not a valuation · sources per card"}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
};
