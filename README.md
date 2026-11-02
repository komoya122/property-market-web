# Property Market Web

Platform web analitik pasar properti Australia berbasis **Next.js (App Router)**. Menyajikan peta choropleth interaktif, indikator pasar deskriptif per suburb/SAL, perbandingan lintas wilayah, konteks makroekonomi (suku bunga RBA, populasi, migrasi), serta indikator kualitas data yang transparan.

> **Bukan nasihat keuangan:** Aplikasi ini menyajikan informasi analitik pasar umum dan tidak memberikan rekomendasi pembelian atau investasi personal.

## Arsitektur Singkat

```text
Browser -> Next.js (UI + Route Handlers publik)
              |-- PostgreSQL/PostGIS (RW schema `app`, SELECT view `analytics.*`)
              '-- FastAPI model-api (jaringan privat internal) -> proyeksi & what-if
```

- **`property-market-web` (repo ini):** Antarmuka pengguna, otorisasi server, pengelolaan data pengguna di schema `app` (`drizzle/`), pembacaan indikator batch dari view `analytics.v_suburb_metrics`, dan klien terproteksi ke `model-api`.
- **`property-market-model`:** Pipeline ingest/transform/training offline, pemilik skema `analytics`, serta layanan FastAPI internal.

## Prasyarat

- **Node.js** `>= 20` (disarankan Node 22 LTS)
- **pnpm** `>= 9`
- **Docker & Docker Compose** (opsional, untuk PostgreSQL/PostGIS lokal)

## Memulai Pengembangan Lokal

1. Salin konfigurasi environment:
   ```bash
   cp .env.example .env.local
   ```
2. Pasang dependensi:
   ```bash
   pnpm install
   ```
3. *(Opsional)* Jalankan PostgreSQL/PostGIS lokal beserta data seed NSW/VIC/TAS:
   ```bash
   docker compose up -d db
   ```
   > Tanpa koneksi `DATABASE_URL` aktif, aplikasi di mode pengembangan akan otomatis jatuh kembali (*fallback*) ke dataset seed lokal agar UI dan pengujian tetap dapat dijalankan langsung.
4. Jalankan server pengembangan:
   ```bash
   pnpm dev
   ```
   Buka `http://localhost:3000`.

## Perintah Standar

| Perintah | Deskripsi |
| --- | --- |
| `pnpm dev` | Menjalankan server pengembangan Next.js |
| `pnpm lint` | Memeriksa aturan kode dengan ESLint |
| `pnpm typecheck` | Memeriksa tipe TypeScript (`tsc --noEmit`) |
| `pnpm test` | Menjalankan unit test & contract test (Vitest) |
| `pnpm test:e2e` | Menjalankan pengujian end-to-end (Playwright) |
| `pnpm build` | Membangun bundel produksi (`standalone`) |
| `pnpm types:generate` | Mengenerate ulang `src/types/model-api.d.ts` dari `contracts/openapi.json` |
| `pnpm db:generate` | Membuat berkas migrasi Drizzle untuk schema `app` |
| `pnpm db:migrate` | Menjalankan migrasi schema `app` |

## Dokumen Acuan

- [`AGENTS.md`](./AGENTS.md) — Aturan wajib, konvensi kode, dan batas tanggung jawab antar repo.
- [`DESIGN.md`](./DESIGN.md) — Sistem desain, token warna (terang/gelap/choropleth), aksesibilitas WCAG 2.2 AA, dan aturan konten.

