# Desain Struktur Database (Schema Design)

Dokumen ini merupakan referensi tunggal (*single source of truth*) desain skema database **Property Market Web** pada **PostgreSQL 16 + PostGIS**, mencakup:
1. **Schema `public`** — Tabel dimensi & fakta analitik pasar properti Australia *(sudah terimplementasi di [`src/lib/db/schema.ts`](../../src/lib/db/schema.ts) dan [`drizzle/0000_initial_schema.sql`](../../drizzle/0000_initial_schema.sql))*.
2. **Schema `app`** — Rancangan tabel manajemen pengguna (`users` dengan `username`), sesi login (`sessions`), daftar pantauan (`watchlist_suburbs`), dan preferensi pengguna (`preferences`) untuk alur autentikasi & role `user`/`admin` *(rencana `[BE 06]`, schema `app` sudah dibuat di DB namun tabelnya belum dimigrasi)*.

---

## 1. Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    %% ===== SCHEMA PUBLIC (ANALITIK) =====
    dim_suburb ||--o| geo_suburb_polygon : "1:1 geometri"
    dim_suburb ||--o{ fact_property_sales : "1:N tahun & tipe"
    dim_suburb ||--o| fact_census_demographics : "1:1 sensus 2021"
    dim_suburb ||--o| fact_seifa_indexes : "1:1 SEIFA 2021"
    dim_suburb ||--o{ fact_schools_acara : "1:N sekolah"
    dim_suburb ||--o{ fact_crime_stats : "1:N kriminalitas"
    dim_suburb ||--o{ app_watchlist_suburbs : "1:N dipantau"

    %% ===== SCHEMA APP (USER & AUTH) =====
    app_users ||--o{ app_sessions : "1:N sesi login"
    app_users ||--o{ app_watchlist_suburbs : "1:N watchlist"
    app_users ||--o| app_preferences : "1:1 preferensi"

    dim_suburb {
        varchar(5) sal_code_2021 PK
        varchar(100) suburb_name
        varchar(3) state_code
        varchar(50) state_name
        varchar(4) postcode
        numeric(10_2) area_sqkm
        numeric(9_6) centroid_lat
        numeric(9_6) centroid_lon
    }

    geo_suburb_polygon {
        varchar(5) sal_code_2021 PK_FK
        text geojson_geometry
        varchar(100) bounding_box
    }

    fact_property_sales {
        bigint id PK
        varchar(5) sal_code_2021 FK
        varchar(10) property_type
        integer period_year
        numeric(5_2) gross_yield
        numeric(12_2) median_price
        numeric(12_2) median_rent
        integer sales_volume
        numeric(5_2) price_change_12m_pct
        numeric(5_2) vacancy_rate
        varchar(50) data_source
        varchar(20) data_status
    }

    fact_census_demographics {
        varchar(5) sal_code_2021 PK_FK
        integer usual_resident_pop
        integer median_age
        numeric(10_2) median_tot_hhd_inc_weekly
        numeric(10_2) median_mortgage_repay_monthly
        numeric(10_2) median_rent_weekly
        numeric(3_1) avg_household_size
        numeric(5_2) pct_separate_house
        numeric(5_2) pct_townhouse
        numeric(5_2) pct_apartment
        numeric(5_2) pct_owned_outright
        numeric(5_2) pct_mortgaged
        numeric(5_2) pct_rented
        numeric(5_2) pct_families_with_children
    }

    fact_seifa_indexes {
        varchar(5) sal_code_2021 PK_FK
        integer irsad_score
        integer irsad_decile
        integer irsd_score
        integer irsd_decile
        integer ier_score
        integer ier_decile
        integer ieo_score
        integer ieo_decile
    }

    fact_schools_acara {
        varchar(20) school_id PK
        varchar(5) sal_code_2021 FK
        varchar(150) school_name
        varchar(30) school_sector
        varchar(30) school_type
        integer icsea_score
        integer icsea_percentile
        integer total_enrolments
        numeric(9_6) latitude
        numeric(9_6) longitude
    }

    fact_crime_stats {
        bigint id PK
        varchar(5) sal_code_2021 FK
        varchar(10) financial_year
        varchar(100) offence_group
        integer incident_count
        numeric(6_2) rate_per_1k_pop
        varchar(20) police_agency
    }

    fact_macro_cash_rate {
        varchar(7) year_month PK
        numeric(5_2) cash_rate_target
        numeric(5_2) mortgage_owner_variable_new
        numeric(5_2) mortgage_owner_fixed_new
        numeric(5_2) mortgage_investor_variable_new
        numeric(5_2) bank_lending_spread
    }

    app_users {
        uuid id PK
        varchar(50) username UK
        varchar(255) email UK
        varchar(100) name
        text password_hash
        varchar(20) role
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    app_sessions {
        uuid id PK
        uuid user_id FK
        varchar(64) token_hash UK
        varchar(255) user_agent
        varchar(45) ip_address
        timestamptz expires_at
        timestamptz created_at
    }

    app_watchlist_suburbs {
        bigint id PK
        uuid user_id FK
        varchar(5) sal_code_2021 FK
        text notes
        timestamptz created_at
    }

    app_preferences {
        uuid user_id PK_FK
        varchar(3) default_state
        varchar(10) default_property_type
        varchar(10) theme
        timestamptz updated_at
    }
```

---

## 2. Schema `public` — Data Analitik (Sudah Terimplementasi)

Seluruh relasi antar tabel wilayah wajib memakai kunci **`sal_code_2021`** (5-digit kode ABS SAL 2021), bukan nama suburb, karena terdapat 138+ suburb dengan nama kembar lintas state di Australia.

### 2.1 `public.dim_suburb`
Master dimensi 10.381 *core residential suburbs* hasil *Invariant Population Filter* (`Usual_Resident_Pop >= 50`, `income > 0`, `mortgage > 0`, `rent > 0`).

| Kolom | Tipe Data | Constraint | Deskripsi |
| :--- | :--- | :--- | :--- |
| `sal_code_2021` | `varchar(5)` | **PK**, `NOT NULL` | Kode unik 5 digit ABS ASGS 2021 |
| `suburb_name` | `varchar(100)` | `NOT NULL` | Nama resmi suburb/locality |
| `state_code` | `varchar(3)` | `NOT NULL` | Kode state/territory (`NSW`, `VIC`, `QLD`, `WA`, `SA`, `TAS`, `ACT`, `NT`) |
| `state_name` | `varchar(50)` | `NOT NULL` | Nama lengkap state/territory |
| `postcode` | `varchar(4)` | `NULL` | Kode pos Australia (4 digit) |
| `area_sqkm` | `numeric(10, 2)` | `NULL` | Luas wilayah ($\text{km}^2$) |
| `centroid_lat` | `numeric(9, 6)` | `NULL` | Garis lintang titik tengah poligon |
| `centroid_lon` | `numeric(9, 6)` | `NULL` | Garis bujur titik tengah poligon |

### 2.2 `public.geo_suburb_polygon`
Penyimpanan batas poligon dan *bounding box* per suburb (dipakai untuk *quick-inspect* dan referensi spasial).

| Kolom | Tipe Data | Constraint | Deskripsi |
| :--- | :--- | :--- | :--- |
| `sal_code_2021` | `varchar(5)` | **PK**, **FK** → `dim_suburb.sal_code_2021` | Kode SAL 2021 |
| `geojson_geometry` | `text` | `NULL` | String JSON geometri poligon |
| `bounding_box` | `varchar(100)` | `NULL` | Koordinat `minLon,minLat,maxLon,maxLat` |

### 2.3 `public.fact_property_sales`
Fakta transaksi penjualan dan sewa properti per `sal_code_2021` × `property_type` × `period_year` (`2021`–`2026`).

| Kolom | Tipe Data | Constraint | Deskripsi |
| :--- | :--- | :--- | :--- |
| `id` | `bigint` | **PK**, Identity | ID auto-increment |
| `sal_code_2021` | `varchar(5)` | **FK** → `dim_suburb`, `NOT NULL` | Kode SAL 2021 |
| `property_type` | `varchar(10)` | `NOT NULL` | `Houses` atau `Units` |
| `period_year` | `integer` | `NOT NULL` | Tahun transaksi (`2021`–`2026`) |
| `gross_yield` | `numeric(5, 2)` | `NULL` | Estimasi imbal hasil sewa kotor (%) |
| `median_price` | `numeric(12, 2)` | `NULL` | Harga jual median (AUD) |
| `median_rent` | `numeric(12, 2)` | `NULL` | Sewa mingguan median (AUD) |
| `sales_volume` | `integer` | `NULL` | Jumlah transaksi 12 bulan |
| `price_change_12m_pct` | `numeric(5, 2)` | `NULL` | Pertumbuhan harga YoY (%) |
| `vacancy_rate` | `numeric(5, 2)` | `NULL` | Tingkat kekosongan sewa (%) |
| `data_source` | `varchar(50)` | `NULL` | Sumber data (mis. `NSW_PSI`, `ABS_CORE_UNPUBLISHED`) |
| `data_status` | `varchar(20)` | `NOT NULL` | Status publikasi: `published` atau `not_published` *(tanpa imputasi sintetis jika `not_published`)* |

### 2.4 `public.fact_census_demographics`
Profil demografi hasil Sensus ABS 2021 (relasi 1:1 ke `dim_suburb`).

| Kolom | Tipe Data | Constraint | Deskripsi |
| :--- | :--- | :--- | :--- |
| `sal_code_2021` | `varchar(5)` | **PK**, **FK** → `dim_suburb` | Kode SAL 2021 |
| `usual_resident_pop` | `integer` | `NULL` | Jumlah penduduk tetap |
| `median_age` | `integer` | `NULL` | Usia median penduduk |
| `median_tot_hhd_inc_weekly` | `numeric(10, 2)` | `NULL` | Pendapatan rumah tangga median mingguan (AUD) |
| `median_mortgage_repay_monthly` | `numeric(10, 2)` | `NULL` | Cicilan KPR median bulanan (AUD) |
| `median_rent_weekly` | `numeric(10, 2)` | `NULL` | Sewa sensus median mingguan (AUD) |
| `avg_household_size` | `numeric(3, 1)` | `NULL` | Rata-rata ukuran rumah tangga |
| `pct_separate_house` | `numeric(5, 2)` | `NULL` | Persentase rumah tapak (%) |
| `pct_townhouse` | `numeric(5, 2)` | `NULL` | Persentase townhouse (%) |
| `pct_apartment` | `numeric(5, 2)` | `NULL` | Persentase apartemen/unit (%) |
| `pct_owned_outright` | `numeric(5, 2)` | `NULL` | Persentase hunian milik penuh (%) |
| `pct_mortgaged` | `numeric(5, 2)` | `NULL` | Persentase hunian KPR (%) |
| `pct_rented` | `numeric(5, 2)` | `NULL` | Persentase hunian sewa (%) |
| `pct_families_with_children` | `numeric(5, 2)` | `NULL` | Persentase keluarga dengan anak (%) |

### 2.5 `public.fact_seifa_indexes`
Empat indeks sosio-ekonomi ABS SEIFA 2021 (relasi 1:1 ke `dim_suburb`).

| Kolom | Tipe Data | Constraint | Deskripsi |
| :--- | :--- | :--- | :--- |
| `sal_code_2021` | `varchar(5)` | **PK**, **FK** → `dim_suburb` | Kode SAL 2021 |
| `irsad_score` / `irsad_decile` | `integer` | `NULL` | Skor & Desil (1–10) *Advantage and Disadvantage* |
| `irsd_score` / `irsd_decile` | `integer` | `NULL` | Skor & Desil (1–10) *Disadvantage* |
| `ier_score` / `ier_decile` | `integer` | `NULL` | Skor & Desil (1–10) *Economic Resources* |
| `ieo_score` / `ieo_decile` | `integer` | `NULL` | Skor & Desil (1–10) *Education and Occupation* |

### 2.6 `public.fact_schools_acara`
Direktori sekolah nasional ACARA (relasi N:1 ke `dim_suburb`).

| Kolom | Tipe Data | Constraint | Deskripsi |
| :--- | :--- | :--- | :--- |
| `school_id` | `varchar(20)` | **PK**, `NOT NULL` | ID unik sekolah ACARA |
| `sal_code_2021` | `varchar(5)` | **FK** → `dim_suburb`, `NOT NULL` | Kode SAL lokasi sekolah |
| `school_name` | `varchar(150)` | `NOT NULL` | Nama sekolah |
| `school_sector` | `varchar(30)` | `NULL` | `Government`, `Catholic`, atau `Independent` |
| `school_type` | `varchar(30)` | `NULL` | `Primary`, `Secondary`, atau `Combined` |
| `icsea_score` | `integer` | `NULL` | Skor ICSEA (rata-rata nasional = 1000) |
| `icsea_percentile` | `integer` | `NULL` | Persentil ICSEA |
| `total_enrolments` | `integer` | `NULL` | Total jumlah siswa |
| `latitude` / `longitude` | `numeric(9, 6)` | `NULL` | Koordinat lokasi sekolah |

### 2.7 `public.fact_crime_stats`
Statistik kriminalitas kepolisian 8 state yang telah dinormalisasi (relasi N:1 ke `dim_suburb`).

| Kolom | Tipe Data | Constraint | Deskripsi |
| :--- | :--- | :--- | :--- |
| `id` | `bigint` | **PK**, Identity | ID auto-increment |
| `sal_code_2021` | `varchar(5)` | **FK** → `dim_suburb`, `NOT NULL` | Kode SAL 2021 |
| `financial_year` | `varchar(10)` | `NULL` | Tahun finansial laporan (mis. `2025-26`) |
| `offence_group` | `varchar(100)` | `NULL` | Kategori pelanggaran ANZSOC |
| `incident_count` | `integer` | `NULL` | Jumlah insiden tercatat |
| `rate_per_1k_pop` | `numeric(6, 2)` | `NULL` | Rasio per 1.000 penduduk *(dikonversi ke `ratePer100kPop` di layer API)* |
| `police_agency` | `varchar(20)` | `NULL` | Sumber kepolisian state (mis. `NSW Police`, `BOCSAR`) |

### 2.8 `public.fact_macro_cash_rate`
Deret waktu suku bunga acuan RBA & bunga KPR nasional (tabel makro global).

| Kolom | Tipe Data | Constraint | Deskripsi |
| :--- | :--- | :--- | :--- |
| `year_month` | `varchar(7)` | **PK**, `NOT NULL` | Periode format `YYYY-MM` |
| `cash_rate_target` | `numeric(5, 2)` | `NULL` | Suku bunga acuan RBA (%) |
| `mortgage_owner_variable_new` | `numeric(5, 2)` | `NULL` | Bunga KPR variabel owner-occupier (%) |
| `mortgage_owner_fixed_new` | `numeric(5, 2)` | `NULL` | Bunga KPR fixed owner-occupier (%) |
| `mortgage_investor_variable_new` | `numeric(5, 2)` | `NULL` | Bunga KPR variabel investor (%) |
| `bank_lending_spread` | `numeric(5, 2)` | `NULL` | Selisih suku bunga bank terhadap cash rate (%) |

---

## 3. Schema `app` — Pengguna, Autentikasi & Personalisasi (Rancangan `[BE 06]`)

> [!NOTE]
> Schema `app` sudah ada di database (`CREATE SCHEMA "app";`), namun keempat tabel di bawah ini merupakan **rancangan aditif** untuk task `[BE 06]` guna mendukung alur Landing Page → Login/Sign Up → Market Explorer (`/market`) & Admin Panel (`/admin`).

### 3.1 `app.users`
Menyimpan akun pengguna dan peran otorisasi (`user` vs `admin`).

| Kolom | Tipe Data | Constraint | Deskripsi |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | **PK**, `DEFAULT gen_random_uuid()` | Identitas unik pengguna |
| `username` | `varchar(50)` | **UNIQUE**, `NOT NULL` | Username unik pengguna (lowercase, alfanumerik/`_`/`.`, min 3 karakter) |
| `email` | `varchar(255)` | **UNIQUE**, `NOT NULL` | Email unik pengguna (disimpan dalam huruf kecil) |
| `name` | `varchar(100)` | `NOT NULL` | Nama tampilan pengguna |
| `password_hash` | `text` | `NOT NULL` | Hash password (`scrypt:<salt>:<derivedKey>`) — **tidak pernah** menyimpan plaintext |
| `role` | `varchar(20)` | `NOT NULL`, `DEFAULT 'user'` | Peran otorisasi: `'user'` atau `'admin'` |
| `is_active` | `boolean` | `NOT NULL`, `DEFAULT true` | Status aktif akun (untuk penonaktifan oleh admin tanpa hapus permanen) |
| `created_at` | `timestamptz` | `NOT NULL`, `DEFAULT now()` | Waktu pembuatan akun |
| `updated_at` | `timestamptz` | `NOT NULL`, `DEFAULT now()` | Waktu pembaruan terakhir |

- **Aturan Bisnis & Keamanan:**
  - Pendaftaran publik (`/api/auth/signup`) **selalu** memaksa `role = 'user'`; promosi ke `'admin'` hanya boleh melalui seed awal atau admin terautentikasi.
  - Login dapat mendukung pencarian berdasarkan `email` atau `username` secara *case-insensitive*.

### 3.2 `app.sessions`
Menyimpan sesi login server-side untuk cookie `httpOnly`, `SameSite=Lax`, dan `Secure` (di production).

| Kolom | Tipe Data | Constraint | Deskripsi |
| :--- | :--- | :--- | :--- |
| `id` | `uuid` | **PK**, `DEFAULT gen_random_uuid()` | ID sesi |
| `user_id` | `uuid` | **FK** → `app.users.id` (`ON DELETE CASCADE`), `NOT NULL` | Pemilik sesi |
| `token_hash` | `varchar(64)` | **UNIQUE**, `NOT NULL` | Hash SHA-256 hex dari token sesi (cookie tidak menyimpan token terenkripsi saja tanpa verifikasi DB) |
| `user_agent` | `varchar(255)` | `NULL` | Info browser/perangkat saat login |
| `ip_address` | `varchar(45)` | `NULL` | Alamat IP klien (IPv4/IPv6) |
| `expires_at` | `timestamptz` | `NOT NULL` | Waktu kadaluarsa sesi |
| `created_at` | `timestamptz` | `NOT NULL`, `DEFAULT now()` | Waktu sesi dibuat |

### 3.3 `app.watchlist_suburbs`
Menyimpan daftar suburb yang dipantau pengguna pada halaman `/watchlist`.

| Kolom | Tipe Data | Constraint | Deskripsi |
| :--- | :--- | :--- | :--- |
| `id` | `bigint` | **PK**, Identity | ID auto-increment |
| `user_id` | `uuid` | **FK** → `app.users.id` (`ON DELETE CASCADE`), `NOT NULL` | Pemilik watchlist (diambil dari sesi server, **bukan** request body) |
| `sal_code_2021` | `varchar(5)` | **FK** → `public.dim_suburb.sal_code_2021` (`ON DELETE RESTRICT`), `NOT NULL` | Kode SAL suburb yang dipantau |
| `notes` | `text` | `NULL` | Catatan pribadi user |
| `created_at` | `timestamptz` | `NOT NULL`, `DEFAULT now()` | Waktu ditambahkan |
| *(Constraint)* | `UNIQUE (user_id, sal_code_2021)` | `UNIQUE` | Mencegah duplikasi suburb yang sama pada satu user |

### 3.4 `app.preferences`
Menyimpan preferensi default tampilan pengguna saat login.

| Kolom | Tipe Data | Constraint | Deskripsi |
| :--- | :--- | :--- | :--- |
| `user_id` | `uuid` | **PK**, **FK** → `app.users.id` (`ON DELETE CASCADE`) | Pemilik preferensi |
| `default_state` | `varchar(3)` | `NULL` | State default (`NSW`–`NT`, atau `NULL` untuk All Australia) |
| `default_property_type` | `varchar(10)` | `NOT NULL`, `DEFAULT 'houses'` | Tipe properti default (`houses` / `units`) |
| `theme` | `varchar(10)` | `NOT NULL`, `DEFAULT 'light'` | Tema antarmuka (`light` / `dark`) |
| `updated_at` | `timestamptz` | `NOT NULL`, `DEFAULT now()` | Waktu pembaruan terakhir |

---

## 4. Rekomendasi Indeks & Kebijakan Perubahan Skema

1. **Indeks yang Direkomendasikan (Aditif):**
   - `fact_property_sales`: composite index pada `(sal_code_2021, property_type, period_year)` dan `(property_type, period_year)` untuk mempercepat query leaderboard.
   - `dim_suburb`: index pada `(state_code)` dan trigram/pattern index pada `suburb_name` untuk query autocomplete `< 100ms`.
   - `fact_schools_acara` & `fact_crime_stats`: index pada `(sal_code_2021)`.
   - `app.sessions`: index pada `(user_id)` dan `(expires_at)` untuk pencabutan/pembersihan sesi kadaluarsa.
   - `app.watchlist_suburbs`: unique index pada `(user_id, sal_code_2021)`.
2. **Aturan Migrasi Aditif:**
   - Setiap perubahan struktur tabel di [`src/lib/db/schema.ts`](../../src/lib/db/schema.ts) wajib bersifat aditif terlebih dahulu dan di-generate menjadi file SQL di `drizzle/` via `pnpm db:generate`, lalu diterapkan via `pnpm db:migrate`.
   - Repo backend ML (`property-market-api`) hanya membaca tabel `public.*` (`dim_*`, `fact_*`) dan **tidak pernah** membaca atau menulis ke schema `app.*`.
