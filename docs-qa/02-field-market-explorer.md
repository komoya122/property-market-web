# Tahap 3: Alur Data per Field — Module Market Explorer & Detail Suburb (`02-field-market-explorer.md`)

**Proyek:** `property-market-web`
**Tanggal Analisis:** 28 Desember 2026

---

## 1. Control Bar & Query Leaderboard (`/market` — `HomeNavbar.tsx`, `useDashboardData.ts`)

| Field / Filter | Tipe | Wajib? | Validasi frontend | Validasi backend | Nama di payload / query | Endpoint API | Tabel.kolom database (dibaca) | Muncul/dipakai di halaman mana | Efek samping | Status | Bukti |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Property Type (`Houses` / `Units`) | Segmented Toggle (`"houses"` \| `"units"`) | Ya (default dari `preferences.defaultPropertyType` / `"houses"`) | Hanya 2 nilai (`houses`, `units`) | Lowercase enum `houses \| units` (`market-explorer.ts:53-62`) | `property_type` | `GET /api/suburbs/leaderboard`, `GET /api/suburbs/states`, `GET /api/suburbs/states/trends`, `GET /api/suburbs/[code]/quick-inspect` | `fact_property_sales.property_type`, `median_price`, `median_rent`, `gross_yield`, `price_change_12m_pct`, `sales_volume`, `vacancy_rate`, `data_status` | `/market`, `/suburbs/[code]` | Mengubah warna tema aksen (`primary` oranye vs `secondary` biru) dan memuat ulang data peta, KPI, serta leaderboard | TERKONFIRMASI | `PropertyTypeToggle.tsx:20-35`, `useDashboardState.ts:34-43`, `useDashboardData.ts:150-163`, `market-explorer.ts:53-62` |
| State Filter | Dropdown (`All Australia`, `NSW`, `VIC`, `QLD`, `WA`, `SA`, `TAS`, `ACT`, `NT`) | Tidak | Pilihan tetap 9 opsi (`StateFilterDropdown.tsx:12-14`) | Uppercase; `"ALL"` / `"ALL AUSTRALIA"` -> `undefined`, selain itu enum 8 state (`market-explorer.ts:38-51`) | `state` | `GET /api/suburbs/leaderboard` | `dim_suburb.state_code`, `dim_suburb.state_name` | `/market`, `/suburbs/[code]` | Mengubah tampilan Peta Nasional <-> State Choropleth, menyinkronkan `qualityFilters.state`, dan mereset pilihan suburb | TERKONFIRMASI | `StateFilterDropdown.tsx:12-153`, `useDashboardState.ts:57-70`, `useDashboardData.ts:157-159` |
| Year Filter | Dropdown (`2021`–`2026`) | Tidak | Diambil dari `GET /api/suburbs/years` (`2021–2026`, default terbaru `"2026"`) | Integer `2021..2026` (`market-explorer.ts:81-89`) | `year` | `GET /api/suburbs/leaderboard`, `GET /api/suburbs/states`, `GET /api/suburbs/[code]/quick-inspect` | `fact_property_sales.period_year` | `/market`, `/suburbs/[code]` | Jika `/api/suburbs/years` gagal DB, API tetap return `200` dengan fallback array `[2026..2021]` (`years/route.ts:28-32`) | TERKONFIRMASI | `YearFilterDropdown.tsx`, `useDashboardData.ts:120-137`, `years/route.ts:28-32` |
| Search Suburb (`SuburbSearchBox`) | Text input + Autocomplete | Tidak | Bebas | `q` trimmed max 100 char; `limit` 1..20 (`market-explorer.ts:270-291`) | `q`, `limit` (saat autocomplete); filter klien `searchQuery` di tabel | `GET /api/suburbs/autocomplete` | `dim_suburb.suburb_name`, `dim_suburb.postcode`, `dim_suburb.state_code`, `dim_suburb.centroid_lat`, `dim_suburb.centroid_lon` | `HomeNavbar` di semua halaman app | Memilih saran di `/market` memindahkan peta ke state suburb tsb, memilih suburb, dan menyetel `isDrawerOpen=true` | TERKONFIRMASI | `SuburbSearchBox.tsx`, `useDashboardState.ts:175-224`, `autocomplete/route.ts:16-39` |

---

## 2. Popover Filter Quality & Risk (`/market` — `FilterQualityRisk.tsx` & `useDashboardData.ts`)

| Field | Tipe | Wajib? | Validasi frontend | Validasi backend (`leaderboardQuerySchema`) | Nama di payload | Endpoint API | Tabel.kolom database | Muncul/dipakai di halaman mana | Efek samping | Status | Bukti |
|---|---|---|---|---|---|---|---|---|---|---|---|
| State | Searchable Dropdown | Tidak | Daftar 8 state + `All Australia` | Enum 8 state (`market-explorer.ts:38-51`) | *Tidak dikirim ke API oleh `/market`* (diterapkan di klien; kecuali memicu `onStateSelect`) | *Diproses di klien* | `dim_suburb.state_code` | Popover `FilterQualityRisk` di `/market` | Jika berbeda dengan `selectedState`, memanggil `onStateSelect(next.state)` | TERKONFIRMASI | `FilterQualityRisk.tsx:319-340`, `SuburbLeaderboard.tsx:611-617` |
| Suburb (Multi-select) | Searchable Multi-Select (`string[]`) | Tidak | Daftar nama suburb dari state terpilih | `suburbs`: max 50 item, masing-masing max 100 char (`market-explorer.ts:122-146`) | *Tidak dikirim ke API oleh `/market`* (filter klien) | *Diproses di klien* | `dim_suburb.suburb_name` | Popover `FilterQualityRisk` di `/market` | **CATATAN:** `filterQualitySuburbs()` di `useDashboardData.ts:43-65` memeriksa `observedOnly`, `minimumInputs`, `maximumMedianPrice`, dan `minimumSeifaDecile`, sementara multi-select `suburbs` ada di `FilterQualityRisk` | DUGAAN / TERKONFIRMASI | `FilterQualityRisk.tsx:343-373`, `useDashboardData.ts:43-65` |
| Max Median Price | Range Slider (`number`) | Tidak (default `5.0`) | `min=0.5`, `max=5.0`, `step=0.1` (`$M`) | `max_price`: `>0` s.d. `100_000_000` (nilai `<=50` dikali `1_000_000`) (`market-explorer.ts:193-206`) | *Tidak dikirim ke API oleh `/market`*; difilter di klien (`item.medianPrice > max * 1_000_000`) | *Diproses di klien* | `fact_property_sales.median_price` | Popover `FilterQualityRisk` di `/market` | **KETIDAKSESUAIAN:** Backend mendukung `max_price` hingga 100M, namun slider UI dibatasi `0.5–5.0`M dan dieksekusi di browser setelah `limit=10000` | TERKONFIRMASI | `FilterQualityRisk.tsx:464-476`, `useDashboardData.ts:55-58, 152` |
| IRSAD (Min SEIFA Decile) | Range Slider (`number`) | Tidak (default `1`) | `min=1`, `max=10`, `step=1` | `min_seifa`: integer `1..10` (`market-explorer.ts:207-215`) | *Tidak dikirim ke API oleh `/market`*; difilter di klien | *Diproses di klien* | `fact_seifa_indexes.irsad_decile` | Popover `FilterQualityRisk` di `/market` | Menyaring suburb pada peta & leaderboard berdasarkan decile IRSAD | TERKONFIRMASI | `FilterQualityRisk.tsx:517-529`, `useDashboardData.ts:60-63` |
| `observed_only` & `min_inputs` | Filter flag di state `QualityFilters` | Tidak | Default `false` & `0` | `observed_only` boolean, `min_inputs` integer `0..5` (`market-explorer.ts:216-225`) | *Tidak dikirim ke API oleh `/market`* | *Diproses di klien* | `fact_property_sales.data_status` (`<> 'not_published'`), kelengkapan 5 metrik | `useDashboardData.ts:30-53` | Menyembunyikan suburb berstatus `not_published` bila aktif | TERKONFIRMASI | `FilterQualityRisk.tsx:16-25`, `useDashboardData.ts:30-53` |

---

## 3. Parameter Rute Detail Suburb (`/suburbs/[code]` -> `GET /api/suburbs/[code]/quick-inspect`)

| Field / Param | Tipe | Wajib? | Validasi frontend | Validasi backend | Nama di payload / URL | Endpoint API | Tabel.kolom database (dibaca) | Muncul/dipakai di halaman mana | Efek samping | Status | Bukti |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `code` (SAL Code 2021) | String (`5` digit) | Ya | Diambil dari route param `[code]` | Regex `/^\d{5}$/` (`market-explorer.ts:253-256`) | Path param `[code]` | `GET /api/suburbs/[code]/quick-inspect` | `dim_suburb.*`, `geo_suburb_polygon.*`, `fact_property_sales.*`, `fact_seifa_indexes.*`, `fact_census_demographics.*`, `fact_schools_acara.*`, `fact_crime_stats.*` | `/suburbs/[code]` (seluruh kartu Overview, Trend, Yield, Forecast, People, SEIFA, Schools, Crime) | **CATATAN:** `geo_suburb_polygon` di-query (`analytics.ts:728-732`) tetapi belum pernah diisi oleh seeder/ingest pipeline (`topojsonLoader.ts` memakai file statis `public/data/geo/`) | TERKONFIRMASI | `suburbs/[code]/page.tsx:18-28`, `quick-inspect/route.ts:21-28`, `analytics.ts:712-795` |

---

## 4. Query `SELECT` Verifikasi Database (Lokal / Staging)

```sql
-- Cek data suburb, harga properti, SEIFA, demografi, sekolah, dan kriminalitas untuk satu suburb
SELECT d.sal_code_2021, d.suburb_name, d.state_code, d.postcode,
       s.property_type, s.period_year, s.median_price, s.gross_yield, s.price_change_12m_pct, s.data_status,
       sf.irsad_decile, cd.usual_resident_pop, cd.median_age
FROM dim_suburb d
LEFT JOIN fact_property_sales s ON s.sal_code_2021 = d.sal_code_2021 AND s.period_year = 2026
LEFT JOIN fact_seifa_indexes sf ON sf.sal_code_2021 = d.sal_code_2021
LEFT JOIN fact_census_demographics cd ON cd.sal_code_2021 = d.sal_code_2021
WHERE d.sal_code_2021 = '13156';
```
