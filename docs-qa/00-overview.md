# Tahap 1: Pemetaan Struktur Aplikasi (`00-overview.md`)

**Proyek:** `property-market-web` (PropMark — Australia Property Market Intelligence Platform)
**Tanggal Analisis:** 28 Desember 2026
**Status Dokumen:** Tahap 1 Selesai — Menunggu Konfirmasi untuk Tahap 2

---

## 1. Tech Stack & Cakupan Repositori

| Aspek | Temuan | Status | Bukti |
|---|---|---|---|
| Cakupan Repo | **Fullstack tunggal** (Frontend + Backend API Routes + Schema/Migration/Seed Database) | TERKONFIRMASI | `package.json:1-58`, `src/app/`, `src/app/api/`, `src/lib/db/`, `drizzle/` |
| Framework Web | Next.js `^15.3.0` (App Router), React `^19.0.0`, TypeScript `^5.8.2` | TERKONFIRMASI | `package.json:27-35, 56` |
| Styling | CSS Modules & Global Design Tokens (`src/styles/tokens.css`, tanpa Tailwind) | TERKONFIRMASI | `package.json:26-57` (tidak ada dependency Tailwind), `src/components/profile/profileLayout.module.css` |
| Validasi | Zod `^4.6.6` | TERKONFIRMASI | `package.json:35`, `src/lib/validators/` |
| Visualisasi Peta | `d3-geo` `^3.1.2`, `topojson-client` `^3.1.0`, `mapshaper` `^0.7.101` | TERKONFIRMASI | `package.json:27, 34, 53` |
| ORM & Driver DB | Drizzle ORM `^0.45.4` + `postgres` `^3.4.5` + `drizzle-kit` `^0.30.5` | TERKONFIRMASI | `package.json:28, 30, 48`, `src/lib/db/schema.ts` |
| Database Engine | PostgreSQL 16 + PostGIS 3.5 (`postgis/postgis:16-3.5-alpine` via Docker Compose) | TERKONFIRMASI | `docker-compose.yml:4, 10-12` |
| Testing | Vitest `^3.0.7` (unit/contract), Playwright `^1.51.0` (E2E) | TERKONFIRMASI | `package.json:45, 57`, `tests/` |
| Package Manager & Runtime | `pnpm@12.23.0`, Node.js `>=20.0.0` | TERKONFIRMASI | `package.json:5, 7-9` |
| Next.js Middleware (`middleware.ts`) | **Tidak ada** `middleware.ts` baik di root maupun di `src/middleware.ts`; proteksi halaman dilakukan di Server Component Layout `src/app/(app)/layout.tsx` dan helper `requireAuth`/`requireAdmin` | TERKONFIRMASI | Pengecekan file `middleware.ts` (`False`) & `src/middleware.ts` (`False`), `src/app/(app)/layout.tsx:12-40`, `src/lib/auth/session.ts:141-182` |

---

## 2. Sumber Menu & Mekanisme Navigasi

- **Sumber menu utama (Sidebar):** **Statis (hardcoded)** di array `DEFAULT_NAV_ITEMS` pada komponen klien `src/components/navigation/Sidebar.tsx:27-56` dan dirender di `src/components/navigation/Sidebar.tsx:408`.
- **Menu dinamis dari database / API / seeder:** **TIDAK DITEMUKAN**. Tidak ada tabel menu di `src/lib/db/schema.ts` (hanya terdapat 12 tabel domain & auth).
- **Navigasi profil di Sidebar:** Tautan avatar profil pengguna di bagian bawah Sidebar mengarah statis ke `/profile` (`src/components/navigation/Sidebar.tsx`). Tombol Logout sudah tidak berada di Sidebar.

---

## 3. Daftar Module > Menu > Sub Menu > Halaman

### Ringkasan Kuantitas

| Module | Jumlah Menu di Sidebar | Jumlah Halaman Aktif (Route) | Sub Menu / Tab Internal | Placeholder Kosong (`.gitkeep`) | Endpoint API Terkait |
|---|---:|---:|---:|---:|---:|
| 1. Publik & Autentikasi | 0 | 3 | 0 | 1 | 5 |
| 2. Market Explorer & Suburb Detail | 1 aktif (+1 `#`) | 2 | 5 (view/panel internal) | 0 | 7 |
| 3. Price Prediction | 1 aktif | 1 | 2 tab internal | 0 | 0 (TIDAK DITEMUKAN API prediksi) |
| 4. Profil Pengguna, Preferensi & Watchlist | 0 (via avatar) | 1 | 4 kartu/section | 2 | 2 (Watchlist) + 2 (Auth/Prefs) |
| 5. Administrasi | 0 | 0 (UI belum ada) | 0 | 1 | 3 |
| 6. Sistem & Penanganan Error | 0 | 4 boundary/error | 0 | 0 | 1 (`health`) |
| 7. Data Map *(item sidebar belum aktif)* | 1 (`href: "#"`) | 0 | 0 | 0 | 0 |
| **Total** | **2 aktif + 2 `#`** | **7 halaman + 4 error** | **—** | **4** | **18 route API** |

### Detail Hierarki & Hak Akses

| Module | Menu / Item Sidebar | Sub Menu / Tab / Section | Route / URL | File Halaman | Role / Permission | Status |
|---|---|---|---|---|---|---|
| 1. Publik & Autentikasi | — | Landing Page | `/` | `src/app/(public)/page.tsx` | Publik (Guest / User / Admin) | TERKONFIRMASI |
| 1. Publik & Autentikasi | — | Login | `/login` | `src/app/(public)/login/page.tsx` | Publik | TERKONFIRMASI |
| 1. Publik & Autentikasi | — | Register | `/register` | `src/app/(public)/register/page.tsx` | Publik | TERKONFIRMASI |
| 2. Market Explorer | `Market Explorer` | Peta Nasional/State, 4 KPI Cards, Leaderboard (`Ranking` / `Tiers` / `Trend`), Filter `Quality & Risk` | `/market` | `src/app/(app)/market/page.tsx` | Authenticated (`user`, `admin`) via `(app)/layout.tsx` | TERKONFIRMASI |
| 2. Market Explorer | `Suburb Profile` *(link `#`)* | — | `#` (tidak aktif) | — | — | TERKONFIRMASI (`Sidebar.tsx:43-48`) |
| 2. Market Explorer | — *(diakses via peta/search/watchlist)* | Detail Suburb (Overview, Price Trend `3Y/5Y/10Y`, Gross Yield & Vacancy, Forecast, People, SEIFA, Crime, Watchlist) | `/suburbs/[code]` | `src/app/(app)/suburbs/[code]/page.tsx` | Authenticated (`user`, `admin`) via `(app)/layout.tsx` | TERKONFIRMASI |
| 3. Price Prediction | `Price Prediction` | Tab `Property Price` & Tab `Price Forecast` | `/prediction` | `src/app/(app)/prediction/page.tsx` | Authenticated (`user`, `admin`) via `(app)/layout.tsx` | TERKONFIRMASI |
| 4. Profil Pengguna | — *(via avatar bawah Sidebar)* | `Account information`, `My watchlist`, `App preferences`, `Security & session` | `/profile` | `src/app/(app)/profile/page.tsx` | Authenticated (`user`, `admin`) via `(app)/layout.tsx` | TERKONFIRMASI |
| 5. Administrasi | — | Belum ada halaman UI | — | `src/app/(admin)/admin/.gitkeep` | API saja: khusus `admin` via `requireAdmin()` (`src/lib/auth/session.ts:161-182`) | TERKONFIRMASI |
| 6. Sistem & Error | — | Not Found (`404`) | URL tak terdaftar | `src/app/not-found.tsx` | Semua | TERKONFIRMASI |
| 6. Sistem & Error | — | Root Error (`500`) | Error runtime | `src/app/error.tsx` | Semua | TERKONFIRMASI |
| 6. Sistem & Error | — | Global Error (`500`) | Error root layout | `src/app/global-error.tsx` | Semua | TERKONFIRMASI |
| 6. Sistem & Error | — | Profile Error Boundary | Error di `/profile` | `src/app/(app)/profile/error.tsx` | Authenticated | TERKONFIRMASI |
| 7. Data Map *(stub)* | `Data Map` *(link `#`)* | — | `#` (tidak aktif) | — | — | TERKONFIRMASI (`Sidebar.tsx:50-55`) |

---

## 4. Halaman / Route yang Tidak Muncul di Menu Utama (`DEFAULT_NAV_ITEMS`)

| Route / Path | Alasan Tidak Muncul di Menu Sidebar | Status | Bukti |
|---|---|---|---|
| `/` | Halaman landing publik (di luar shell aplikasi) | TERKONFIRMASI | `src/app/(public)/page.tsx` |
| `/login` | Halaman autentikasi (diakses dari Landing Page) | TERKONFIRMASI | `src/app/(public)/login/page.tsx` |
| `/register` | Halaman pendaftaran (diakses dari Landing Page / Login) | TERKONFIRMASI | `src/app/(public)/register/page.tsx` |
| `/suburbs/[code]` | Halaman detail dinamis; diakses dari peta, autocomplete, atau watchlist (item sidebar `Suburb Profile` masih `href: "#"`) | TERKONFIRMASI | `src/app/(app)/suburbs/[code]/page.tsx`, `Sidebar.tsx:43-48` |
| `/profile` | Tidak ada di `DEFAULT_NAV_ITEMS`; diakses melalui klik ikon/blok avatar pengguna di bagian bawah Sidebar | TERKONFIRMASI | `src/app/(app)/profile/page.tsx`, `Sidebar.tsx` |
| `src/app/(admin)/admin/.gitkeep` | Folder placeholder kosong, belum ada `page.tsx` | TERKONFIRMASI | Daftar file `src/app` |
| `src/app/(app)/compare/.gitkeep` | Folder placeholder kosong, belum ada `page.tsx` | TERKONFIRMASI | Daftar file `src/app` |
| `src/app/(app)/watchlist/.gitkeep` | Folder placeholder kosong, belum ada `page.tsx` | TERKONFIRMASI | Daftar file `src/app` |
| `src/app/(public)/suburb/[code]/.gitkeep` | Folder placeholder kosong, belum ada `page.tsx` | TERKONFIRMASI | Daftar file `src/app` |

---

## 5. Daftar Endpoint API Backend (Ringkasan)

Ditemukan **18 file `route.ts`** di `src/app/api/`:
- **Auth (5):** `login`, `logout`, `me`, `preferences`, `signup` (`src/app/api/auth/*/route.ts`)
- **Suburbs & Analytics (7):** `autocomplete`, `leaderboard`, `states`, `states/trends`, `years`, `[code]/preview`, `[code]/quick-inspect` (`src/app/api/suburbs/**/route.ts`)
- **Watchlist (2):** `watchlist/route.ts`, `watchlist/[id]/route.ts`
- **Admin (3):** `admin/overview/route.ts`, `admin/users/route.ts`, `admin/users/[id]/route.ts`
- **Health (1):** `health/route.ts`

---

## 6. Folder & File yang Belum Dianalisis (Untuk Tahap 2–4)

- Seluruh isi komponen UI di `src/components/` (`auth/`, `data-quality/`, `errors/`, `filters/`, `home/`, `landing/`, `map/`, `prediction/`, `profile/`, `suburb/`, `ui/`) — baru sebagian dibaca (`Sidebar.tsx`).
- Seluruh detail handler API di `src/app/api/**` (validasi, status code, side effects, rate limit).
- Seluruh file query & schema detail di `src/lib/db/schema.ts`, `src/lib/db/queries/*`, `src/lib/validators/*`, `src/lib/auth/password.ts`, `src/lib/rate-limit.ts`.
- File migrasi SQL & seed di `drizzle/*.sql`, `src/lib/db/seed.ts`, `src/lib/db/seed-admin.ts`.
- Script pipeline & operasional di `scripts/` (`ingest-pipeline.ts`, `generate-topojson.ts`, dll.) serta `contracts/`, `docs/`, dan `tests/`.
- Logika tersembunyi (view, trigger, stored procedure, cron, webhook, integrasi eksternal) — akan diperiksa pada Tahap 3 & `04-database.md`.
