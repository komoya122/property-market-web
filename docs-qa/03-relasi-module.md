# Tahap 4: Dampak Antar Module & Risiko Pengujian (`03-relasi-module.md`)

**Proyek:** `property-market-web` (PropMark — Australia Property Market Intelligence Platform)
**Tanggal Analisis:** 28 Desember 2026
**Status Dokumen:** Tahap 4 Selesai (Lengkap bersama `04-database.md`)

---

## 1. Aliran Data Lintas Module

| Data Sumber | Dibuat / Diubah di Module | Dipakai di Module / Halaman Lain | Mekanisme Penyebaran | Status | Bukti |
|---|---|---|---|---|---|
| `app.users` & `app.sessions` (`pm_session` cookie) | Auth (`/register`, `/login`, `/api/auth/logout`, `/api/admin/users/[id]`) | Seluruh `(app)/*` (`/market`, `/profile`, `/suburbs/[code]`, `/prediction`), `/`, `/login`, `/register`, seluruh endpoint `requireAuth()` / `requireAdmin()` | `getSessionUser()` memvalidasi cookie `pm_session` + `is_active = true` + `expires_at > NOW()`; `ProtectedAppLayout` menyuntikkan ke `AuthSessionContext` dan `Sidebar` | TERKONFIRMASI | `session.ts:97-182`, `(app)/layout.tsx:16-43`, `Sidebar.tsx:177-220` |
| `app.preferences` (`default_state`, `default_property_type`, `theme`) | Auth (`/register` auto-insert default) & Profil (`/profile` via `PATCH /api/auth/preferences`) | `/market` (`useDashboardState`), `/prediction` (`PricePredictionClient`), `/suburbs/[code]` (fallback bila `?type=` kosong), seluruh layout via `AuthSessionProvider` (`data-theme`, `.dark`, `localStorage`) | Server `(app)/layout.tsx` membaca `getUserPreferences(user.id)` tiap request -> diteruskan ke `AuthSessionProvider`; `AppPreferencesCard` memanggil `router.refresh()` setelah simpan | TERKONFIRMASI | `queries/auth.ts:154-166, 207-246`, `(app)/layout.tsx:22-30`, `AuthSessionContext.tsx:32-47`, `useDashboardState.ts:31-42`, `PricePredictionClient.tsx:41-52`, `suburbs/[code]/page.tsx:19-34` |
| `app.watchlist_suburbs` (`sal_code_2021`, `notes`) | Backend `/api/watchlist*` (belum ada tombol tulis di UI) | `/profile` (`WatchlistCard` menampilkan harga median & YoY dari `fact_property_sales` + link ke `/suburbs/[code]`) | `listUserWatchlist()` melakukan inner join ke `dim_suburb` + `fact_seifa_indexes` + query `fact_property_sales` | TERKONFIRMASI | `queries/watchlist.ts:28-119`, `profile/page.tsx:40-41`, `WatchlistCard.tsx:42-98` |
| `dim_suburb` & `fact_*` (`sales`, `seifa`, `census`, `schools`, `crime`) | Script offline `scripts/ingest-pipeline.ts` & `src/lib/db/seed.ts` | `/` (`LandingHero` autocomplete), `/market` (KPI, peta, leaderboard), `/suburbs/[code]` (semua kartu), `/prediction` (autocomplete suburb), `/profile` (`WatchlistCard`), `/api/admin/overview` | Query SQL Drizzle di `queries/analytics.ts`, `queries/watchlist.ts`, `queries/admin.ts` | TERKONFIRMASI | `queries/analytics.ts`, `scripts/ingest-pipeline.ts:240-575` |
| TopoJSON Geospasial (`public/data/geo/*.topojson`) | Build script `scripts/generate-topojson.ts` | `/market` (`AustraliaMap`, `StateSuburbMap`, `StateLocator`) | Fetch statis client-side oleh `topojsonLoader.ts`, dicocokkan dengan `salCode2021` dari `/api/suburbs/leaderboard` | TERKONFIRMASI | `topojsonLoader.ts`, `AustraliaMap.tsx` |

---

## 2. Diagram Mermaid — Relasi Antar Module

```mermaid
flowchart TD
    INGEST["Ingest & Seed (dim_suburb, fact_*, public/data/geo)"] --> SUBDB["Data Pasar & Suburb (public schema + TopoJSON)"]
    AUTH["Module Auth (/login, /register, /api/auth/*)"] -->|Buat & validasi| SESS["app.users & app.sessions"]
    AUTH -->|Auto-create default| PREF["app.preferences"]
    PROF["Module Profile (/profile)"] -->|PATCH /api/auth/preferences| PREF
    PROF -->|POST /api/auth/logout| SESS
    SESS -->|Auth Guard| MKT["Module Market Explorer (/market)"]
    SESS -->|Auth Guard| SUBD["Module Suburb Detail (/suburbs/[code])"]
    SESS -->|Auth Guard| PRD["Module Price Prediction (/prediction)"]
    SESS -->|Auth Guard| PROF
    PREF -->|Default state, propertyType, theme| MKT
    PREF -->|Default state, propertyType, theme| PRD
    PREF -->|Fallback propertyType & theme| SUBD
    SUBDB -->|Autocomplete, Leaderboard, Quick Inspect| MKT
    SUBDB -->|Quick Inspect & Charts| SUBD
    SUBDB -->|Autocomplete saja| PRD
    SUBDB -->|Join harga & SEIFA| WL["Watchlist (app.watchlist_suburbs)"]
    WL -->|Tampil di My watchlist| PROF
    PROF -->|Klik item watchlist| SUBD
    SUBD -->|Klik View on map| MKT
    ADM["Admin API (/api/admin/*)"] -->|Nonaktif / ubah role -> Hapus semua sesi| SESS
```

---

## 3. Skenario End-to-End Prioritas QA (Urutan Risiko Tertinggi)

| Prioritas | Skenario End-to-End | Modul Terlibat | Risiko Jika Gagal | Status |
|---|---|---|---|---|
| **1 (P0)** | **Proteksi Akses & Siklus Sesi Penuh:** Akses langsung `/market`, `/profile`, `/suburbs/13156` tanpa login -> dilempar ke `/` -> login via `/login` -> verifikasi semua halaman terbuka & nama avatar sesuai -> klik Sign out di `/profile` -> akses ulang `/market` harus kembali ditolak ke `/`. | Publik, Auth, Sidebar, Profile, Guard `(app)` | Kebocoran halaman internal ke pengguna tidak terautentikasi atau sesi gagal terhapus saat logout | TERKONFIRMASI |
| **2 (P0)** | **Sinkronisasi App Preferences Lintas Halaman & Lintas Browser:** Login di Browser A -> ubah `Default state` (`QLD`), `Default property type` (`Units`), `Theme` (`Dark`) di `/profile` -> `Save changes` -> buka `/market` (harus langsung `QLD` & `Units`) -> login akun sama di Browser B/Incognito (tema `Dark` & preferensi harus langsung aktif dari DB). | Profile, Layout `(app)`, AuthSessionContext, Market Explorer | Preferensi user tersimpan di DB tapi diabaikan oleh halaman lain / browser baru | TERKONFIRMASI |
| **3 (P0)** | **Alur Eksplorasi Geografis Lintas Halaman:** Search suburb di Landing Page (`/`) saat belum login -> redirect ke `/login?next=...` -> login sukses -> otomatis mendarat di `/market` dengan suburb terseleksi -> klik `View Suburb Profile` (`/suburbs/[code]`) -> ganti `Houses/Units` & cek chart `3Y/5Y/10Y` -> klik `View on map` kembali ke `/market` (suburb langsung aktif tanpa men-trigger ulang kotak search). | Landing, Login, Market Explorer, Suburb Detail | Parameter query `?next=`, `?type=`, `?sal=`, `?state=` hilang atau menyebabkan state peta tidak sinkron | TERKONFIRMASI |
| **4 (P0)** | **Ketahanan Error Database / Server 500 & 404:** Simulasikan HTTP `500` / database mati saat akses `/market` atau `/profile` -> verifikasi tampil halaman `Error 500` / `ProfileLoadErrorCard` (bukan stacktrace Next.js) -> nyalakan kembali DB & klik `Try again`. Lalu akses URL acak -> tampil halaman `404`. | `(app)/layout.tsx`, `/market`, `/profile`, `error.tsx`, `not-found.tsx` | Crash aplikasi / layar error teknis terbuka ke user akhir | TERKONFIRMASI |
| **5 (P1)** | **Registrasi Akun Baru & Auto-Provisioning:** Daftar akun baru di `/register` -> pastikan akun dapat login ulang, `app.preferences` otomatis terbuat, dan Watchlist di `/profile` menampilkan empty state *No suburbs yet* + tombol *Explore the market*. | Register, Auth DB Transaction, Profile | User baru gagal membuka `/profile` atau `/market` karena baris preferensi belum terbuat | TERKONFIRMASI |
| **6 (P1)** | **Admin Revoke Sesi via API (jika diuji QA Backend/API):** Nonaktifkan user / ubah role user lewat `PATCH /api/admin/users/[id]` menggunakan token admin -> pastikan semua sesi user target di `app.sessions` langsung terhapus dan login ulang ditolak `403`. | Admin API, Auth, Session | User yang sudah dinonaktifkan admin masih bisa mengakses aplikasi selama sisa 7 hari masa cookie | TERKONFIRMASI |

---

## 4. Daftar Potensi Bug & Ketidaksesuaian yang Ditemukan di Codebase

| Kategori | Temuan di Kode | Dampak bagi QA / User | Status | Bukti |
|---|---|---|---|---|
| **Mismatch Validasi / Field Tidak Dipakai** | Checkbox **`Remember me on this device`** di `LoginForm` tidak pernah dikirim ke `/api/auth/login`; cookie `pm_session` selalu berdurasi tetap **7 hari**. | QA tidak bisa menguji perbedaan sesi pendek vs *remember me*; label UI berpotensi menyesatkan user. | TERKONFIRMASI | `LoginForm.tsx:24, 69-74, 224-232`, `session.ts:9` |
| **Mismatch Validasi Username Register** | Frontend `RegisterForm` menguji `USERNAME_REGEX` (`/^[a-z0-9_.]+$/`) pada `username.trim()` **sebelum** `.toLowerCase()`, sedangkan backend `signupSchema` melakukan `.toLowerCase()` lebih dulu. | Mengetik huruf kapital di field username `/register` akan ditolak di UI meskipun API backend menerima dan menormalisasinya. | TERKONFIRMASI | `RegisterForm.tsx:94-99`, `auth.ts:8-17` |
| **Fitur Backend Tanpa UI** | Endpoint **`/api/watchlist`** (`POST`, `PATCH` notes, `DELETE`) lengkap di backend, tetapi **belum ada tombol** tambah/hapus/edit catatan watchlist di `/market` maupun `/suburbs/[code]`, dan kolom `notes` tidak dirender di `WatchlistCard`. | QA UI tidak dapat mengisi atau menghapus Watchlist melalui browser (hanya dapat diuji lewat API/DB seed). | TERKONFIRMASI | `watchlist/route.ts`, `watchlist/[id]/route.ts`, `WatchlistCard.tsx`, pengecekan `Select-String /api/watchlist` |
| **Filter Query Dikirim Lokal, Bukan ke API** | `FilterQualityRisk` memiliki slider `Max Median Price` (`0.5–5.0`M) & `IRSAD` (`1–10`) dan API `/api/suburbs/leaderboard` mendukung parameter `max_price`, `min_seifa`, `observed_only`, `min_inputs`, `suburbs`. Namun `/market` selalu fetch `limit=10000` tanpa filter tersebut lalu menyaringnya di klien—dan multi-select `suburbs` pada `FilterQualityRisk` belum dicek di fungsi `filterQualitySuburbs()`. | Memilih filter spesifik `Suburb` di dalam popover `FilterQualityRisk` berpotensi **tidak memfilter tabel/peta**; beban payload `/api/suburbs/leaderboard` besar (`limit=10000`). | TERKONFIRMASI | `useDashboardData.ts:43-65, 150-163`, `FilterQualityRisk.tsx:343-373`, `market-explorer.ts:151-225` |
| **Link Placeholder / Dead Menu & Stub** | Di `Sidebar`: menu `Suburb Profile` dan `Data Map` mengarah ke `href: "#"`. Di `LoginForm`: `Forgot password?` mengarah ke `/#footer`. Di `/profile`: tombol `Edit profile` & `Change password` hanya menampilkan banner info statis. Komponen `PanelDrawerDetailSuburb` & `ResetViewButton` ada di repo namun tidak dipakai. | Klik menu `Suburb Profile` / `Data Map` di sidebar tidak membuka halaman apa pun. | TERKONFIRMASI | `Sidebar.tsx:43-55`, `LoginForm.tsx:191`, `AccountInfoCard.tsx:101-118`, `SecuritySessionCard.tsx:45-61` |
| **Rate Limiter In-Memory** | `src/lib/rate-limit.ts` menyimpan hitungan di `Map` memori proses Node.js (`MAX_TRACKED_CLIENTS = 10_000`), bukan Redis/DB. | Jika aplikasi di-restart atau berjalan multi-instance/serverless, hitungan rate limit reset atau tidak konsisten antar worker. | TERKONFIRMASI | `rate-limit.ts:24-28, 145-147` |
| **Modul Prediksi Belum Terhubung Backend** | `fetchFromModelApi()` ada di `src/lib/model-client.ts`, tetapi `/prediction` tidak memanggil API backend dan tidak menyimpan input form ke DB (kalkulasi lokal di `predictionCalculators.ts`). | Hasil prediksi & forecast tidak bergantung pada model ML eksternal maupun database. | TERKONFIRMASI | `model-client.ts:7-31`, `PricePredictionClient.tsx:99-123` |
| **Tabel Geospasial Kosong & Query Sia-sia** | `getQuickInspect()` men-query `geo_suburb_polygon` (`analytics.ts:728-732`), padahal `seed.ts` dan `ingest-pipeline.ts` tidak mengisi tabel tersebut (peta mengambil TopoJSON dari `public/data/geo/`). | `polygonRows` di `getQuickInspect` selalu kosong jika tidak diisi manual. | TERKONFIRMASI | `analytics.ts:728-732`, `ingest-pipeline.ts`, `topojsonLoader.ts` |
| **Sisa Konten Error Bahasa Inggris di Tag `html lang="id"`** | Root layout memakai `<html lang="id">`, tetapi mayoritas teks UI, pesan validasi, toast, dan halaman error berbahasa Inggris. | Hanya inkonsistensi metadata bahasa aksesibilitas (`lang="id"` vs teks Inggris). | TERKONFIRMASI | `src/app/layout.tsx:28` |
