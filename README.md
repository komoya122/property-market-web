# Property Market Web

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-0.45-green?logo=drizzle)](https://orm.drizzle.team/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16_PostGIS-blue?logo=postgresql)](https://www.postgresql.org/)
[![Vitest](https://img.shields.io/badge/Vitest-3.0-yellow?logo=vitest)](https://vitest.dev/)

Platform web analitik pasar properti Australia berbasis **Next.js 15 (App Router)**. Aplikasi ini menyajikan visualisasi peta choropleth interaktif, metrik pergerakan harga per suburb (SAL), leaderboard kinerja pasar, konteks makroekonomi (suku bunga kas RBA, inflasi, demografi sensus ABS, indeks sosio-ekonomi SEIFA, sekolah ACARA, dan statistik kriminalitas), serta transparansi kualitas data.

> [!NOTE]
> **Bukan Nasihat Keuangan:** Platform ini menyajikan data analitik dan statistik deskriptif untuk tujuan riset dan perbandingan pasar properti umum, bukan rekomendasi finansial atau investasi individual.

---

## 🔗 Ekosistem Repositori

Proyek ini terbagi menjadi 2 repositori:

| Repositori | Cakupan / Tanggung Jawab | Tautan |
| :--- | :--- | :---: |
| **`property-market-web`** *(Repo Ini)* | Frontend Next.js (App Router), Route Handlers, skema database Drizzle ORM, visualisasi peta & chart, dan integrasi UI. | *(Anda sedang di sini)* |
| **`property-market-api`** | Backend FastAPI, pipeline Machine Learning, data ingestion (CoreLogic/ABS/RBA/Domain), model prediksi harga & what-if scenario. | 🔗 [**GitHub: property-market-api**](https://github.com/komoya122/property-market-api) |

---

## 🏛️ Arsitektur Sistem

```text
Peramban Web (Client)
       │
       ▼
Next.js 15 App Router (Frontend UI + Server Components + Route Handlers)
       │
       ├─► PostgreSQL 16 + PostGIS (Drizzle ORM)
       │     ├─► Dimensi: dim_suburb (10.381 core suburbs), geo_suburb_polygon
       │     └─► Fakta: fact_property_sales, fact_census_demographics, 
       │                fact_seifa_indexes, fact_schools_acara, fact_crime_stats,
       │                fact_macro_cash_rate
       │
       ├─► Static TopoJSON Assets (CDN / public/data/geo/)
       │     └─► australia_suburbs.topojson (5.54 MB, shared-arcs mesh)
       │     └─► states/*.topojson (Per-state local drill-down)
       │     └─► suburb_centroids.json (Instant camera fly-to lookup)
       │
       └─► property-market-api (FastAPI ML Service via private network)
             └─► Proyeksi harga, scoring suburb, simulasi skenario what-if
```

---

## 💻 Prasyarat Sistem

Sebelum memulai, pastikan perangkat Anda telah terpasang:
- **Node.js** `>= 20.0.0` (Disarankan Node.js 22 LTS)
- **pnpm** `>= 9.0.0` (Disarankan `pnpm@12` via corepack: `corepack enable`)
- **Docker & Docker Compose** (Untuk database PostgreSQL 16 + PostGIS)
- **Git**

---

## 🚀 Panduan Onboarding Developer (Setup Cepat)

### Langkah 1: Kloning Repositori & Instal Dependensi
```bash
git clone https://github.com/komoya122/property-market-web.git
cd property-market-web
pnpm install
```

### Langkah 2: Konfigurasi Environment Variable
Salin berkas template environment:
```bash
cp .env.example .env.local
```
*Secara default, kredensial `.env.example` sudah disesuaikan untuk langsung terhubung ke container PostgreSQL Docker lokal pada port `5432`.*

---

## 🛠️ Menjalankan Lingkungan Pengembangan (2 Pilihan)

Terdapat dua cara untuk menjalankan aplikasi. **Pilih sesuai kebutuhan Anda:**

### 🌟 Pilihan A: Mode Pengembangan Lokal *(Sangat Direkomendasikan)*
> **Gunakan mode ini untuk koding sehari-hari.** Docker hanya menjalankan database PostgreSQL, sedangkan aplikasi Next.js berjalan di host Anda agar fitur **Hot-Reload / Fast Refresh** bekerja instan.

1. **Nyalakan Database PostgreSQL di Docker**:
   ```bash
   docker compose up -d db
   ```
   *Tunggu beberapa detik hingga database berstatus `healthy` (`docker compose ps`).*

2. **Inisialisasi Skema & Data Database (Hanya saat pertama kali / DB kosong)**:
   ```bash
   # Buat tabel-tabel di database dari file migrasi di drizzle/
   pnpm db:migrate

   # Isi data awal (Pilih salah satu):
   pnpm db:seed    # Opsi 1: Cepat (Mock data 5 suburb contoh, cocok untuk UI dev cepat)
   # ATAU
   pnpm db:ingest  # Opsi 2: Riil (10.381 core residential suburbs dari dataset resmi)
   ```

3. **Generate Aset Peta Geospasial (TopoJSON)**:
   ```bash
   pnpm geo:build
   ```
   *Perintah ini akan menyederhanakan shapefile dan menghasilkan file TopoJSON nasional di `public/data/geo/`.*

4. **Jalankan Next.js Development Server**:
   ```bash
   pnpm dev
   ```
   Buka peramban di: **[http://localhost:3000](http://localhost:3000)**.

---

### 🐳 Pilihan B: Mode Full Container Docker *(Pengujian Production / Staging)*
> **Gunakan mode ini jika Anda ingin menguji aplikasi berjalan sepenuhnya di dalam container Docker** persis seperti di server produksi.

1. **Build dan Jalankan Seluruh Container**:
   ```bash
   docker compose --profile full up -d --build
   ```
   *Perintah ini akan menyalakan container `db` (Postgres), menjalankan container `migrate` sekali untuk menerapkan migrasi, lalu menyalakan container `web` (Next.js standalone build). Kalau migrasi gagal, `web` tidak dinyalakan; cek dengan `docker compose logs migrate`. Service `migrate` dan `web` ada di profile `full`, jadi `docker compose up -d db` di Pilihan A tidak ikut membuild aplikasi.*

2. **Isi Data (Jika volume baru pertama kali dibuat)**:
   Skema sudah dibuat oleh container `migrate`. Isi datanya dari host:
   ```bash
   pnpm db:seed    # atau pnpm db:ingest
   ```

3. **Akses Aplikasi**:
   Aplikasi container dapat diakses langsung di: **[http://localhost:3000](http://localhost:3000)**.

---

## 🚢 Deployment (Staging)

Alurnya sama dengan Edugates:

1. Push ke `develop` → workflow **CI** jalan.
2. CI sukses → **Build & Deploy Property Market** membuild image, menjalankan smoke test, lalu push ke `registry.gitlab.com/interlaces-group/property-marketing/app` dengan tag `stg-<sha>` dan `staging` (`main` → `<sha>` dan `latest`).
3. Job deploy jalan di self-hosted runner VPS 2 (`/opt/apps/property-market/staging`): tulis `.env` dari secret, set `APP_IMAGE`, `docker compose pull`, migrasi lewat `docker compose run --rm migrate`, lalu `up -d` dan tunggu app healthy. Kalau migrasi gagal, container app lama tetap berjalan.

**Rollback:** jalankan workflow **Rollback** secara manual dengan tag image sebelumnya (misalnya `stg-abc1234`). Migrasi database tidak di-rollback, jadi setiap migrasi harus tetap kompatibel dengan rilis sebelumnya.

**Compose staging:** [`docker-compose.staging.yml`](./docker-compose.staging.yml) adalah cerminan `playbooks/deploy-property-market-staging.yml` di repo `ansible-interlace`. File di server dirender oleh Ansible, jadi ubah keduanya bersamaan.

**Secret GitHub Actions** yang dibutuhkan: `GL_REGISTRY_USER`, `GL_REGISTRY_TOKEN` (akses registry GitLab), dan `STG_ENV_FILE` (isi lengkap `.env` staging).

---

## ❓ FAQ & Troubleshooting

### Q1: Mengapa port 3000 menampilkan halaman welcome lama dan port 3001 menampilkan halaman slicing baru?
**Penyebab:**
Container Docker `web` sedang berjalan di latar belakang dan mengunci port 3000, lalu Anda menjalankan `pnpm dev` di terminal lokal. Karena port 3000 sudah terpakai oleh Docker, Next.js otomatis berpindah ke port 3001.

**Solusi:**
Jika ingin koding lokal dengan hot-reload:
```bash
# Matikan container web di Docker (biarkan container db tetap menyala)
docker compose --profile full stop web

# Jalankan server lokal
pnpm dev
```
Sekarang server lokal Anda akan kembali berjalan di **`http://localhost:3000`**.

---

### Q2: Apakah perlu migrate / push database setiap kali menyalakan Docker?
**TIDAK.**
Database menggunakan persistent volume Docker (`pgdata`). Seluruh skema tabel dan data yang sudah diisi akan tersimpan permanen meskipun container di-stop atau laptop dimatikan.

**Anda hanya perlu menjalankan `pnpm db:migrate` jika:**
1. Baru pertama kali clone repo di perangkat baru.
2. Volume Docker sengaja dihapus (`docker compose down -v`).
3. Ada file migrasi baru di `drizzle/` setelah `git pull`.

**Mengubah skema:** edit [`src/lib/db/schema.ts`](./src/lib/db/schema.ts), lalu buat file migrasi dan commit bersama perubahan skemanya:
```bash
pnpm db:generate --name <deskripsi_singkat>   # contoh: add_suburb_index
pnpm db:migrate
```
Staging menjalankan file migrasi yang sama lewat container `migrate`. Jangan pakai `pnpm db:push` di database yang dikelola migrasi, karena hasilnya tidak tercatat dan migrasi berikutnya bisa gagal.

**Database lama yang dibuat dengan `db:push`:** `pnpm db:migrate` akan gagal dengan error `already exists`. Kosongkan volume sekali (`docker compose down -v`, data lokal hilang), lalu jalankan migrasi dan seed ulang.

---

### Q3: Port 5432 sudah dipakai (`Bind for 0.0.0.0:5432 failed: port is already allocated`)?
Ada Postgres lain yang memakai port 5432. Jalankan database di port lain, lalu samakan port di `DATABASE_URL` pada `.env.local`:
```bash
DB_PORT=5433 docker compose up -d db
```
`.env.local` hanya dibaca oleh Next.js. Perintah database dari host (`pnpm db:migrate`, `db:seed`, `db:ingest`) membaca environment shell, jadi export URL-nya dulu di terminal yang sama:
```bash
export DATABASE_URL=postgresql://postgres:local_dev_password@localhost:5433/property_market
pnpm db:migrate
```
Database hanya bisa diakses dari mesin sendiri (`127.0.0.1`), tidak dari jaringan.

---

### Q4: Volume lama dari image `postgis/postgis:16-3.4-alpine`?
Image sekarang `16-3.5-alpine`. Versi mayor PostgreSQL sama, jadi volume `pgdata` tetap bisa dipakai. Setelah container jalan, perbarui extension PostGIS sekali:
```bash
docker compose exec db psql -U postgres -d property_market -c "ALTER EXTENSION postgis UPDATE;"
```

---

### Q5: Error `ERR_PNPM_IGNORED_BUILDS` saat `docker compose build`?
Pastikan Anda sudah menarik commit terbaru. Pengaturan `pnpm-workspace.yaml` telah menonaktifkan build scripts native yang tidak dibutuhkan di Docker (`better-sqlite3: false`, `msgpackr-extract: false`), dan `Dockerfile` telah dilengkapi opsi `--ignore-scripts`.

---

## 📜 Daftar Perintah (Scripts Cheatsheet)

| Perintah | Deskripsi |
| :--- | :--- |
| `pnpm dev` | Menjalankan Next.js development server lokal dengan Hot-Reload (port 3000) |
| `pnpm build` | Membangun bundel produksi Next.js (*standalone build*) |
| `pnpm start` | Menjalankan server aplikasi Next.js hasil build produksi |
| `pnpm lint` | Memeriksa kepatuhan kode dengan ESLint (`eslint src tests`) |
| `pnpm typecheck` | Memeriksa validitas tipe TypeScript (`tsc --noEmit`) |
| `pnpm test` | Menjalankan unit test dan contract test dengan Vitest |
| `pnpm test:watch` | Menjalankan Vitest dalam mode interaktif *watch* |
| `pnpm test:e2e` | Menjalankan pengujian end-to-end dengan Playwright |
| **`pnpm db:generate`** | Membuat file migrasi SQL baru di `drizzle/` dari perubahan `schema.ts` |
| **`pnpm db:migrate`** | Menerapkan file migrasi di `drizzle/` ke database |
| `pnpm db:push` | Menyinkronkan skema langsung tanpa file migrasi. Hanya untuk eksperimen di database sekali pakai |
| `pnpm build:migrate` | Membundle `scripts/migrate.ts` menjadi `dist/migrate.mjs` (dipakai di image Docker) |
| **`pnpm db:seed`** | Mengisi data dummy pengujian cepat (5 mock suburbs) |
| **`pnpm db:ingest`** | Menjalankan ETL Ingestion lengkap (10.381 core residential suburbs dari dataset resmi) |
| **`pnpm geo:build`** | Mengompilasi Shapefile ABS ke TopoJSON teroptimasi (`<= 6 MB`) di `public/data/geo/` |

---

## 📚 Tautan Dokumentasi Lanjutan

Dokumentasi detail mengenai arsitektur, data, dan pipeline teknis:

- 🗺️ [**Dokumentasi Pipeline Geospasial TopoJSON [BE 03]**](./docs/pipeline/geospatial-topojson.md) — Simplifikasi topologis poligon suburb Visvalingam & kompresi bundle <= 6 MB.
- 📂 [**Dokumentasi Pipeline ETL Ingestion Data [BE 02]**](./docs/pipeline/etl-ingestion.md) — Kriteria *Invariant Population Filter* (10.381 suburbs) dan kamus data.
- 🗄️ [**Panduan Migrasi & Seeding Database**](./docs/migration-db/README.md) — Detail skema tabel Drizzle ORM, query client, dan PostgreSQL 16.
- 📖 [**SOP Development & Git Workflow**](./docs/development/README.md) — Standar branch, micro-commits, konvensi PR, dan aturan CI.
- 🎨 [**Design System & UI Guidelines**](./docs/DESIGN.md) — Token warna (Light/Dark/Choropleth map), tipografi, dan aksesibilitas WCAG 2.2 AA.
- 🤖 [**Agent & Architecture Boundaries**](./docs/AGENTS.md) — Panduan integrasi kode antara modul web dan backend/AI model.

---

## 🤝 Alur Kontribusi Git

1. Buat branch fitur dari `Develop`:
   ```bash
   git checkout -b feat/nama-fitur
   ```
2. Buat commit terstruktur secara berkala (*micro-commits*):
   ```bash
   git commit -m "feat(scope): deskripsi perubahan ringkas"
   ```
3. Sebelum push, pastikan linting, types, dan unit test lolos:
   ```bash
   pnpm lint && pnpm typecheck && pnpm test
   ```
4. Buka Pull Request (PR) ke branch `Develop` untuk di-review oleh rekan tim.
