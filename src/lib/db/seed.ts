import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import * as schema from "./schema";

const connectionString =
  process.env.DATABASE_URL ??
  "postgresql://postgres:local_dev_password@localhost:5432/property_market";

async function main() {
  console.log("🌱 Menjalankan Seeder Database PostgreSQL (Drizzle ORM)...");

  const queryClient = postgres(connectionString);
  const db = drizzle(queryClient, { schema });

  try {
    // 1. Seed Dimensi Suburb (Master Suburb)
    console.log("📍 Seeding dim_suburb...");
    await db
      .insert(schema.dimSuburb)
      .values([
        {
          salCode2021: "13156",
          suburbName: "Parramatta",
          stateCode: "NSW",
          stateName: "New South Wales",
          postcode: "2150",
          areaSqkm: "5.30",
          centroidLat: "-33.815000",
          centroidLon: "151.001100",
        },
        {
          salCode2021: "13364",
          suburbName: "Richmond",
          stateCode: "NSW",
          stateName: "New South Wales",
          postcode: "2753",
          areaSqkm: "12.40",
          centroidLat: "-33.598000",
          centroidLon: "150.758000",
        },
        {
          salCode2021: "22195",
          suburbName: "Richmond",
          stateCode: "VIC",
          stateName: "Victoria",
          postcode: "3121",
          areaSqkm: "3.80",
          centroidLat: "-37.823000",
          centroidLon: "144.998000",
        },
        {
          salCode2021: "60542",
          suburbName: "Sandy Bay",
          stateCode: "TAS",
          stateName: "Tasmania",
          postcode: "7005",
          areaSqkm: "6.20",
          centroidLat: "-42.905000",
          centroidLon: "147.325000",
        },
        {
          salCode2021: "51422",
          suburbName: "Subiaco",
          stateCode: "WA",
          stateName: "Western Australia",
          postcode: "6008",
          areaSqkm: "3.10",
          centroidLat: "-31.947000",
          centroidLon: "115.825000",
        },
      ])
      .onConflictDoNothing();

    // 2. Seed Geometri Poligon Suburb
    console.log("🗺️  Seeding geo_suburb_polygon...");
    await db
      .insert(schema.geoSuburbPolygon)
      .values([
        {
          salCode2021: "13156",
          geojsonGeometry: '{"type":"Polygon","coordinates":[[[150.98,-33.81],[151.02,-33.81],[151.02,-33.83],[150.98,-33.83],[150.98,-33.81]]]}',
          boundingBox: "150.98,-33.83,151.02,-33.81",
        },
        {
          salCode2021: "22195",
          geojsonGeometry: '{"type":"Polygon","coordinates":[[[144.98,-37.81],[145.01,-37.81],[145.01,-37.83],[144.98,-37.83],[144.98,-37.81]]]}',
          boundingBox: "144.98,-37.83,145.01,-37.81",
        },
      ])
      .onConflictDoNothing();

    // 3. Seed Suku Bunga Makro RBA
    console.log("📈 Seeding fact_macro_cash_rate...");
    await db
      .insert(schema.factMacroCashRate)
      .values([
        {
          yearMonth: "2026-08",
          cashRateTarget: "4.10",
          mortgageOwnerVariableNew: "6.24",
          mortgageOwnerFixedNew: "5.89",
          mortgageInvestorVariableNew: "6.52",
          bankLendingSpread: "2.14",
        },
        {
          yearMonth: "2026-09",
          cashRateTarget: "4.10",
          mortgageOwnerVariableNew: "6.25",
          mortgageOwnerFixedNew: "5.85",
          mortgageInvestorVariableNew: "6.50",
          bankLendingSpread: "2.15",
        },
        {
          yearMonth: "2026-10",
          cashRateTarget: "4.10",
          mortgageOwnerVariableNew: "6.22",
          mortgageOwnerFixedNew: "5.80",
          mortgageInvestorVariableNew: "6.48",
          bankLendingSpread: "2.12",
        },
      ])
      .onConflictDoNothing();

    // 4. Seed Penjualan Properti (Property Sales)
    console.log("🏠 Seeding fact_property_sales...");
    await db
      .insert(schema.factPropertySales)
      .values([
        {
          salCode2021: "13156",
          propertyType: "Houses",
          periodYear: 2026,
          grossYield: "3.45",
          medianPrice: "1185000.00",
          medianRent: "750.00",
          salesVolume: 642,
          priceChange12mPct: "5.40",
          vacancyRate: "1.30",
          dataSource: "NSW_PSI",
          dataStatus: "published",
        },
        {
          salCode2021: "13364",
          propertyType: "Houses",
          periodYear: 2026,
          grossYield: "3.85",
          medianPrice: "915000.00",
          medianRent: "620.00",
          salesVolume: 178,
          priceChange12mPct: "3.80",
          vacancyRate: "1.10",
          dataSource: "NSW_PSI",
          dataStatus: "published",
        },
        {
          salCode2021: "22195",
          propertyType: "Houses",
          periodYear: 2026,
          grossYield: "3.10",
          medianPrice: "1340000.00",
          medianRent: "820.00",
          salesVolume: 489,
          priceChange12mPct: "2.10",
          vacancyRate: "1.50",
          dataSource: "VIC_VGV",
          dataStatus: "published",
        },
      ])
      .onConflictDoNothing();

    // 5. Seed Demografi Sensus ABS
    console.log("👥 Seeding fact_census_demographics...");
    await db
      .insert(schema.factCensusDemographics)
      .values([
        {
          salCode2021: "13156",
          usualResidentPop: 28540,
          medianAge: 32,
          medianTotHhdIncWeekly: "1980.00",
          medianMortgageRepayMonthly: "2350.00",
          medianRentWeekly: "550.00",
          avgHouseholdSize: "2.4",
          pctSeparateHouse: "12.50",
          pctTownhouse: "15.20",
          pctApartment: "71.80",
          pctOwnedOutright: "18.50",
          pctMortgaged: "28.10",
          pctRented: "51.40",
          pctFamiliesWithChildren: "42.10",
        },
        {
          salCode2021: "22195",
          usualResidentPop: 29120,
          medianAge: 34,
          medianTotHhdIncWeekly: "2250.00",
          medianMortgageRepayMonthly: "2600.00",
          medianRentWeekly: "620.00",
          avgHouseholdSize: "2.1",
          pctSeparateHouse: "24.10",
          pctTownhouse: "22.50",
          pctApartment: "52.80",
          pctOwnedOutright: "22.00",
          pctMortgaged: "31.20",
          pctRented: "45.10",
          pctFamiliesWithChildren: "32.40",
        },
      ])
      .onConflictDoNothing();

    // 6. Seed Indeks SEIFA ABS
    console.log("📊 Seeding fact_seifa_indexes...");
    await db
      .insert(schema.factSeifaIndexes)
      .values([
        {
          salCode2021: "13156",
          irsadScore: 1045,
          irsadDecile: 7,
          irsdScore: 1012,
          irsdDecile: 6,
          ierScore: 1025,
          ierDecile: 7,
          ieoScore: 1060,
          ieoDecile: 8,
        },
        {
          salCode2021: "22195",
          irsadScore: 1092,
          irsadDecile: 9,
          irsdScore: 1070,
          irsdDecile: 9,
          ierScore: 1065,
          ierDecile: 9,
          ieoScore: 1115,
          ieoDecile: 10,
        },
      ])
      .onConflictDoNothing();

    // 7. Seed Direktori Sekolah ACARA
    console.log("🏫 Seeding fact_schools_acara...");
    await db
      .insert(schema.factSchoolsAcara)
      .values([
        {
          schoolId: "ACARA-41201",
          salCode2021: "13156",
          schoolName: "Parramatta Public School",
          schoolSector: "Government",
          schoolType: "Primary",
          icseaScore: 1048,
          icseaPercentile: 72,
          totalEnrolments: 680,
          latitude: "-33.818500",
          longitude: "151.002200",
        },
        {
          schoolId: "ACARA-50122",
          salCode2021: "22195",
          schoolName: "Richmond Primary School",
          schoolSector: "Government",
          schoolType: "Primary",
          icseaScore: 1089,
          icseaPercentile: 85,
          totalEnrolments: 420,
          latitude: "-37.821100",
          longitude: "144.996500",
        },
      ])
      .onConflictDoNothing();

    // 8. Seed Statistik Kriminal
    console.log("🛡️  Seeding fact_crime_stats...");
    await db
      .insert(schema.factCrimeStats)
      .values([
        {
          salCode2021: "13156",
          financialYear: "2025-26",
          offenceGroup: "Property and deception offences",
          incidentCount: 1540,
          ratePer1kPop: "54.10",
          policeAgency: "BOCSAR",
        },
        {
          salCode2021: "22195",
          financialYear: "2025-26",
          offenceGroup: "Property and deception offences",
          incidentCount: 1820,
          ratePer1kPop: "62.80",
          policeAgency: "CSA_VIC",
        },
      ])
      .onConflictDoNothing();

    console.log("✨ Seluruh data seeder berhasil di-insert ke PostgreSQL!");
  } finally {
    await queryClient.end();
  }
}

main().catch((err) => {
  console.error("❌ Terjadi kesalahan saat seeding:", err);
  process.exit(1);
});

