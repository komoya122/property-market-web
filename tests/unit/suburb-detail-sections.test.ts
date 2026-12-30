import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SuburbOverviewSection } from "@/components/suburb/SuburbOverviewSection";
import { SuburbPriceTrendCard } from "@/components/suburb/SuburbPriceTrendCard";
import { SuburbYieldVacancyCard } from "@/components/suburb/SuburbYieldVacancyCard";
import { SuburbForecastCard } from "@/components/suburb/SuburbForecastCard";
import { SuburbPeopleCard } from "@/components/suburb/SuburbPeopleCard";
import { SuburbTenureCard } from "@/components/suburb/SuburbTenureCard";
import { SuburbSocioEconomicCard } from "@/components/suburb/SuburbSocioEconomicCard";
import { SuburbSchoolsCard } from "@/components/suburb/SuburbSchoolsCard";
import { SuburbCrimeCard } from "@/components/suburb/SuburbCrimeCard";
import type { SuburbProfileData } from "@/components/suburb/types";

const SAMPLE_PROFILE: SuburbProfileData = {
  identity: {
    salCode2021: "10531",
    suburbName: "Camden South",
    stateCode: "NSW",
    stateName: "New South Wales",
    postcode: "2570",
    areaSqkm: 4.2,
  },
  marketProfile: {
    propertyType: "Houses",
    medianPrice: 862_000,
    medianRent: 782,
    grossYield: 4.7,
    salesVolume: 64,
    priceChange12mPct: 3.7,
    vacancyRate: 2.1,
    dataStatus: "published",
  },
  seifa: {
    irsadScore: 1050,
    irsadDecile: 10,
    irsdScore: 1040,
    irsdDecile: 9,
    ierScore: 990,
    ierDecile: 5,
    ieoScore: 1030,
    ieoDecile: 9,
  },
  demographics: {
    usualResidentPop: 3082,
    medianAge: 38,
    medianTotHhdIncWeekly: 2023,
    tenure: {
      pctOwnedOutright: 28,
      pctMortgaged: 41,
      pctRented: 27,
    },
  },
  schools: {
    totalSchools: 2,
    averageIcseaScore: 1054,
    items: [
      {
        schoolId: "s1",
        schoolName: "Public School A",
        schoolSector: "Government",
        schoolType: "Primary",
        icseaScore: 1044,
      },
      {
        schoolId: "s2",
        schoolName: "Independent K-12 D",
        schoolSector: "Independent",
        schoolType: "Combined",
        icseaScore: 1065,
      },
    ],
  },
  crime: {
    financialYear: "2025",
    incidentCount: 154,
    ratePer1kPop: 50,
    ratePer100kPop: 5000,
    policeAgency: "NSW Police",
    offenceGroup: "All",
  },
  dataQuality: {
    score: 83,
    level: "high",
  },
};

describe("Suburb Detail Page 9 Figma Section Components", () => {
  it("renders all 9 section components with live suburb data", () => {
    const overview = renderToStaticMarkup(
      React.createElement(SuburbOverviewSection, {
        data: SAMPLE_PROFILE,
        propertyType: "houses",
        onPropertyTypeChange: () => {},
        onViewOnMap: () => {},
      }),
    );
    expect(overview).toContain("Camden South");
    expect(overview).toContain("$862k");
    expect(overview).toContain("$782");
    expect(overview).toContain("4.7%");
    expect(overview).toContain("83 / 100");
    expect(overview).toContain("12-month outlook");

    const priceTrend = renderToStaticMarkup(
      React.createElement(SuburbPriceTrendCard, {
        data: SAMPLE_PROFILE,
        propertyType: "houses",
      }),
    );
    expect(priceTrend).toContain("Median price");
    expect(priceTrend).toContain("Sydney metro");

    const yieldVacancy = renderToStaticMarkup(
      React.createElement(SuburbYieldVacancyCard, {
        data: SAMPLE_PROFILE,
        propertyType: "houses",
      }),
    );
    expect(yieldVacancy).toContain("Gross yield");
    expect(yieldVacancy).toContain("Vacancy");

    const forecast = renderToStaticMarkup(
      React.createElement(SuburbForecastCard, {
        data: SAMPLE_PROFILE,
        propertyType: "houses",
      }),
    );
    expect(forecast).toContain("3-year forecast");

    const people = renderToStaticMarkup(
      React.createElement(SuburbPeopleCard, {
        data: SAMPLE_PROFILE,
        propertyType: "houses",
      }),
    );
    expect(people).toContain("3,082");
    expect(people).toContain("$2,023/wk");

    const tenure = renderToStaticMarkup(
      React.createElement(SuburbTenureCard, {
        data: SAMPLE_PROFILE,
        propertyType: "houses",
      }),
    );
    expect(tenure).toContain("Owned");
    expect(tenure).toContain("28%");
    expect(tenure).toContain("Mortgage");
    expect(tenure).toContain("41%");

    const socio = renderToStaticMarkup(
      React.createElement(SuburbSocioEconomicCard, {
        data: SAMPLE_PROFILE,
        propertyType: "houses",
      }),
    );
    expect(socio).toContain("SEIFA 2021");
    expect(socio).toContain("IRSAD");
    expect(socio).toContain("IRSD");
    expect(socio).toContain("IER");
    expect(socio).toContain("IEO");

    const schools = renderToStaticMarkup(
      React.createElement(SuburbSchoolsCard, {
        data: SAMPLE_PROFILE,
        propertyType: "houses",
      }),
    );
    expect(schools).toContain("Public School A");
    expect(schools).toContain("1044");

    const crime = renderToStaticMarkup(
      React.createElement(SuburbCrimeCard, {
        data: SAMPLE_PROFILE,
        propertyType: "houses",
      }),
    );
    expect(crime).toContain("Crime rate per 1,000");
    expect(crime).toContain("Assault");
  });

  it("ensures 12-month outlook maintains Low <= Mid <= High even with high YoY growth", () => {
    const highGrowthMarkup = renderToStaticMarkup(
      React.createElement(SuburbOverviewSection, {
        data: {
          ...SAMPLE_PROFILE,
          marketProfile: {
            ...SAMPLE_PROFILE.marketProfile,
            propertyType: "units",
            medianPrice: 1_645_000,
            priceChange12mPct: 14.3,
          },
        },
        propertyType: "units",
        onPropertyTypeChange: () => {},
        onViewOnMap: () => {},
      }),
    );

    // Mid = round(1,645,000 * 1.143) = 1,880,235 -> $1.88m
    // Low = round(1,880,235 * 0.93) = 1,748,619 -> $1.75m
    // High = round(1,880,235 * 1.07) = 2,011,851 -> $2.01m
    expect(highGrowthMarkup).toContain("$1.75m");
    expect(highGrowthMarkup).toContain("$1.88m");
    expect(highGrowthMarkup).toContain("$2.01m");
    expect(highGrowthMarkup).toContain("left:50%");
  });

  it("renders actual crime breakdown categories and honest empty state when unpublished (BUG-04)", () => {
    const withBreakdown = renderToStaticMarkup(
      React.createElement(SuburbCrimeCard, {
        data: {
          ...SAMPLE_PROFILE,
          crime: {
            financialYear: "2025-26",
            incidentCount: 585,
            ratePer1kPop: 50.8,
            ratePer100kPop: 5080,
            policeAgency: "NSW Police",
            offenceGroup: "Assault and Violent Acts",
            stateAvgTotal: 42.5,
            categories: [
              { label: "Assault", value: 12.0, stateAvg: 8.5 },
              { label: "Break & enter", value: 1.9, stateAvg: 5.2 },
              { label: "Car theft", value: 5.3, stateAvg: 3.1 },
              { label: "Damage", value: 5.2, stateAvg: 6.4 },
              { label: "Drugs", value: 9.7, stateAvg: 4.3 },
              { label: "Other theft", value: 16.7, stateAvg: 15.0 },
            ],
          },
        },
        propertyType: "houses",
      }),
    );
    expect(withBreakdown).toContain("51");
    expect(withBreakdown).toContain("12.0");
    expect(withBreakdown).toContain("16.7");
    expect(withBreakdown).toContain("19.5%");

    const unpublished = renderToStaticMarkup(
      React.createElement(SuburbCrimeCard, {
        data: { ...SAMPLE_PROFILE, crime: null },
        propertyType: "houses",
      }),
    );
    expect(unpublished).toContain("Crime statistics are not published");
    expect(unpublished).not.toContain("+13.6%");
  });

  it("keeps View on map button non-wrapping inside its border (BUG-05)", () => {
    const overview = renderToStaticMarkup(
      React.createElement(SuburbOverviewSection, {
        data: SAMPLE_PROFILE,
        propertyType: "houses",
        onPropertyTypeChange: () => {},
        onViewOnMap: () => {},
      }),
    );
    expect(overview).toContain("View on map");
    expect(overview).toContain("white-space:nowrap");
    expect(overview).toContain("flex-shrink:0");
  });
});
