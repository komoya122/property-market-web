import fs from "node:fs";
import path from "node:path";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import * as schema from "../src/lib/db/schema.ts";

const connectionString =
  process.env.DATABASE_URL ??
  "postgresql://postgres:local_dev_password@localhost:5432/property_market";

const queryClient = postgres(connectionString, { max: 10 });
const db = drizzle(queryClient, { schema });

const STATE_MAP: Record<string, string> = {
  "New South Wales": "NSW",
  Victoria: "VIC",
  Queensland: "QLD",
  "South Australia": "SA",
  "Western Australia": "WA",
  Tasmania: "TAS",
  "Northern Territory": "NT",
  "Australian Capital Territory": "ACT",
  "Other Territories": "OT",
};

/**
 * Parser CSV ringan dengan dukungan escape karakter tanda kutip ("")
 */
function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

async function main() {
  console.log("================================================================================");
  console.log("🚀 Menjalankan Pipeline Ingestion & Harmonization Data [BE 02]");
  console.log("================================================================================\n");

  const startTime = Date.now();

  try {
    // -------------------------------------------------------------------------
    // 0. Truncate / Bersihkan Tabel untuk Idempotensi Pipeline
    // -------------------------------------------------------------------------
    console.log("🧹 Mengosongkan data lama untuk memastikan idempotensi pipeline...");
    await queryClient`TRUNCATE TABLE 
      fact_property_sales, 
      fact_schools_acara, 
      fact_crime_stats, 
      fact_macro_cash_rate, 
      fact_census_demographics, 
      fact_seifa_indexes, 
      dim_suburb 
      CASCADE;`;

    // -------------------------------------------------------------------------
    // 1. Ekstraksi & Filter Master Suburb (10.381 Core Residential Suburbs)
    // -------------------------------------------------------------------------
    const masterPath = path.join(process.cwd(), "data/abs/master/master_abs_sal_features.csv");
    if (!fs.existsSync(masterPath)) {
      throw new Error(`Berkas master tidak ditemukan di: ${masterPath}`);
    }

    console.log("📂 Membaca dan menerapkan Master Population Filter pada:", masterPath);
    const masterContent = fs.readFileSync(masterPath, "utf-8");
    const masterLines = masterContent.split("\n").filter((l) => l.trim().length > 0);

    const coreSuburbs: Array<{
      salCode2021: string;
      suburbName: string;
      stateCode: string;
      stateName: string;
      areaSqkm: string;
      usualResidentPop: number;
      medianAge: number;
      medianTotHhdIncWeekly: string;
      medianMortgageRepayMonthly: string;
      medianRentWeekly: string;
      avgHouseholdSize: string;
      pctSeparateHouse: string;
      pctTownhouse: string;
      pctApartment: string;
      pctOwnedOutright: string;
      pctMortgaged: string;
      pctRented: string;
      irsdScore: number | null;
      irsdDecile: number | null;
      irsadScore: number | null;
      irsadDecile: number | null;
      ierScore: number | null;
      ierDecile: number | null;
      ieoScore: number | null;
      ieoDecile: number | null;
    }> = [];

    const suburbKeyToSalCode = new Map<string, string>();
    const salCodeToPop = new Map<string, number>();

    // Header index mapping:
    // 0: sal_code, 1: sal_name_2021, 2: state_name_2021, 3: area_albers_sqkm
    // 4: IRSD_Score, 5: IRSD_Decile, 6: IRSAD_Score, 7: IRSAD_Decile
    // 8: IER_Score, 9: IER_Decile, 10: IEO_Score, 11: IEO_Decile
    // 12: Usual_Resident_Pop, 13: Median_age_persons, 14: Median_tot_prsnl_inc_weekly
    // 15: Median_tot_fam_inc_weekly, 16: Median_tot_hhd_inc_weekly
    // 17: Median_mortgage_repay_monthly, 18: Median_rent_weekly, 19: Average_household_size
    // 22: Pct_Separate_House, 23: Pct_Townhouse, 24: Pct_Apartment
    // 26: Pct_Owned_Outright, 27: Pct_Mortgaged, 28: Pct_Rented
    for (let i = 1; i < masterLines.length; i++) {
      const line = masterLines[i];
      if (!line) continue;
      const cols = parseCsvLine(line);
      const salRaw = cols[0];
      const suburbName = cols[1];
      const stateName = cols[2];
      if (!salRaw || !suburbName || !stateName) continue;

      const salCode2021 = salRaw.padStart(5, "0");
      const stateCode = STATE_MAP[stateName] ?? "NSW";

      const pop = parseFloat(cols[12] || "0");
      const hhdInc = parseFloat(cols[16] || "0");
      const mortgage = parseFloat(cols[17] || "0");
      const rent = parseFloat(cols[18] || "0");

      // Invariant Master Population Filter:
      // Usual_Resident_Pop >= 50 AND hhdInc > 0 AND mortgage > 0 AND rent > 0
      if (pop >= 50 && hhdInc > 0 && mortgage > 0 && rent > 0) {
        coreSuburbs.push({
          salCode2021,
          suburbName,
          stateCode,
          stateName,
          areaSqkm: (parseFloat(cols[3] || "0")).toFixed(2),
          usualResidentPop: Math.round(pop),
          medianAge: Math.round(parseFloat(cols[13] || "0")),
          medianTotHhdIncWeekly: hhdInc.toFixed(2),
          medianMortgageRepayMonthly: mortgage.toFixed(2),
          medianRentWeekly: rent.toFixed(2),
          avgHouseholdSize: (parseFloat(cols[19] || "0")).toFixed(1),
          pctSeparateHouse: (parseFloat(cols[22] || "0")).toFixed(2),
          pctTownhouse: (parseFloat(cols[23] || "0")).toFixed(2),
          pctApartment: (parseFloat(cols[24] || "0")).toFixed(2),
          pctOwnedOutright: (parseFloat(cols[26] || "0")).toFixed(2),
          pctMortgaged: (parseFloat(cols[27] || "0")).toFixed(2),
          pctRented: (parseFloat(cols[28] || "0")).toFixed(2),
          irsdScore: cols[4] ? Math.round(parseFloat(cols[4])) : null,
          irsdDecile: cols[5] ? Math.round(parseFloat(cols[5])) : null,
          irsadScore: cols[6] ? Math.round(parseFloat(cols[6])) : null,
          irsadDecile: cols[7] ? Math.round(parseFloat(cols[7])) : null,
          ierScore: cols[8] ? Math.round(parseFloat(cols[8])) : null,
          ierDecile: cols[9] ? Math.round(parseFloat(cols[9])) : null,
          ieoScore: cols[10] ? Math.round(parseFloat(cols[10])) : null,
          ieoDecile: cols[11] ? Math.round(parseFloat(cols[11])) : null,
        });

        // Index untuk join: stateCode + "|" + lowercase(suburbName)
        const key = `${stateCode}|${suburbName.toLowerCase()}`;
        suburbKeyToSalCode.set(key, salCode2021);
        salCodeToPop.set(salCode2021, Math.round(pop));
      }
    }

    console.log(`✅ Filter selesai: Tepat ${coreSuburbs.length} core residential suburbs tervalidasi.`);
    if (coreSuburbs.length !== 10381) {
      console.warn(`⚠️ Peringatan: Jumlah suburb terfilter (${coreSuburbs.length}) berbeda dari target 10.381!`);
    }

    // Load postcode dan koordinat centroid dari data geospasial sekolah & kriminalitas
    const suburbGeocodes = new Map<string, { postcode?: string; lat?: string; lon?: string }>();

    const schoolLocPath = path.join(process.cwd(), "data/schools/School_Location_2025.csv");
    if (fs.existsSync(schoolLocPath)) {
      const schoolLocLines = fs.readFileSync(schoolLocPath, "utf-8").split("\n");
      for (let i = 1; i < schoolLocLines.length; i++) {
        const line = schoolLocLines[i];
        if (!line) continue;
        const cols = parseCsvLine(line);
        const sub = cols[6]?.trim().toLowerCase();
        const st = cols[7]?.trim().toUpperCase();
        const pc = cols[8]?.trim();
        const lat = cols[13]?.trim();
        const lon = cols[14]?.trim();
        if (sub && st) {
          const key = `${st}|${sub}`;
          const existing = suburbGeocodes.get(key) || {};
          if (pc && /^\d{4}$/.test(pc)) existing.postcode = pc;
          if (lat && !isNaN(parseFloat(lat))) existing.lat = parseFloat(lat).toFixed(6);
          if (lon && !isNaN(parseFloat(lon))) existing.lon = parseFloat(lon).toFixed(6);
          suburbGeocodes.set(key, existing);
        }
      }
    }

    const crimeSummaryPath = path.join(process.cwd(), "data/crime/crime_suburb_financial_year_summary.csv");
    if (fs.existsSync(crimeSummaryPath)) {
      const crimeLines = fs.readFileSync(crimeSummaryPath, "utf-8").split("\n");
      for (let i = 1; i < crimeLines.length; i++) {
        const line = crimeLines[i];
        if (!line) continue;
        const cols = parseCsvLine(line);
        const st = cols[0]?.trim().toUpperCase();
        const sub = cols[2]?.trim().toLowerCase();
        const pc = cols[3]?.trim();
        if (st && sub && pc && /^\d{4}$/.test(pc)) {
          const key = `${st}|${sub}`;
          const existing = suburbGeocodes.get(key) || {};
          if (!existing.postcode) existing.postcode = pc;
          suburbGeocodes.set(key, existing);
        }
      }
    }

    // -------------------------------------------------------------------------
    // 2. Batch Insert ke dim_suburb
    // -------------------------------------------------------------------------
    console.log("💾 Menyimpan data ke tabel dim_suburb...");
    const chunkSize = 500;
    for (let i = 0; i < coreSuburbs.length; i += chunkSize) {
      const chunk = coreSuburbs.slice(i, i + chunkSize);
      await db
        .insert(schema.dimSuburb)
        .values(
          chunk.map((c) => {
            const geo = suburbGeocodes.get(`${c.stateCode}|${c.suburbName.toLowerCase()}`);
            return {
              salCode2021: c.salCode2021,
              suburbName: c.suburbName,
              stateCode: c.stateCode,
              stateName: c.stateName,
              postcode: geo?.postcode ?? null,
              areaSqkm: c.areaSqkm,
              centroidLat: geo?.lat ?? null,
              centroidLon: geo?.lon ?? null,
            };
          }),
        )
        .onConflictDoNothing();
    }
    console.log(`   ✔️ ${coreSuburbs.length} baris tersimpan di dim_suburb.`);

    // -------------------------------------------------------------------------
    // 3. Batch Insert ke fact_census_demographics
    // -------------------------------------------------------------------------
    console.log("💾 Menyimpan data ke tabel fact_census_demographics...");
    for (let i = 0; i < coreSuburbs.length; i += chunkSize) {
      const chunk = coreSuburbs.slice(i, i + chunkSize);
      await db
        .insert(schema.factCensusDemographics)
        .values(
          chunk.map((c) => ({
            salCode2021: c.salCode2021,
            usualResidentPop: c.usualResidentPop,
            medianAge: c.medianAge,
            medianTotHhdIncWeekly: c.medianTotHhdIncWeekly,
            medianMortgageRepayMonthly: c.medianMortgageRepayMonthly,
            medianRentWeekly: c.medianRentWeekly,
            avgHouseholdSize: c.avgHouseholdSize,
            pctSeparateHouse: c.pctSeparateHouse,
            pctTownhouse: c.pctTownhouse,
            pctApartment: c.pctApartment,
            pctOwnedOutright: c.pctOwnedOutright,
            pctMortgaged: c.pctMortgaged,
            pctRented: c.pctRented,
          })),
        )
        .onConflictDoNothing();
    }
    console.log(`   ✔️ ${coreSuburbs.length} baris tersimpan di fact_census_demographics.`);

    // -------------------------------------------------------------------------
    // 4. Batch Insert ke fact_seifa_indexes
    // -------------------------------------------------------------------------
    console.log("💾 Menyimpan data ke tabel fact_seifa_indexes...");
    for (let i = 0; i < coreSuburbs.length; i += chunkSize) {
      const chunk = coreSuburbs.slice(i, i + chunkSize);
      await db
        .insert(schema.factSeifaIndexes)
        .values(
          chunk.map((c) => ({
            salCode2021: c.salCode2021,
            irsadScore: c.irsadScore,
            irsadDecile: c.irsadDecile,
            irsdScore: c.irsdScore,
            irsdDecile: c.irsdDecile,
            ierScore: c.ierScore,
            ierDecile: c.ierDecile,
            ieoScore: c.ieoScore,
            ieoDecile: c.ieoDecile,
          })),
        )
        .onConflictDoNothing();
    }
    console.log(`   ✔️ ${coreSuburbs.length} baris tersimpan di fact_seifa_indexes.`);

    // -------------------------------------------------------------------------
    // 5. Ingest Property Sales & Missing Data Flag ('not_published')
    // -------------------------------------------------------------------------
    const salesPath = path.join(process.cwd(), "data/sales/combined_sales_output.csv");
    const matchedSalCodesWithSales = new Set<string>();

    if (fs.existsSync(salesPath)) {
      console.log("🏠 Membaca dan mengharmonisasikan transaksi penjualan properti...");
      const salesContent = fs.readFileSync(salesPath, "utf-8");
      const salesLines = salesContent.split("\n").filter((l) => l.trim().length > 0);

      // Header: suburb,property_type,period_year,gross_yield,median_price,median_rent,sales_volume,price_change_12m_pct,vacancy_rate,data_source,state,suburb_name
      const salesBatch: Array<{
        salCode2021: string;
        propertyType: string;
        periodYear: number;
        grossYield: string | null;
        medianPrice: string | null;
        medianRent: string | null;
        salesVolume: number | null;
        priceChange12mPct: string | null;
        vacancyRate: string | null;
        dataSource: string;
        dataStatus: string;
      }> = [];

      for (let i = 1; i < salesLines.length; i++) {
        const line = salesLines[i];
        if (!line) continue;
        const cols = parseCsvLine(line);
        const state = cols[10]?.trim();
        const rawSuburbName = cols[11]?.trim();
        if (!state || !rawSuburbName) continue;

        const key = `${state}|${rawSuburbName.toLowerCase()}`;
        const salCode2021 = suburbKeyToSalCode.get(key);

        if (salCode2021) {
          matchedSalCodesWithSales.add(salCode2021);

          const medianPriceNum = parseFloat(cols[4] || "0");
          const grossYieldNum = parseFloat(cols[3] || "0");
          const medianRentNum = parseFloat(cols[5] || "0");

          // QC Check: Validasi data harga dan yield
          const isValidPrice = medianPriceNum > 0 && medianPriceNum < 100_000_000;
          const isValidYield = grossYieldNum >= 0 && grossYieldNum <= 30;

          salesBatch.push({
            salCode2021,
            propertyType: cols[1] || "Houses",
            periodYear: parseInt(cols[2] || "2026", 10),
            grossYield: isValidYield && grossYieldNum > 0 ? grossYieldNum.toFixed(2) : null,
            medianPrice: isValidPrice ? medianPriceNum.toFixed(2) : null,
            medianRent: medianRentNum > 0 ? medianRentNum.toFixed(2) : null,
            salesVolume: cols[6] ? parseInt(cols[6], 10) : null,
            priceChange12mPct: cols[7] ? parseFloat(cols[7]).toFixed(2) : null,
            vacancyRate: cols[8] ? parseFloat(cols[8]).toFixed(2) : null,
            dataSource: cols[9] || "MICROBURBS",
            dataStatus: isValidPrice ? "published" : "not_published",
          });
        }
      }

      console.log(`   ✔️ Terpetakan ${salesBatch.length} transaksi penjualan ke 5-digit SAL key.`);

      for (let i = 0; i < salesBatch.length; i += chunkSize) {
        const chunk = salesBatch.slice(i, i + chunkSize);
        await db.insert(schema.factPropertySales).values(chunk).onConflictDoNothing();
      }

      // Penerapan AC-3: Tandai suburb tanpa data transaksi sebagai 'not_published'
      console.log("🚩 Menerapkan flag 'not_published' untuk suburb tanpa transaksi publik...");
      const missingSalesBatch: Array<{
        salCode2021: string;
        propertyType: string;
        periodYear: number;
        grossYield: string | null;
        medianPrice: string | null;
        medianRent: string | null;
        salesVolume: number | null;
        priceChange12mPct: string | null;
        vacancyRate: string | null;
        dataSource: string;
        dataStatus: string;
      }> = [];

      for (const cs of coreSuburbs) {
        if (!matchedSalCodesWithSales.has(cs.salCode2021)) {
          missingSalesBatch.push({
            salCode2021: cs.salCode2021,
            propertyType: "Houses",
            periodYear: 2026,
            grossYield: null,
            medianPrice: null,
            medianRent: null,
            salesVolume: null,
            priceChange12mPct: null,
            vacancyRate: null,
            dataSource: "ABS_CORE_UNPUBLISHED",
            dataStatus: "not_published",
          });
        }
      }

      console.log(`   ✔️ Menambahkan ${missingSalesBatch.length} baris 'not_published' konsisten.`);
      for (let i = 0; i < missingSalesBatch.length; i += chunkSize) {
        const chunk = missingSalesBatch.slice(i, i + chunkSize);
        await db.insert(schema.factPropertySales).values(chunk).onConflictDoNothing();
      }
    }

    // -------------------------------------------------------------------------
    // 6. Ingest Sekolah ACARA
    // -------------------------------------------------------------------------
    const schoolsPath = path.join(process.cwd(), "data/schools/acara_schools_national.csv");
    if (fs.existsSync(schoolsPath)) {
      console.log("🏫 Membaca dan mengharmonisasikan data sekolah ACARA...");
      const schoolsContent = fs.readFileSync(schoolsPath, "utf-8");
      const schoolsLines = schoolsContent.split("\n").filter((l) => l.trim().length > 0);

      // Header: acara_sml_id,school_name,suburb,state,postcode,school_sector,school_type,lga_name,sa2_name,latitude,longitude,icsea_score,icsea_percentile,total_enrolments,top_sea_quarter_pct
      const schoolsBatch: Array<{
        schoolId: string;
        salCode2021: string;
        schoolName: string;
        schoolSector: string | null;
        schoolType: string | null;
        icseaScore: number | null;
        icseaPercentile: number | null;
        totalEnrolments: number | null;
        latitude: string | null;
        longitude: string | null;
      }> = [];

      for (let i = 1; i < schoolsLines.length; i++) {
        const line = schoolsLines[i];
        if (!line) continue;
        const cols = parseCsvLine(line);
        const schoolId = cols[0];
        const schoolName = cols[1];
        const suburb = cols[2];
        const state = cols[3];
        if (!schoolId || !schoolName || !suburb || !state) continue;

        const key = `${state}|${suburb.toLowerCase()}`;
        const salCode2021 = suburbKeyToSalCode.get(key);

        if (salCode2021) {
          schoolsBatch.push({
            schoolId,
            salCode2021,
            schoolName,
            schoolSector: cols[5] || null,
            schoolType: cols[6] || null,
            icseaScore: cols[11] ? Math.round(parseFloat(cols[11])) : null,
            icseaPercentile: cols[12] ? Math.round(parseFloat(cols[12])) : null,
            totalEnrolments: cols[13] ? Math.round(parseFloat(cols[13])) : null,
            latitude: cols[9] ? parseFloat(cols[9]).toFixed(6) : null,
            longitude: cols[10] ? parseFloat(cols[10]).toFixed(6) : null,
          });
        }
      }

      console.log(`   ✔️ Terpetakan ${schoolsBatch.length} sekolah ke 10.381 core suburb.`);
      for (let i = 0; i < schoolsBatch.length; i += chunkSize) {
        const chunk = schoolsBatch.slice(i, i + chunkSize);
        await db.insert(schema.factSchoolsAcara).values(chunk).onConflictDoNothing();
      }
    }

    // -------------------------------------------------------------------------
    // 7. Ingest Statistik Kriminalitas per Suburb
    // -------------------------------------------------------------------------
    const crimePath = path.join(process.cwd(), "data/crime/crime_suburb_financial_year_summary.csv");
    if (fs.existsSync(crimePath)) {
      console.log("🚨 Membaca dan mengharmonisasikan statistik kriminalitas per suburb...");
      const crimeContent = fs.readFileSync(crimePath, "utf-8");
      const crimeLines = crimeContent.split("\n").filter((l) => l.trim().length > 0);

      // Header: state,geo_level,geo_name,postcode,lga_name,financial_year,offence_group,incident_count
      const crimeBatch: Array<{
        salCode2021: string;
        financialYear: string;
        offenceGroup: string;
        incidentCount: number;
        ratePer1kPop: string | null;
        policeAgency: string;
      }> = [];

      for (let i = 1; i < crimeLines.length; i++) {
        const line = crimeLines[i];
        if (!line) continue;
        const cols = parseCsvLine(line);
        const state = cols[0];
        const geoName = cols[2];
        const finYear = cols[5];
        const offence = cols[6];
        const incidents = cols[7] ? parseInt(cols[7], 10) : 0;
        if (!state || !geoName) continue;

        const key = `${state}|${geoName.toLowerCase()}`;
        const salCode2021 = suburbKeyToSalCode.get(key);

        if (salCode2021) {
          const pop = salCodeToPop.get(salCode2021);
          const ratePer1k =
            pop != null && pop > 0
              ? Math.min(9999.99, (incidents / pop) * 1000).toFixed(2)
              : null;

          crimeBatch.push({
            salCode2021,
            financialYear: finYear || "2024-25",
            offenceGroup: offence || "General Offences",
            incidentCount: incidents,
            ratePer1kPop: ratePer1k,
            policeAgency: `${state} Police`,
          });
        }
      }

      console.log(`   ✔️ Terpetakan ${crimeBatch.length} catatan kriminalitas ke 10.381 core suburb.`);
      for (let i = 0; i < crimeBatch.length; i += chunkSize) {
        const chunk = crimeBatch.slice(i, i + chunkSize);
        await db.insert(schema.factCrimeStats).values(chunk).onConflictDoNothing();
      }
    }

    // -------------------------------------------------------------------------
    // 8. Ingest Suku Bunga Makro RBA
    // -------------------------------------------------------------------------
    const rbaPath = path.join(process.cwd(), "data/rba/macro_interest_rates_monthly.csv");
    if (fs.existsSync(rbaPath)) {
      console.log("📈 Menyimpan time-series suku bunga kas RBA...");
      const rbaContent = fs.readFileSync(rbaPath, "utf-8");
      const rbaLines = rbaContent.split("\n").filter((l) => l.trim().length > 0);

      const rbaBatch: Array<{
        yearMonth: string;
        cashRateTarget: string | null;
        mortgageOwnerVariableNew: string | null;
        mortgageOwnerFixedNew: string | null;
        mortgageInvestorVariableNew: string | null;
        bankLendingSpread: string | null;
      }> = [];

      for (let i = 1; i < rbaLines.length; i++) {
        const line = rbaLines[i];
        if (!line) continue;
        const cols = parseCsvLine(line);
        const ym = cols[0];
        if (!ym) continue;

        rbaBatch.push({
          yearMonth: ym,
          cashRateTarget: cols[2] && !isNaN(parseFloat(cols[2])) ? parseFloat(cols[2]).toFixed(2) : null,
          mortgageOwnerVariableNew: cols[4] && !isNaN(parseFloat(cols[4])) ? parseFloat(cols[4]).toFixed(2) : null,
          mortgageOwnerFixedNew: cols[5] && !isNaN(parseFloat(cols[5])) ? parseFloat(cols[5]).toFixed(2) : null,
          mortgageInvestorVariableNew: cols[8] && !isNaN(parseFloat(cols[8])) ? parseFloat(cols[8]).toFixed(2) : null,
          bankLendingSpread: cols[11] && !isNaN(parseFloat(cols[11])) ? parseFloat(cols[11]).toFixed(2) : null,
        });
      }

      if (rbaBatch.length > 0) {
        for (let i = 0; i < rbaBatch.length; i += chunkSize) {
          const chunk = rbaBatch.slice(i, i + chunkSize);
          await db.insert(schema.factMacroCashRate).values(chunk).onConflictDoNothing();
        }
        console.log(`   ✔️ ${rbaBatch.length} periode makro tersimpan di fact_macro_cash_rate.`);
      }
    }

    // -------------------------------------------------------------------------
    // 8. Verifikasi Integritas Relasional & QC Check Otomatis
    // -------------------------------------------------------------------------
    console.log("\n================================================================================");
    console.log("🔍 Pemeriksaan Otomatis Kontrol Kualitas (QC & Integrity Check)");
    console.log("================================================================================");

    const [dimCount] = await db.select({ count: sql<number>`count(*)` }).from(schema.dimSuburb);
    const [demCount] = await db.select({ count: sql<number>`count(*)` }).from(schema.factCensusDemographics);
    const [seifaCount] = await db.select({ count: sql<number>`count(*)` }).from(schema.factSeifaIndexes);
    const [salesCount] = await db.select({ count: sql<number>`count(*)` }).from(schema.factPropertySales);
    const [publishedCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(schema.factPropertySales)
      .where(sql`data_status = 'published'`);
    const [notPublishedCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(schema.factPropertySales)
      .where(sql`data_status = 'not_published'`);

    const [schoolsCount] = await db.select({ count: sql<number>`count(*)` }).from(schema.factSchoolsAcara);
    const [crimeCount] = await db.select({ count: sql<number>`count(*)` }).from(schema.factCrimeStats);
    const [rbaCount] = await db.select({ count: sql<number>`count(*)` }).from(schema.factMacroCashRate);

    console.log(`• Total Dimensi Suburb (dim_suburb)           : ${dimCount?.count} (Target: 10.381)`);
    console.log(`• Sensus Demografi (fact_census_demographics) : ${demCount?.count} (Target: 10.381)`);
    console.log(`• Indeks SEIFA (fact_seifa_indexes)           : ${seifaCount?.count} (Target: 10.381)`);
    console.log(`• Total Penjualan (fact_property_sales)       : ${salesCount?.count}`);
    console.log(`  - Status 'published'                        : ${publishedCount?.count}`);
    console.log(`  - Status 'not_published'                    : ${notPublishedCount?.count}`);
    console.log(`• Sekolah ACARA (fact_schools_acara)          : ${schoolsCount?.count}`);
    console.log(`• Statistik Kriminal (fact_crime_stats)        : ${crimeCount?.count}`);
    console.log(`• Suku Bunga Makro (fact_macro_cash_rate)     : ${rbaCount?.count}`);

    const durationSec = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`\n🎉 Pipeline selesai dengan sukses dalam ${durationSec} detik!`);
  } catch (error) {
    console.error("❌ Pipeline gagal dieksekusi:", error);
    process.exit(1);
  } finally {
    await queryClient.end();
  }
}

main();
