import fs from "node:fs";
import path from "node:path";
import { describe, it, expect } from "vitest";

describe("Geospatial Pipeline & TopoJSON Simplification [BE 03]", () => {
  const geoDir = path.join(process.cwd(), "public/data/geo");
  const nationalFile = path.join(geoDir, "australia_suburbs.topojson");
  const lookupFile = path.join(geoDir, "suburb_centroids.json");
  const statesDir = path.join(geoDir, "states");

  it("AC-1: File poligon batas nasional harus ada dan ukuran bundle <= 6.0 MB", () => {
    expect(fs.existsSync(nationalFile)).toBe(true);
    const stats = fs.statSync(nationalFile);
    const sizeMb = stats.size / (1024 * 1024);

    expect(sizeMb).toBeLessThanOrEqual(6.0);
    expect(sizeMb).toBeGreaterThan(1.0);
  });

  it("AC-2: Validitas topologi TopoJSON terpadu (memiliki objects, arcs, transform)", () => {
    const rawContent = fs.readFileSync(nationalFile, "utf-8");
    const topo = JSON.parse(rawContent);

    expect(topo.type).toBe("Topology");
    expect(topo.objects).toBeDefined();
    expect(topo.arcs).toBeInstanceOf(Array);
    expect(topo.arcs.length).toBeGreaterThan(1000);
    expect(topo.transform).toBeDefined(); // Integer quantization transform
  });

  it("AC-3: Setiap entitas poligon membawa properti sal_code_2021, suburb_name, centroid, dan bbox", () => {
    const rawContent = fs.readFileSync(nationalFile, "utf-8");
    const topo = JSON.parse(rawContent);
    const objKey = Object.keys(topo.objects)[0] ?? "australia_suburbs";
    const geometries = topo.objects[objKey]?.geometries;

    expect(geometries).toBeInstanceOf(Array);
    // Tepat 10.381 core residential suburbs
    expect(geometries.length).toBe(10381);

    // Verifikasi sampel geometri
    const sample = geometries[0];
    expect(sample).toBeDefined();
    expect(sample.properties).toBeDefined();
    expect(sample.properties.sal_code_2021).toBeDefined();
    expect(sample.properties.sal_code_2021).toMatch(/^\d{5}$/);
    expect(sample.properties.centroid_lon).toBeDefined();
    expect(sample.properties.centroid_lat).toBeDefined();
    expect(sample.properties.bbox).toBeInstanceOf(Array);
    expect(sample.properties.bbox.length).toBe(4);
  });

  it("AC-4: Suburb centroid & bbox lookup table (suburb_centroids.json) tersedia untuk instant camera fly-to", () => {
    expect(fs.existsSync(lookupFile)).toBe(true);
    const rawLookup = fs.readFileSync(lookupFile, "utf-8");
    const lookup = JSON.parse(rawLookup);

    const keys = Object.keys(lookup);
    expect(keys.length).toBe(10381);

    // Verifikasi sampel (Parramatta SAL: 13167)
    const parra = lookup["13167"];
    expect(parra).toBeDefined();
    expect(parra.suburbName).toBe("Parramatta");
    expect(parra.stateCode).toBe("NSW");
    expect(parra.centroid).toHaveLength(2);
    // Longitude Australia ~110-160, Latitude ~-45 sampai -9
    expect(parra.centroid[0]).toBeGreaterThan(150);
    expect(parra.centroid[0]).toBeLessThan(152);
    expect(parra.centroid[1]).toBeLessThan(-33);
    expect(parra.centroid[1]).toBeGreaterThan(-34);
    expect(parra.bbox).toHaveLength(4);
  });

  it("Hybrid Strategy: TopoJSON per-state tersedia untuk local drill-down rendering", () => {
    const expectedStates = ["nsw", "vic", "qld", "wa", "sa", "tas", "act", "nt"];

    for (const st of expectedStates) {
      const stateFile = path.join(statesDir, `${st}.topojson`);
      expect(fs.existsSync(stateFile)).toBe(true);

      const stats = fs.statSync(stateFile);
      // Setiap state berukuran ringkas (< 2.5 MB)
      const sizeMb = stats.size / (1024 * 1024);
      expect(sizeMb).toBeLessThan(2.5);

      const stateTopo = JSON.parse(fs.readFileSync(stateFile, "utf-8"));
      expect(stateTopo.type).toBe("Topology");
    }
  });
});
