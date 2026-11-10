import { describe, it, expect } from "vitest";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import * as schema from "@/lib/db/schema";

const connectionString =
  process.env.DATABASE_URL ??
  "postgresql://postgres:local_dev_password@localhost:5432/property_market";

const queryClient = postgres(connectionString);
const db = drizzle(queryClient, { schema });

describe("Data Ingestion & Harmonization Pipeline [BE 02]", () => {
  it("AC-2: Invariant Population Filter harus menghasilkan tepat 10.381 core residential suburbs", async () => {
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(schema.dimSuburb);

    expect(Number(result?.count)).toBe(10381);
  });

  it("AC-1: Foreign key relational integrity ke tabel fact_census_demographics dan fact_seifa_indexes (10.381)", async () => {
    const [censusResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(schema.factCensusDemographics);
    const [seifaResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(schema.factSeifaIndexes);

    expect(Number(censusResult?.count)).toBe(10381);
    expect(Number(seifaResult?.count)).toBe(10381);

    // Verifikasi bahwa semua relasi terhubung ke dim_suburb tanpa orphan record
    const orphanCensus = await queryClient`
      SELECT count(*) as count 
      FROM fact_census_demographics f
      LEFT JOIN dim_suburb d ON f.sal_code_2021 = d.sal_code_2021
      WHERE d.sal_code_2021 IS NULL;
    `;
    expect(Number(orphanCensus[0]?.count)).toBe(0);

    const orphanSeifa = await queryClient`
      SELECT count(*) as count 
      FROM fact_seifa_indexes f
      LEFT JOIN dim_suburb d ON f.sal_code_2021 = d.sal_code_2021
      WHERE d.sal_code_2021 IS NULL;
    `;
    expect(Number(orphanSeifa[0]?.count)).toBe(0);
  });

  it("AC-2: Invariant Population Filter logic validation (pop >= 50, inc > 0, mortgage > 0, rent > 0)", async () => {
    const invalidSuburbs = await queryClient`
      SELECT sal_code_2021, usual_resident_pop, median_tot_hhd_inc_weekly, median_mortgage_repay_monthly, median_rent_weekly
      FROM fact_census_demographics
      WHERE usual_resident_pop < 50 
         OR median_tot_hhd_inc_weekly <= 0 
         OR median_mortgage_repay_monthly <= 0 
         OR median_rent_weekly <= 0;
    `;

    expect(invalidSuburbs.length).toBe(0);
  });

  it("AC-3: Suburb tanpa data transaksi properti publik harus ditandai 'not_published' tanpa interpolasi sintetis", async () => {
    const [notPublishedCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(schema.factPropertySales)
      .where(sql`data_status = 'not_published'`);

    expect(Number(notPublishedCount?.count)).toBeGreaterThan(0);

    // Pastikan tidak ada rekayasa / interpolasi sintetis untuk record not_published (median_price & gross_yield harus NULL)
    const invalidInterpolated = await queryClient`
      SELECT count(*) as count
      FROM fact_property_sales
      WHERE data_status = 'not_published' AND (median_price IS NOT NULL OR gross_yield IS NOT NULL);
    `;

    expect(Number(invalidInterpolated[0]?.count)).toBe(0);
  });

  it("AC-4: Anomaly & Outlier QC checks pada data transaksi penjualan dan sekolah", async () => {
    // 1. Cek semua sal_code_2021 berformat 5 digit numerik
    const invalidSalCodes = await queryClient`
      SELECT sal_code_2021 FROM dim_suburb WHERE length(sal_code_2021) != 5 OR sal_code_2021 !~ '^[0-9]+$';
    `;
    expect(invalidSalCodes.length).toBe(0);

    // 2. Gross yield pada published sales dalam rentang wajar (0% - 30%)
    const outlierYields = await queryClient`
      SELECT count(*) as count
      FROM fact_property_sales
      WHERE data_status = 'published' AND (gross_yield < 0 OR gross_yield > 30);
    `;
    expect(Number(outlierYields[0]?.count)).toBe(0);

    // 3. Sekolah ACARA terpetakan dengan benar ke core residential suburbs
    const [schoolsCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(schema.factSchoolsAcara);
    expect(Number(schoolsCount?.count)).toBeGreaterThan(8000);

    // 4. Kriminalitas terpetakan dengan benar ke core suburbs
    const [crimeCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(schema.factCrimeStats);
    expect(Number(crimeCount?.count)).toBeGreaterThan(100000);

    // 5. Macro cash rate memuat deret waktu RBA
    const [rbaCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(schema.factMacroCashRate);
    expect(Number(rbaCount?.count)).toBeGreaterThan(400);
  });
});

