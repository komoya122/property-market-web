# Geospatial Pipeline & TopoJSON Polygon Simplification [BE 03]

Dokumentasi arsitektur, simplifikasi topologis, dan delivery aset geospasial untuk **Property Market App (Milestone 1)**. Pipeline ini bertanggung jawab memproses boundary batas suburb resmi ABS ASGS Edition 3 (137 MB Shapefile) menjadi aset TopoJSON berkinerja tinggi dengan ukuran bundle nasional di bawah **6 MB** untuk pemuatan web map sub-2.5 detik.

---

## 1. Arsitektur & Strategi Delivery Geospasial

Peta web membutuhkan waktu muat First Contentful Paint (FCP) yang sangat cepat tanpa lag peramban (*zero rendering freeze*). Untuk itu, pipeline menerapkan pendekatan **Hierarchical Hybrid Strategy**:

```mermaid
flowchart TD
    A["Raw ABS Shapefile (137 MB)<br/>15.353 Poligon SAL"] --> B["1. Proyeksi WGS84 (EPSG:4326) & Clean Topology"]
    B --> C["2. Invariant Filter: 10.381 Core Residential Suburbs"]
    C --> D["3. Perhitungan Bounding Box & Centroid Tiap Suburb"]
    D --> E["4. Topological Simplification (Weighted Visvalingam 8%)"]
    E --> F["5. Integer Quantization Grid (100.000)"]
    F --> G["National Bundle: public/data/geo/australia_suburbs.topojson (5.54 MB)"]
    F --> H["Per-State High-Res: public/data/geo/states/*.topojson (40 KB - 1.9 MB)"]
    D --> I["Centroid Lookup: public/data/geo/suburb_centroids.json (1.4 MB)"]
```

### Format Aset yang Dihasilkan:
1. **`public/data/geo/australia_suburbs.topojson` (5.54 MB)**
   - Berisi **10.381 core residential suburbs** nasional.
   - Menggunakan integer quantization (`100.000`) dan shared arcs untuk mengeliminasi redundansi perbatasan.
   - Ukuran saat ditransfer melalui jaringan web dengan kompresi Gzip/Brotli menjadi **~1.3 MB**.
2. **`public/data/geo/states/{state}.topojson` (43 KB s/d 1.99 MB)**
   - TopoJSON per negara bagian (`nsw`, `vic`, `qld`, `wa`, `sa`, `tas`, `act`, `nt`).
   - Memungkinkan frontend memuat hanya state yang sedang aktif dipilih pengguna untuk FCP instan (< 1 detik).
3. **`public/data/geo/suburb_centroids.json` (1.4 MB)**
   - Tabel referensi cepat koordinat centroid `[lon, lat]` dan bounding box `[minLon, minLat, maxLon, maxLat]`.
   - Memungkinkan peta melakukan fungsi *camera fly-to* atau *fitBounds* secara instan tanpa menunggu seluruh poligon di-parse.

---

## 2. Jaminan Kualitas Topologi (No Gaps, No Slivers) - AC-2

Tidak seperti simplifikasi GeoJSON konvensional yang memproses setiap poligon secara terpisah dan menimbulkan celah (*slivers*) atau garis tumpang tindih (*overlaps*), `mapshaper` memproses topologi secara utuh:
- Setiap segmen garis batas antar dua suburb tetangga disimpan sebagai satu *arc* bersama.
- Saat arc disederhanakan, perbatasan kedua suburb tetap melekat rapat (*tight mesh guarantee*).

---

## 3. Data Dictionary Properti Poligon - AC-3

Setiap entitas poligon dalam TopoJSON membawa properti minimum yang esensial:

| Properti | Tipe | Deskripsi | Contoh |
| :--- | :--- | :--- | :--- |
| `sal_code_2021` | `string(5)` | Kunci primer relasional ABS SAL ASGS Edition 3 | `"13167"` (Parramatta) |
| `suburb_name` | `string` | Nama resmi suburb | `"Parramatta"` |
| `state_code` | `string` | Kode numerik negara bagian ABS | `"1"` (NSW) |
| `centroid_lon` | `number` | Bujur centroid poligon | `151.0011` |
| `centroid_lat` | `number` | Lintang centroid poligon | `-33.8150` |
| `bbox` | `number[4]` | Bounding box `[minX, minY, maxX, maxY]` | `[150.98, -33.83, 151.02, -33.81]` |

---

## 4. Cara Menjalankan Pipeline & Pengujian

### Menjalankan Generasi TopoJSON:
```bash
pnpm geo:build
```
Skrip ini akan:
1. Membaca Master Dataset dan menyaring 10.381 core suburbs.
2. Menyederhanakan poligon ASGS Ed.3 Shapefile ke TopoJSON nasional (< 6 MB).
3. Membagi TopoJSON per-state ke `public/data/geo/states/`.
4. Menghasilkan `suburb_centroids.json`.
5. Menyinkronkan koordinat centroid dan bounding box ke tabel database `dim_suburb` dan `geo_suburb_polygon`.

### Menjalankan Automated Unit Tests:
```bash
./node_modules/.bin/vitest run tests/unit/geospatial-topojson.test.ts
```

