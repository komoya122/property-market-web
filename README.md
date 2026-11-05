# Property Market Web

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-0.45-green?logo=drizzle)](https://orm.drizzle.team/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16_PostGIS-blue?logo=postgresql)](https://www.postgresql.org/)
[![Vitest](https://img.shields.io/badge/Vitest-3.0-yellow?logo=vitest)](https://vitest.dev/)

Platform web analitik pasar properti Australia berbasis **Next.js (App Router)**. Aplikasi ini menyajikan peta choropleth interaktif, metrik pertumbuhan harga per suburb/SAL, perbandingan lintas wilayah, konteks makroekonomi (suku bunga RBA, inflasi, demografi sensus ABS, indeks SEIFA, sekolah ACARA, dan statistik kriminalitas), serta transparansi kualitas data.

> [!NOTE]
> **Bukan Nasihat Keuangan:** Platform ini menyajikan data analitik dan statistik deskriptif untuk tujuan informasi umum dan riset pasar, bukan rekomendasi finansial atau investasi individual.

---

## 🔗 Ekosistem Repository

Proyek ini terbagi menjadi 2 repositori utama:

| Repositori | Cakupan / Tanggung Jawab | Tautan |
| :--- | :--- | :---: |
| **`property-market-web`** *(Repo Ini)* | Frontend Next.js (App Router), Route Handlers, skema database Drizzle ORM, visualisasi peta & chart, dan integrasi UI. | *(Anda sedang di sini)* |
| **`property-market-api`** | Backend FastAPI, pipeline Machine Learning, data ingestion (CoreLogic/ABS/RBA/Domain), model prediksi harga & what-if scenario. | 🔗 [**GitHub: property-market-api**](https://github.com/komoya122/property-market-api) |

> Untuk arsitektur pipeline data, model machine learning, atau spesifikasi OpenAPI backend, silakan merujuk langsung ke repositori [**property-market-api**](https://github.com/komoya122/property-market-api).

---

## 🏛️ Arsitektur Singkat

```text
Browser (Klien Web)
       │
       ▼
Next.js 15 App Router (Frontend + Server Components + Route Handlers)
       │
       ├─► PostgreSQL 16 + PostGIS (Drizzle ORM)
       │     └─► Tabel Dimensi: dim_suburb, geo_suburb_polygon
       │     └─► Tabel Fakta: sales, census, seifa, schools, crime, cash_rate
       │
       └─► property-market-api (FastAPI / ML Service via private network)
             └─► Proyeksi harga, scoring suburb, simulasi skenario what-if
```

---

## 💻 Prasyarat Sistem

- **Node.js** `>= 20.0.0` (Disarankan Node.js 22 LTS)
- **pnpm** `>= 9.0.0` (Disarankan `pnpm@12` via corepack)
- **Docker & Docker Compose** (Untuk menjalankan PostgreSQL 16 + PostGIS lokal)

---

## 🚀 Panduan Memulai Cepat (Quick Start)

### 1. Kloning Repositori & Instal Dependensi
```bash
git clone https://github.com/komoya122/property-market-web.git
cd property-market-web
pnpm install
```

### 2. Konfigurasi Environment Variable
Salin berkas `.env.example` ke `.env.local`:
```bash
cp .env.example .env.local
```
Sesuaikan konfigurasi jika diperlukan (secara default sudah terhubung ke database lokal port `5432`).

### 3. Jalankan Database Lokal (Docker)
Jalankan kontainer PostgreSQL 16 dengan ekstensi PostGIS:
```bash
docker compose up -d db
```
*Pastikan kontainer berstatus sehat (`healthy`) dengan memeriksa `docker compose ps`.*

### 4. Setup Skema Database & Data Awal (Seeding)
Terapkan skema tabel Drizzle dan masukkan dummy data pengujian:
```bash
# Sinkronkan skema tabel ke database
pnpm db:push

# Masukkan data dummy awal (NSW, VIC, dsb.)
pnpm db:seed
```

### 5. Jalankan Aplikasi di Mode Pengembangan
```bash
pnpm dev
```
Buka peramban di [http://localhost:3000](http://localhost:3000).

---

## 🛠️ Daftar Perintah (Scripts Cheatsheet)

| Perintah | Deskripsi |
| :--- | :--- |
| `pnpm dev` | Menjalankan server pengembangan Next.js (port 3000) |
| `pnpm build` | Membangun bundel produksi (*standalone output*) |
| `pnpm start` | Menjalankan server aplikasi hasil build produksi |
| `pnpm lint` | Memeriksa kerapian dan aturan kode dengan ESLint |
| `pnpm typecheck` | Memeriksa integritas tipe TypeScript (`tsc --noEmit`) |
| `pnpm test` | Menjalankan pengujian unit & kontrak API dengan Vitest |
| `pnpm test:watch` | Menjalankan pengujian interaktif (Vitest watch mode) |
| `pnpm test:e2e` | Menjalankan pengujian end-to-end dengan Playwright |
| `pnpm db:push` | Mendorong perubahan skema `src/lib/db/schema.ts` langsung ke DB |
| `pnpm db:generate` | Membuat berkas migrasi SQL baru di direktori `drizzle/` |
| `pnpm db:migrate` | Menerapkan migrasi tertunda ke database PostgreSQL |
| `pnpm db:seed` | Mengisi data dummy awal (*suburbs, polygons, sales, metrics*) |
| `pnpm types:generate` | Mengenerate ulang tipe TypeScript dari `contracts/openapi.json` |

---

## 📚 Panduan Lengkap & Dokumentasi

Dokumentasi detail mengenai standar tim, arsitektur, dan database tersimpan di direktori [`docs/`](./docs/):

- 📖 [**SOP Development & Git Workflow**](./docs/development/README.md) — Aturan percabangan Git, micro-commits, konvensi PR, dan alur GitHub Actions (CI).
- 🗄️ [**Panduan Migrasi & Seeding Database**](./docs/migration-db/README.md) — Cara mengelola skema Drizzle ORM, migrasi SQL, dan pengisian dataset.
- 📋 [**General Project SOP**](./docs/General-SOP.md) — Standar umum fase pengembangan, DoR, DoD, dan aturan peer review tim.
- 🎨 [**Design System & UI Guidelines**](./docs/DESIGN.md) — Palet warna (Light/Dark/Choropleth), token UI, dan aksesibilitas WCAG 2.2 AA.
- 🤖 [**Agent & Architecture Boundaries**](./docs/AGENTS.md) — Batasan tanggung jawab kode antara modul web dan backend/AI model.
- 📐 [**Panduan Implementasi Arsitektur**](./docs/Property%20Market%20App%20Panduan%20Implementasi.md) — Spesifikasi teknis arsitektur sistem dan visualisasi data.

---

## 🤝 Kontribusi & Alur Kerja

1. Selalu buat branch baru dari `Develop` (`git checkout -b feat/nama-fitur`).
2. Jangan pernah melakukan push langsung ke `main` atau `Develop`.
3. Buat Pull Request (PR) ke branch `Develop` dan pastikan minimal 1 approval dari rekan tim serta status CI GitHub Actions hijau (✅).
4. Jika CI mengalami kegagalan sistem/infrastruktur, buat GitHub Issue agar tim DevOps dapat menindaklanjutinya.
