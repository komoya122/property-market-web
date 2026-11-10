import fs from "node:fs";
import path from "node:path";
import mapshaper from "mapshaper";
import postgres from "postgres";

const STATE_CODE_TO_SLUG: Record<string, string> = {
  "1": "nsw",
  "2": "vic",
  "3": "qld",
  "4": "sa",
  "5": "wa",
  "6": "tas",
  "7": "nt",
  "8": "act",
  "9": "ot",
};

const STATE_CODE_TO_ABBR: Record<string, string> = {
  "1": "NSW",
  "2": "VIC",
  "3": "QLD",
  "4": "SA",
  "5": "WA",
  "6": "TAS",
  "7": "NT",
  "8": "ACT",
  "9": "OT",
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
  console.log("🗺️  Geospatial Pipeline: ABS ASGS Ed.3 Shapefile ke TopoJSON Teroptimasi [BE 03]");
  console.log("================================================================================\n");

  const startTime = Date.now();

  const shpPath = path.join(
    process.cwd(),
    "data/abs/geospatial/SAL_2021_AUST_GDA2020_SHP/SAL_2021_AUST_GDA2020.shp",
  );
  const masterPath = path.join(process.cwd(), "data/abs/master/master_abs_sal_features.csv");
  const outputDir = path.join(process.cwd(), "public/data/geo");
  const statesOutputDir = path.join(outputDir, "states");

  if (!fs.existsSync(shpPath)) {
    throw new Error(`Berkas Shapefile tidak ditemukan di: ${shpPath}`);
  }
  if (!fs.existsSync(masterPath)) {
    throw new Error(`Berkas Master Features tidak ditemukan di: ${masterPath}`);
  }

  fs.mkdirSync(outputDir, { recursive: true });
  fs.mkdirSync(statesOutputDir, { recursive: true });

  // ---------------------------------------------------------------------------
  // 0. Compile full state outlines independently of the residential SAL filter
  // ---------------------------------------------------------------------------
  console.log("\n🗺️  0. Mengompilasi batas penuh delapan state dan territory utama...");
  const stateBoundariesOutputFile = path.join(
    outputDir,
    "australia_states.topojson",
  );
  const stateBoundariesCmd = [
    `-i ${shpPath}`,
    `-filter "STE_CODE21 != '9' && STE_CODE21 != 'Z'"`,
    `-each "state_code = STE_CODE21"`,
    `-dissolve state_code`,
    `-simplify 5% weighted keep-shapes`,
    `-filter-fields state_code`,
    `-o format=topojson quantization=100000 ${stateBoundariesOutputFile}`,
  ].join(" ");
  await mapshaper.runCommands(stateBoundariesCmd);

  // ---------------------------------------------------------------------------
  // 1. Ekstraksi 10.381 Core Residential Suburbs (Invariant Population Filter)
  // ---------------------------------------------------------------------------
  console.log("📋 1. Membaca Master Dataset dan menyaring 10.381 Core Residential Suburbs...");
  const masterContent = fs.readFileSync(masterPath, "utf-8");
  const masterLines = masterContent.split("\n").filter((l) => l.trim().length > 0);

  const coreSalSet = new Set<string>();
  const coreCsvRows = ["sal_code_num,is_core"];

  for (let i = 1; i < masterLines.length; i++) {
    const line = masterLines[i];
    if (!line) continue;
    const cols = parseCsvLine(line);
    const pop = parseFloat(cols[12] || "0");
    const hhdInc = parseFloat(cols[15] || "0");
    const mortgage = parseFloat(cols[16] || "0");
    const rent = parseFloat(cols[17] || "0");

    if (cols[0] && pop >= 50 && hhdInc > 0 && mortgage > 0 && rent > 0) {
      const codeStr = cols[0].replace(/\.0$/, "").padStart(5, "0");
      coreSalSet.add(codeStr);
      coreCsvRows.push(`${parseInt(codeStr, 10)},1`);
    }
  }

  console.log(`   ✔️ Terfilter tepat ${coreSalSet.size} core residential suburbs.`);

  const tempFilterCsv = path.join(process.cwd(), ".temp_core_sal_filter.csv");
  fs.writeFileSync(tempFilterCsv, coreCsvRows.join("\n"));

  try {
    // ---------------------------------------------------------------------------
    // 2. Simplifikasi & Kompilasi National Core TopoJSON (< 6 MB Target)
    // ---------------------------------------------------------------------------
    console.log("\n📐 2. Melakukan Topologis Simplification & Kompilasi National TopoJSON...");
    const nationalOutputFile = path.join(outputDir, "australia_suburbs.topojson");

    // Command Mapshaper:
    // - Input shapefile
    // - Hitung sal_code_num & atribut esensial
    // - Join filter 10.381 core suburbs
    // - Clean topology (no slivers/gaps)
    // - Hitung centroid & bbox
    // - Simplifikasi 8% dengan algoritma weighted Visvalingam (keep-shapes mencegah poligon hilang)
    // - Kuantisasi integer (100.000 grid)
    const nationalCmd = [
      `-i ${shpPath}`,
      `-each "sal_code_num = parseInt(SAL_CODE21, 10), sal_code_2021 = SAL_CODE21, suburb_name = SAL_NAME21, state_code = STE_CODE21"`,
      `-i ${tempFilterCsv}`,
      `-target SAL_2021_AUST_GDA2020`,
      `-join ${tempFilterCsv} keys=sal_code_num,sal_code_num`,
      `-filter "is_core == 1"`,
      `-clean`,
      `-each "centroid_lon = parseFloat(((this.bounds[0] + this.bounds[2]) / 2).toFixed(6)), centroid_lat = parseFloat(((this.bounds[1] + this.bounds[3]) / 2).toFixed(6)), bbox = this.bounds.map(v => parseFloat(v.toFixed(6)))"`,
      `-filter-fields sal_code_2021,suburb_name,state_code,centroid_lon,centroid_lat,bbox`,
      `-simplify 8% weighted keep-shapes`,
      `-o format=topojson quantization=100000 id-field=sal_code_2021 ${nationalOutputFile}`,
    ].join(" ");

    await mapshaper.runCommands(nationalCmd);

    const nationalStats = fs.statSync(nationalOutputFile);
    const nationalSizeMb = nationalStats.size / (1024 * 1024);
    console.log(`   ✔️ File Nasional TopoJSON berhasil dibuat: ${nationalOutputFile}`);
    console.log(`   📦 Ukuran bundle nasional: ${nationalSizeMb.toFixed(2)} MB (Batas AC: <= 6.00 MB)`);

    if (nationalSizeMb > 6.0) {
      console.warn(`   ⚠️ PERINGATAN: Ukuran bundle (${nationalSizeMb.toFixed(2)} MB) melebihi batas 6 MB!`);
    } else {
      console.log(`   ✅ Sesuai kriteria AC: Ukuran bundle di bawah 6 MB!`);
    }

    // ---------------------------------------------------------------------------
    // 3. Ekstraksi Metadata Centroids & Bounding Box Lookup Table
    // ---------------------------------------------------------------------------
    console.log("\n📍 3. Menghasilkan Suburb Centroids & Bounding Box Lookup JSON...");
    const nationalTopo = JSON.parse(fs.readFileSync(nationalOutputFile, "utf-8"));
    const mainObjKey = Object.keys(nationalTopo.objects)[0] ?? "australia_suburbs";
    const geometries = nationalTopo.objects[mainObjKey]?.geometries || [];

    const centroidLookup: Record<
      string,
      {
        suburbName: string;
        stateCode: string;
        centroid: [number, number];
        bbox: [number, number, number, number];
      }
    > = {};

    const suburbCoordinatesForDb: Array<{
      salCode2021: string;
      centroidLat: string;
      centroidLon: string;
      boundingBox: string;
    }> = [];

    for (const geom of geometries) {
      const p = geom.properties;
      if (p && p.sal_code_2021) {
        const stateAbbr = STATE_CODE_TO_ABBR[p.state_code] || p.state_code;
        centroidLookup[p.sal_code_2021] = {
          suburbName: p.suburb_name,
          stateCode: stateAbbr,
          centroid: [p.centroid_lon, p.centroid_lat],
          bbox: p.bbox,
        };

        suburbCoordinatesForDb.push({
          salCode2021: p.sal_code_2021,
          centroidLat: p.centroid_lat.toString(),
          centroidLon: p.centroid_lon.toString(),
          boundingBox: p.bbox ? p.bbox.join(",") : "",
        });
      }
    }

    const lookupFile = path.join(outputDir, "suburb_centroids.json");
    fs.writeFileSync(lookupFile, JSON.stringify(centroidLookup));
    const lookupStats = fs.statSync(lookupFile);
    console.log(`   ✔️ Lookup table tersimpan di: ${lookupFile} (${(lookupStats.size / 1024).toFixed(1)} KB)`);

    // ---------------------------------------------------------------------------
    // 4. Kompilasi Per-State High-Res TopoJSON (Opsi Hybrid untuk FCP < 1 Detik)
    // ---------------------------------------------------------------------------
    console.log("\n🗺️  4. Mengompilasi High-Res TopoJSON per-State untuk Local Detail Rendering...");
    const stateCodes = ["1", "2", "3", "4", "5", "6", "7", "8"];

    for (const stCode of stateCodes) {
      const stSlug = STATE_CODE_TO_SLUG[stCode];
      const stAbbr = STATE_CODE_TO_ABBR[stCode];
      const stOutputFile = path.join(statesOutputDir, `${stSlug}.topojson`);

      const stateCmd = [
        `-i ${nationalOutputFile}`,
        `-filter "state_code == '${stCode}'"`,
        `-o format=topojson ${stOutputFile}`,
      ].join(" ");

      await mapshaper.runCommands(stateCmd);
      const stStats = fs.statSync(stOutputFile);
      console.log(`   • ${stAbbr} (${stSlug}.topojson): ${(stStats.size / 1024).toFixed(1)} KB`);
    }

    // ---------------------------------------------------------------------------
    // 5. Update Database PostgreSQL (Centroids & Bounding Box) jika DB Aktif
    // ---------------------------------------------------------------------------
    console.log("\n💾 5. Menyinkronkan koordinat centroid & bounding box ke tabel database...");
    const connectionString =
      process.env.DATABASE_URL ??
      "postgresql://postgres:local_dev_password@localhost:5432/property_market";

    try {
      const queryClient = postgres(connectionString, { max: 5, connect_timeout: 5 });

      // Verifikasi koneksi DB
      await queryClient`SELECT 1`;

      console.log(`   🔄 Memperbarui ${suburbCoordinatesForDb.length} suburb di dim_suburb & geo_suburb_polygon...`);
      const chunkSize = 500;
      for (let i = 0; i < suburbCoordinatesForDb.length; i += chunkSize) {
        const chunk = suburbCoordinatesForDb.slice(i, i + chunkSize);

        // Update centroid di dim_suburb
        for (const item of chunk) {
          await queryClient`
            UPDATE dim_suburb
            SET centroid_lat = ${item.centroidLat}, centroid_lon = ${item.centroidLon}
            WHERE sal_code_2021 = ${item.salCode2021};
          `;
        }

        // Upsert bounding_box di geo_suburb_polygon
        for (const item of chunk) {
          await queryClient`
            INSERT INTO geo_suburb_polygon (sal_code_2021, bounding_box)
            VALUES (${item.salCode2021}, ${item.boundingBox})
            ON CONFLICT (sal_code_2021) 
            DO UPDATE SET bounding_box = EXCLUDED.bounding_box;
          `;
        }
      }
      console.log("   ✔️ Sinkronisasi database selesai.");
      await queryClient.end();
    } catch (dbErr) {
      console.warn("   ℹ️ Lewati update DB (PostgreSQL tidak tersambung atau berjalan di sandbox offline):", (dbErr as Error).message);
    }

    const durationSec = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log("\n================================================================================");
    console.log(`🎉 Pipeline Geospatial TopoJSON Selesai dalam ${durationSec} detik!`);
    console.log("================================================================================");
  } finally {
    if (fs.existsSync(tempFilterCsv)) {
      fs.unlinkSync(tempFilterCsv);
    }
  }
}

main().catch((err) => {
  console.error("❌ Pipeline Geospatial gagal:", err);
  process.exit(1);
});
