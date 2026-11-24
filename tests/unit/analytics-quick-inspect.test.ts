import { describe, it, expect } from "vitest";
import { getQuickInspect } from "@/lib/db/queries/analytics";

describe("Analytics Engine - Quick-Inspect", () => {
  it("harus mengembalikan profil terpadu untuk suburb yang ada di database", async () => {
    // Kode SAL Parramatta: 13167 (ABS SAL 2021)
    const res = await getQuickInspect("13167");

    expect(res).not.toBeNull();
    if (res) {
      // 1. Identitas Geografis
      expect(res.identity.salCode2021).toBe("13167");
      expect(res.identity.suburbName).toBe("Parramatta");
      expect(res.identity.stateCode).toBe("NSW");
      expect(res.identity.postcode).toBe("2150");

      // 2. Profil Pasar
      expect(res.marketProfile.medianPrice).toBeGreaterThan(0);
      expect(res.marketProfile.dataStatus).toBe("published");

      // 3. Sensus Demografi
      expect(res.demographics).not.toBeNull();
      if (res.demographics) {
        expect(res.demographics.usualResidentPop).toBeGreaterThan(0);
        expect(res.demographics.medianAge).toBeGreaterThan(0);
      }

      // 4. Sekolah ACARA & Nearest Elite School
      expect(res.schools.totalSchools).toBeGreaterThanOrEqual(0);
      expect(res.schools).toHaveProperty("nearestEliteSchool");

      // 5. Normalisasi Crime & Kualitas Data
      if (res.crime && res.crime.ratePer1kPop != null) {
        expect(res.crime.ratePer100kPop).toBeCloseTo(
          res.crime.ratePer1kPop * 100,
          1,
        );
      }
      expect(res.dataQuality).toBeDefined();
      expect(res.dataQuality?.label).toBe("Lengkap");

      // 6. Statutory Disclaimer
      expect(res.disclaimer).toContain(
        "does not constitute an official property valuation",
      );
    }
  });

  it("harus mengembalikan null untuk kode suburb yang tidak terdaftar", async () => {
    const res = await getQuickInspect("99999");
    expect(res).toBeNull();
  });

  it("harus menangani status 'not_published' dengan skema yang konsisten tanpa null reference error (AC-4)", async () => {
    // Blair Athol NSW (10399) yang berstatus 'not_published' pada sales data
    const res = await getQuickInspect("10399");

    expect(res).not.toBeNull();
    if (res) {
      expect(res.identity.salCode2021).toBe("10399");
      expect(res.identity.suburbName).toBe("Blair Athol (NSW)");
      // Memastikan skema tetap konsisten dan tidak crash
      expect(res.marketProfile.dataStatus).toBe("not_published");
      expect(res.marketProfile.medianPrice).toBeNull();
      expect(res.marketProfile.grossYield).toBeNull();
      expect(res.dataQuality?.level).toBe("limited");
      expect(res.dataQuality?.label).toBe("Terbatas");
      expect(res.disclaimer).toBeDefined();
    }
  });
});
