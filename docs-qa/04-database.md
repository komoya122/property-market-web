# Pemetaan Database, Relasi Tabel & ERD (`04-database.md`)

**Proyek:** `property-market-web`
**Engine:** PostgreSQL 16 + PostGIS 3.5 (`docker-compose.yml:4`), diakses melalui Drizzle ORM (`src/lib/db/client.ts`)
**Sumber Skema:** `src/lib/db/schema.ts` (199 baris), `drizzle/0000_initial_schema.sql`, `drizzle/0001_add_app_users_sessions_watchlist.sql`

---

## 1. Daftar Tabel & Skema

### A. Schema `app` (Auth, Profil, Sesi & Watchlist)

| Tabel | Primary Key | Kolom Penting | Unique / Index | Status | Bukti |
|---|---|---|---|---|---|
| `app.users` | `id` (`uuid`, default `gen_random_uuid()`) | `username` (`varchar(50)`), `email` (`varchar(255)`), `name` (`varchar(100)`), `password_hash` (`text`), `role` (`varchar(20)` default `'user'`), `is_active` (`boolean` default `true`), `created_at`, `updated_at` | `UNIQUE(username)`, `UNIQUE(email)` | TERKONFIRMASI | `schema.ts:24-34`, `0001_*.sql:17-29` |
| `app.sessions` | `id` (`uuid`, default `gen_random_uuid()`) | `user_id` (`uuid`), `token_hash` (`varchar(64)`), `user_agent` (`varchar(255)`), `ip_address` (`varchar(45)`), `expires_at` (`timestamptz`), `created_at` | `UNIQUE(token_hash)`, `idx_app_sessions_user_id`, `idx_app_sessions_expires_at` | TERKONFIRMASI | `schema.ts:36-53`, `0001_*.sql:8-16, 42-43` |
| `app.preferences` | `user_id` (`uuid`, PK sekaligus FK) | `default_state` (`varchar(3)`, nullable), `default_property_type` (`varchar(10)` default `'houses'`), `theme` (`varchar(10)` default `'light'`), `updated_at` | PK `user_id` (1-to-1 ke `app.users`) | TERKONFIRMASI | `schema.ts:55-64`, `0001_*.sql:1-6` |
| `app.watchlist_suburbs` | `id` (`bigint` identity) | `user_id` (`uuid`), `sal_code_2021` (`varchar(5)`), `notes` (`text`, nullable), `created_at` | `UNIQUE(user_id, sal_code_2021)` (`uq_app_watchlist_user_sal`), `idx_app_watchlist_user_id` | TERKONFIRMASI | `schema.ts:182-199`, `0001_*.sql:31-36, 44-45` |

### B. Schema `public` (Dimensi, Spasial & Fakta Analitik Pasar)

| Tabel | Primary Key | Kolom Penting | Diisi oleh Seeder / Ingest? | Status | Bukti |
|---|---|---|---|---|---|
| `public.dim_suburb` | `sal_code_2021` (`varchar(5)`) | `suburb_name`, `state_code` (`varchar(3)`), `state_name`, `postcode`, `area_sqkm`, `centroid_lat`, `centroid_lon` | Ya (`seed.ts`, `ingest-pipeline.ts:240`) | TERKONFIRMASI | `schema.ts:72-81`, `0000_*.sql:3-12` |
| `public.geo_suburb_polygon` | `sal_code_2021` (`varchar(5)`) | `geojson_geometry` (`text`), `bounding_box` (`varchar(100)`) | **TIDAK PERNAH DIISI** oleh `seed.ts` maupun `ingest-pipeline.ts` (peta memakai TopoJSON statis di `public/data/geo/`) | TERKONFIRMASI | `schema.ts:83-88`, `0000_*.sql:88-92`, `ingest-pipeline.ts` |
| `public.fact_property_sales` | `id` (`bigint` identity) | `sal_code_2021`, `property_type`, `period_year`, `gross_yield`, `median_price`, `median_rent`, `sales_volume`, `price_change_12m_pct`, `vacancy_rate`, `data_source`, `data_status` | Ya (`seed.ts`, `ingest-pipeline.ts:382, 422`) | TERKONFIRMASI | `schema.ts:96-111`, `0000_*.sql:49-62` |
| `public.fact_census_demographics` | `sal_code_2021` (`varchar(5)`) | `usual_resident_pop`, `median_age`, `median_tot_hhd_inc_weekly`, `pct_separate_house`, `pct_townhouse`, `pct_apartment`, `pct_owned_outright`, `pct_mortgaged`, `pct_rented`, `pct_families_with_children` | Ya (`seed.ts`, `ingest-pipeline.ts:267`) | TERKONFIRMASI | `schema.ts:113-130`, `0000_*.sql:14-29` |
| `public.fact_seifa_indexes` | `sal_code_2021` (`varchar(5)`) | `irsad_score`, `irsad_decile`, `irsd_score`, `irsd_decile`, `ier_score`, `ier_decile`, `ieo_score`, `ieo_decile` | Ya (`seed.ts`, `ingest-pipeline.ts:296`) | TERKONFIRMASI | `schema.ts:132-144`, `0000_*.sql:77-86` |
| `public.fact_schools_acara` | `school_id` (`varchar(20)`) | `sal_code_2021`, `school_name`, `school_sector`, `school_type`, `icsea_score`, `icsea_percentile`, `total_enrolments`, `latitude`, `longitude` | Ya (`seed.ts`, `ingest-pipeline.ts:481`) | TERKONFIRMASI | `schema.ts:146-159`, `0000_*.sql:64-75` |
| `public.fact_crime_stats` | `id` (`bigint` identity) | `sal_code_2021`, `financial_year`, `offence_group`, `incident_count`, `rate_per_1k_pop`, `police_agency` | Ya (`seed.ts`, `ingest-pipeline.ts:533`) | TERKONFIRMASI | `schema.ts:161-171`, `0000_*.sql:31-39` |
| `public.fact_macro_cash_rate` | `year_month` (`varchar(7)`) | `cash_rate_target`, `mortgage_owner_variable_new`, `mortgage_owner_fixed_new`, `mortgage_investor_variable_new`, `bank_lending_spread` | Ya (`seed.ts`, `ingest-pipeline.ts:575`) | TERKONFIRMASI | `schema.ts:173-180`, `0000_*.sql:41-47` |

---

## 2. Foreign Key Resmi (SQL DDL) vs Relasi Hanya di Kode

### A. Foreign Key Resmi di Database (`drizzle/0000_*.sql` & `0001_*.sql`)

| Tabel Asal & Kolom | Referensi Tujuan | Aksi `ON DELETE` | Bukti |
|---|---|---|---|
| `app.preferences.user_id` | `app.users.id` | `CASCADE` | `0001_*.sql:38` |
| `app.sessions.user_id` | `app.users.id` | `CASCADE` | `0001_*.sql:39` |
| `app.watchlist_suburbs.user_id` | `app.users.id` | `CASCADE` | `0001_*.sql:40` |
| `app.watchlist_suburbs.sal_code_2021` | `public.dim_suburb.sal_code_2021` | `RESTRICT` | `0001_*.sql:41` |
| `public.geo_suburb_polygon.sal_code_2021` | `public.dim_suburb.sal_code_2021` | `NO ACTION` | `0000_*.sql:99` |
| `public.fact_property_sales.sal_code_2021` | `public.dim_suburb.sal_code_2021` | `NO ACTION` | `0000_*.sql:96` |
| `public.fact_census_demographics.sal_code_2021` | `public.dim_suburb.sal_code_2021` | `NO ACTION` | `0000_*.sql:94` |
| `public.fact_seifa_indexes.sal_code_2021` | `public.dim_suburb.sal_code_2021` | `NO ACTION` | `0000_*.sql:98` |
| `public.fact_schools_acara.sal_code_2021` | `public.dim_suburb.sal_code_2021` | `NO ACTION` | `0000_*.sql:97` |
| `public.fact_crime_stats.sal_code_2021` | `public.dim_suburb.sal_code_2021` | `NO ACTION` | `0000_*.sql:95` |

### B. Relasi yang Hanya Ada di Kode (Tanpa Foreign Key SQL)

| Entitas A | Entitas B | Cara Terhubung di Kode | Risiko / Catatan QA | Status | Bukti |
|---|---|---|---|---|---|
| `app.preferences.default_state` (`varchar(3)`) | `public.dim_suburb.state_code` | Sama-sama memakai kode state Australia 2–3 huruf (`NSW`..`NT`); divalidasi oleh Zod `VALID_STATE_CODES` di aplikasi, **bukan** FK di DB. | Tidak ada constraint DB jika diisi manual nilai lain di luar aplikasi. | TERKONFIRMASI | `schema.ts:59`, `validators/auth.ts:67-71` |
| `public.dim_suburb.sal_code_2021` | File TopoJSON `public/data/geo/*.topojson` (`feature.id`) | `AustraliaMap.tsx` mencocokkan ID poligon TopoJSON dengan `salCode2021` hasil `/api/suburbs/leaderboard` untuk pewarnaan choropleth & klik poligon. | Jika file TopoJSON tidak sinkron dengan `dim_suburb`, suburb bisa tidak terwarnai di peta atau muncul sebagai tidak ada data. | TERKONFIRMASI | `topojsonLoader.ts`, `AustraliaMap.tsx` |
| `public.fact_macro_cash_rate` | Tidak berelasi ke tabel mana pun | Berdiri sendiri (`year_month` PK); di-query oleh `getLatestMacroCashRate()` tanpa join ke tabel lain. | Tidak ada constraint ke `period_year` pada `fact_property_sales`. | TERKONFIRMASI | `schema.ts:173-180`, `analytics.ts:1242-1275` |

---

## 3. ERD Mermaid per Module

### Module 1: Autentikasi, Profil, Preferensi & Watchlist (`app` schema + `dim_suburb`)

```mermaid
erDiagram
    app_users {
        uuid id PK
        varchar username UK
        varchar email UK
        varchar name
        text password_hash
        varchar role
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }
    app_sessions {
        uuid id PK
        uuid user_id FK
        varchar token_hash UK
        varchar user_agent
        varchar ip_address
        timestamptz expires_at
        timestamptz created_at
    }
    app_preferences {
        uuid user_id PK,FK
        varchar default_state
        varchar default_property_type
        varchar theme
        timestamptz updated_at
    }
    app_watchlist_suburbs {
        bigint id PK
        uuid user_id FK
        varchar sal_code_2021 FK
        text notes
        timestamptz created_at
    }
    dim_suburb {
        varchar sal_code_2021 PK
        varchar suburb_name
        varchar state_code
        varchar state_name
        varchar postcode
    }

    app_users ||--o{ app_sessions : "has sessions (CASCADE)"
    app_users ||--o| app_preferences : "has preferences (CASCADE)"
    app_users ||--o{ app_watchlist_suburbs : "saves suburbs (CASCADE)"
    dim_suburb ||--o{ app_watchlist_suburbs : "referenced by (RESTRICT)"
```

### Module 2: Analitik Pasar Properti & Suburb (`public` schema)

```mermaid
erDiagram
    dim_suburb {
        varchar sal_code_2021 PK
        varchar suburb_name
        varchar state_code
        varchar state_name
        varchar postcode
        numeric area_sqkm
        numeric centroid_lat
        numeric centroid_lon
    }
    geo_suburb_polygon {
        varchar sal_code_2021 PK,FK
        text geojson_geometry
        varchar bounding_box
    }
    fact_property_sales {
        bigint id PK
        varchar sal_code_2021 FK
        varchar property_type
        int period_year
        numeric gross_yield
        numeric median_price
        numeric median_rent
        int sales_volume
        numeric price_change_12m_pct
        numeric vacancy_rate
        varchar data_status
    }
    fact_census_demographics {
        varchar sal_code_2021 PK,FK
        int usual_resident_pop
        int median_age
        numeric median_tot_hhd_inc_weekly
    }
    fact_seifa_indexes {
        varchar sal_code_2021 PK,FK
        int irsad_score
        int irsad_decile
        int irsd_decile
        int ier_decile
        int ieo_decile
    }
    fact_schools_acara {
        varchar school_id PK
        varchar sal_code_2021 FK
        varchar school_name
        int icsea_score
    }
    fact_crime_stats {
        bigint id PK
        varchar sal_code_2021 FK
        varchar financial_year
        varchar offence_group
        int incident_count
        numeric rate_per_1k_pop
    }
    fact_macro_cash_rate {
        varchar year_month PK
        numeric cash_rate_target
        numeric bank_lending_spread
    }

    dim_suburb ||--o| geo_suburb_polygon : "polygon (kosong)"
    dim_suburb ||--o{ fact_property_sales : "has sales"
    dim_suburb ||--o| fact_census_demographics : "has census"
    dim_suburb ||--o| fact_seifa_indexes : "has seifa"
    dim_suburb ||--o{ fact_schools_acara : "has schools"
    dim_suburb ||--o{ fact_crime_stats : "has crime"
```

---

## 4. Pemeriksaan Logika Tersembunyi & Integrasi

| Jenis Logika | Hasil Pemeriksaan | Status | Bukti |
|---|---|---|---|
| Database Triggers (`CREATE TRIGGER`) | Tidak ada trigger pada seluruh SQL migration (`drizzle/*.sql`) | TIDAK DITEMUKAN | `drizzle/0000_initial_schema.sql`, `drizzle/0001_*.sql` |
| Database Views / Stored Procedures / Functions | Tidak ada view/function/procedure buatan aplikasi di `drizzle/*.sql` | TIDAK DITEMUKAN | `drizzle/0000_initial_schema.sql`, `drizzle/0001_*.sql` |
| Cron Jobs / Queues / Webhooks / Event Listeners | Tidak ada cron job, background queue, atau webhook di aplikasi | TIDAK DITEMUKAN | Pengecekan `Select-String` pada `drizzle/*.sql`, `src/**/*.ts`, `scripts/*.ts` |
| Transaksi Multi-Tabel (`createUserAccount`) | Saat signup, dalam 1 transaksi DB membuat baris di `app.users` sekaligus baris default di `app.preferences` | TERKONFIRMASI | `src/lib/db/queries/auth.ts:132-169` |
| Cascade Session Revocation (`updateAdminUser`) | Mengubah `role` atau menonaktifkan `isActive = false` otomatis menghapus semua baris `app.sessions` user target | TERKONFIRMASI | `src/lib/db/queries/admin.ts:245-247` |
| Integrasi Pihak Ketiga / Eksternal | Terdapat helper `fetchFromModelApi` menuju `MODEL_API_URL` (`src/lib/model-client.ts`), tetapi **tidak dipanggil** oleh fitur mana pun. Data pasar berasal dari CSV/pipeline lokal `scripts/ingest-pipeline.ts` dan font Google (`Plus Jakarta Sans`) dimuat via stylesheet di `src/app/layout.tsx:31-35`. | TERKONFIRMASI | `model-client.ts:7-31`, `src/app/layout.tsx:31-35`, `scripts/ingest-pipeline.ts` |

---

## 5. Kumpulan Query `SELECT` Verifikasi QA (Lokal / Staging)

```sql
-- 1. Ringkasan jumlah baris per tabel utama (cek kelengkapan seed/ingest)
SELECT 'dim_suburb' AS tabel, COUNT(*) FROM dim_suburb
UNION ALL SELECT 'fact_property_sales', COUNT(*) FROM fact_property_sales
UNION ALL SELECT 'fact_census_demographics', COUNT(*) FROM fact_census_demographics
UNION ALL SELECT 'fact_seifa_indexes', COUNT(*) FROM fact_seifa_indexes
UNION ALL SELECT 'fact_schools_acara', COUNT(*) FROM fact_schools_acara
UNION ALL SELECT 'fact_crime_stats', COUNT(*) FROM fact_crime_stats
UNION ALL SELECT 'fact_macro_cash_rate', COUNT(*) FROM fact_macro_cash_rate
UNION ALL SELECT 'geo_suburb_polygon', COUNT(*) FROM geo_suburb_polygon;

-- 2. Verifikasi akun & preferensi terbaru (tanpa kolom password_hash)
SELECT u.id, u.username, u.role, u.is_active,
       p.default_state, p.default_property_type, p.theme, p.updated_at
FROM app.users u
LEFT JOIN app.preferences p ON p.user_id = u.id
ORDER BY u.created_at DESC
LIMIT 20;

-- 3. Verifikasi data coverage yang dipakai oleh Market Explorer per State & Property Type (tahun 2026)
SELECT d.state_code,
       s.property_type,
       COUNT(*) AS total_rows,
       COUNT(*) FILTER (WHERE s.data_status <> 'not_published') AS published_rows
FROM dim_suburb d
JOIN fact_property_sales s ON s.sal_code_2021 = d.sal_code_2021
WHERE s.period_year = 2026
GROUP BY d.state_code, s.property_type
ORDER BY d.state_code, s.property_type;
```

---

## 6. Folder & File yang Belum Dianalisis Secara Mendalam

Karena ruang lingkup analisis berfokus pada alur aplikasi web, navigasi, validasi field, relasi antar module, dan skema database, file berikut hanya dicek sekilas / belum dibaca baris per baris:
- `data/` (raw CSV/geospatial/PDF sumber dataset eksternal).
- `contracts/` & `src/types/model-api.d.ts` (kontrak OpenAPI `model-api` yang saat ini belum terhubung ke Next.js).
- `docs/` (`docs/api/`, `docs/development/`, `docs/migration-db/`, `docs/pipeline/`, `docs/qa/`).
- `tests/` (`tests/unit/`, `tests/contract/`, `tests/e2e/`).
- Detail implementasi visual chart individu di `src/components/suburb/Suburb*.tsx`, helper geospasial (`src/lib/geo/choropleth.ts`, `compositeScore.ts`, `stateStats.ts`), dan script pembentuk TopoJSON (`scripts/generate-topojson.ts`).
