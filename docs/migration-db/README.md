# Panduan Migrasi dan Seeder Database (Drizzle ORM & PostgreSQL)

Dokumentasi ini menjelaskan arsitektur, alur kerja migrasi skema, dan pengisian data awal (*seeding*) untuk database analitik **Property Market** menggunakan **Drizzle ORM** dan **PostgreSQL 16 / PostGIS (Docker)**.

---

## 1. Arsitektur & Struktur File

Sistem menggunakan pendekatan **TypeScript Code-First**, di mana definisi tabel di TypeScript menjadi acuan utama (*single source of truth*) yang kemudian di-generate menjadi skrip migrasi SQL.

```text
property-market-web/
├── src/
│   └── lib/
│       └── db/
│           ├── schema.ts         # Definisi seluruh tabel PostgreSQL (Drizzle pgTable)
│           ├── client.ts         # Inisialisasi koneksi query client PostgreSQL (postgres.js)
│           └── seed.ts           # Skrip seeder otomatis berbasis TypeScript (Node 22 native)
├── drizzle/
│   ├── seed.sql                  # Salinan SQL mentah untuk seeder cepat via CLI docker
│   └── [timestamp]_init.sql      # Berkas migrasi hasil generate Drizzle Kit
├── docs/
│   └── migration-db/
│       └── README.md             # Dokumen panduan ini
├── drizzle.config.ts             # Konfigurasi Drizzle Kit (schema path, dialect, credentials)
├── docker-compose.yml            # Konfigurasi service db (PostGIS 16) & volume pgdata
└── .env                          # Kredensial koneksi DATABASE_URL lokal
```

---

## 2. Daftar Tabel yang Dikelola

Dokumentasi lengkap **ERD, kamus kolom per tabel, constraint, indeks, dan rancangan tabel pengguna (`app.users`, `app.sessions`, `app.watchlist_suburbs`, `app.preferences`)** tersedia di [**Desain Struktur Database (`schema-design.md`)**](./schema-design.md).

Seluruh tabel berikut telah didefinisikan di [`src/lib/db/schema.ts`](../../src/lib/db/schema.ts):

| Nama Tabel | Tipe | Kunci Utama (PK) | Relasi / FK | Deskripsi |
| :--- | :--- | :--- | :--- | :--- |
| `dim_suburb` | Master Dimension | `sal_code_2021` (varchar 5) | - | Master 15.353 Suburbs and Localities Australia dari ABS |
| `geo_suburb_polygon` | Geometri Spasial | `sal_code_2021` | `dim_suburb` | GeoJSON poligon & bounding box untuk choropleth peta |
| `fact_property_sales` | Fact Table | `id` (bigint identity) | `dim_suburb` | Data transaksi penjualan, median price, yield, volume 12B |
| `fact_census_demographics` | Fact Table | `sal_code_2021` | `dim_suburb` | Profil Sensus ABS 2021 (populasi, median income, KPR, sewa) |
| `fact_seifa_indexes` | Fact Table | `sal_code_2021` | `dim_suburb` | Indeks kemakmuran SEIFA (IRSAD, IRSD, IER, IEO skor & desil) |
| `fact_schools_acara` | Fact Table | `school_id` (varchar 20) | `dim_suburb` | Direktori sekolah nasional, sektor, enrolments, skor ICSEA |
| `fact_crime_stats` | Fact Table | `id` (bigint identity) | `dim_suburb` | Statistik kriminalitas harmonisasi 8 state per 1.000 penduduk |
| `fact_macro_cash_rate` | Fact Table | `year_month` (varchar 7) | - | Time-series suku bunga acuan RBA dan bunga kredit KPR bank |
| `app.users` | App User | `id` (uuid) | - | Akun pengguna (`username`, `email`, `password_hash`, `role`, `is_active`) |
| `app.sessions` | App Session | `id` (uuid) | `app.users` | Sesi login server-side (`token_hash`, `expires_at`) |
| `app.watchlist_suburbs` | App Feature | `id` (bigint identity) | `app.users`, `dim_suburb` | Daftar pantauan suburb pilihan pengguna |
| `app.preferences` | App Feature | `user_id` (uuid) | `app.users` | Preferensi tampilan default pengguna |

---

## 3. Perintah Standar (NPM Scripts)

Perintah-perintah berikut telah terdaftar di `package.json`:

```bash
# 1. Generate berkas migrasi SQL dari perubahan di src/lib/db/schema.ts
pnpm db:generate

# 2. Terapkan berkas migrasi ke database PostgreSQL
pnpm db:migrate

# 3. Sinkronisasi skema langsung ke DB tanpa membuat file migrasi (Dev Mode)
pnpm db:push

# 4. Jalankan pengisian data awal (seeding)
pnpm db:seed

# 5. (Opsional) Buat / perbarui akun admin awal dari env ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD
pnpm db:seed-admin
```

---

## 4. Alur Kerja Migrasi (Step-by-Step)

### A. Menambah atau Mengubah Kolom
1. Buka file [`src/lib/db/schema.ts`](../../src/lib/db/schema.ts).
2. Ubah atau tambahkan kolom baru menggunakan tipe data dari `drizzle-orm/pg-core`. Contoh:
   ```typescript
   export const dimSuburb = pgTable("dim_suburb", {
     // ... kolom sebelumnya
     regionName: varchar("region_name", { length: 80 }),
   });
   ```

### B. Membuat File Migrasi
Jalankan di terminal:
```bash
pnpm db:generate
```
Drizzle Kit akan membandingkan `schema.ts` dengan snapshot sebelumnya dan membuat berkas migrasi SQL baru di folder `drizzle/` (contoh: `drizzle/0001_add_region_name.sql`).

### C. Menerapkan Migrasi ke Database
Jalankan di terminal:
```bash
pnpm db:migrate
```
Drizzle akan mengeksekusi file SQL ke container database PostgreSQL dan memperbarui riwayat migrasi di tabel `__drizzle_migrations`.

> [!TIP]
> **Introspeksi Database (Tarik Skema dari DB yang Sudah Ada):**  
> Jika ada tabel baru yang dibuat manual di PostgreSQL dan Anda ingin Drizzle otomatis membuatkan kode TypeScript-nya, jalankan:
> ```bash
> pnpm exec drizzle-kit pull
> ```

---

## 5. Alur Kerja Seeder (Pengisian Data Awal)

Tersedia dua opsi untuk menjalankan seeder:

### Opsi 1: Menggunakan Skrip TypeScript (`pnpm db:seed`)
Skrip [`src/lib/db/seed.ts`](../../src/lib/db/seed.ts) menggunakan fitur *type-safe* Drizzle ORM dan dapat dijalankan langsung dengan:
```bash
pnpm db:seed
```
*Skrip ini sudah dilengkapi klausa `.onConflictDoNothing()` sehingga aman dijalankan berkali-kali (idempoten).*

### Opsi 2: Menggunakan SQL Seeder Langsung via Docker
Jika tidak ingin menjalankan runtime Node, Anda bisa menyuntikkan data seed menggunakan file [`drizzle/seed.sql`](../../drizzle/seed.sql) langsung ke container Docker:
```bash
docker compose exec -T db psql -U postgres -d property_market < drizzle/seed.sql
```

---

## 6. Setup Docker & Otomatisasi Init

### Konfigurasi Koneksi (`.env`)
Pastikan `.env` mengarah ke database container Docker:
```dotenv
DATABASE_URL=postgresql://postgres:local_dev_password@localhost:5432/property_market
DATABASE_MIGRATOR_URL=postgresql://postgres:local_dev_password@localhost:5432/property_market
```

### Auto-Init Database Baru
Di [`docker-compose.yml`](../../docker-compose.yml), database otomatis menyimpan data ke volume Docker `pgdata`. Jika ingin database baru otomatis terisi skema awal saat volume pertama kali dibuat dari nol, Anda dapat me-mount SQL ke direktori init PostgreSQL:

```yaml
services:
  db:
    image: postgis/postgis:16-3.4-alpine
    volumes:
      - pgdata:/var/lib/postgresql/data
      - ./drizzle/seed.sql:/docker-entrypoint-initdb.d/02-seed.sql:ro
```

---

## 7. Prosedur Reset Database Bersih (Clean Slate)

Jika ingin membersihkan database lokal dan mengulang dari nol:

```bash
# 1. Hentikan container dan hapus volume database
docker compose down -v

# 2. Nyalakan kembali container database
docker compose up -d db

# 3. Terapkan migrasi skema
pnpm db:migrate

# 4. Isi data seeder awal
pnpm db:seed
```

