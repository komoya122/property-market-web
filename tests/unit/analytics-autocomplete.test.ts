import { describe, it, expect } from "vitest";
import { searchSuburbsAutocomplete } from "@/lib/db/queries/analytics";

describe("Analytics Engine - Autocomplete Search", () => {
  it("harus menemukan suburb berdasarkan query nama suburb", async () => {
    const results = await searchSuburbsAutocomplete("Rich");

    expect(results).toBeInstanceOf(Array);
    expect(results.length).toBeGreaterThan(0);
    expect(results.some((r) => r.suburbName.toLowerCase().includes("rich"))).toBe(true);
  });

  it("harus menemukan suburb berdasarkan postcode", async () => {
    const results = await searchSuburbsAutocomplete("2150");

    expect(results).toBeInstanceOf(Array);
    expect(results.length).toBeGreaterThan(0);
    expect(results[0]?.postcode).toBe("2150");
  });

  it("harus merespons dengan cepat di bawah batas benchmark 100ms (AC-3)", async () => {
    const start = performance.now();
    await searchSuburbsAutocomplete("Parra");
    const duration = performance.now() - start;

    expect(duration).toBeLessThan(100);
  });

  it("harus mengembalikan array kosong untuk input kosong", async () => {
    const results = await searchSuburbsAutocomplete("   ");
    expect(results).toEqual([]);
  });
});
