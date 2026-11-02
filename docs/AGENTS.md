# AGENTS.md — Property Market Web

Panduan ini wajib diikuti oleh seluruh agent coding AI dan kontributor yang bekerja di repositori `property-market-web`.

## 1. Konteks Proyek

Aplikasi web **analitik pasar properti Australia**: pengguna menjelajahi indikator pasar (harga, pertumbuhan, volume penjualan, suku bunga, demografi, migrasi, sekolah, dan crime sebagai konteks) per suburb, SA2, LGA, dan state, membandingkan wilayah, dan melihat tren.

- Arsitektur memakai dua repositori:
  - **`property-market-web`** (repo ini): Next.js App Router (UI + Route Handlers publik), membaca view analitik dari PostgreSQL/PostGIS (`analytics.*`) dan mengelola tabel aplikasi (`app.*`).
  - **`property-market-model`**: FastAPI (inference internal), pipeline ingest/transform/training offline, dan pemilik migrasi schema `analytics`.
- Sumber data meliputi ABS, RBA, Valuer-General dan statistik kriminal tiap state, serta ACARA.
- Hasil bersifat **informasi analitik**, bukan nasihat keuangan, hukum, atau investasi, dan aplikasi **tidak memberi rekomendasi pembelian personal**.

## 2. Perintah Standar

Jalankan perintah berikut dengan `pnpm`:

- `pnpm install` — pasang dependensi
- `pnpm dev` — jalankan server pengembangan lokal
- `pnpm lint` — cek aturan ESLint
- `pnpm typecheck` — cek tipe TypeScript (`tsc --noEmit`)
- `pnpm test` — jalankan unit test dan contract test (Vitest)
- `pnpm test:e2e` — jalankan pengujian end-to-end (Playwright)
- `pnpm build` — build produksi Next.js
- `pnpm types:generate` — generate ulang `src/types/model-api.d.ts` dari `contracts/openapi.json`

**Wajib:** jalankan `pnpm lint`, `pnpm typecheck`, dan `pnpm test` sebelum menyatakan pekerjaan selesai.

## 3. Aturan yang Wajib Diikuti

1. **Jangan melatih model di dalam request pengguna.** Training hanya berjalan offline di repo `property-market-model` (`pipelines/train`).
2. **Jangan mengedit file generated**, khususnya `src/types/model-api.d.ts` dan `contracts/openapi.json`. Perbarui kontrak dari repo model lalu jalankan `pnpm types:generate`.
3. **Web tidak boleh menulis ke schema `analytics`**. Web hanya memiliki akses baca (`SELECT`) ke view stabil seperti `analytics.v_suburb_metrics`, dan baca/tulis hanya ke schema `app`.
4. **Perubahan skema harus aditif lebih dulu.** Jangan menghapus atau mengganti nama kolom tanpa rencana migrasi bertahap.
5. **Jangan pernah membocorkan URL internal atau token `model-api` ke browser.** Semua panggilan ke FastAPI harus melalui Route Handlers di server (`src/lib/model-client.ts`).
6. **Jangan pernah menaruh secret, data mentah, atau artefak model besar di git.** Gunakan `.env.local` (tidak di-commit) dan `.env.example` (hanya nama variabel).
7. **Kunci join geografis adalah kode SAL/SA2**, bukan nama suburb. Nama suburb banyak yang kembar lintas state (misalnya Richmond di NSW, VIC, TAS, SA, QLD).
8. **Normalisasi crime ke rate per 100.000 penduduk**, dan selalu tampilkan periode, sumber, serta catatan perbedaan definisi antar state.
9. **Jangan pernah menerima `user_id` dari body request.** Selalu ambil identitas pengguna dari sesi terautentikasi di server.
10. **Setiap data yang tipis harus diberi flag kualitas** (`Lengkap`, `Sebagian`, `Terbatas`), bukan diisi diam-diam atau disembunyikan (misalnya cakupan sales di ACT, NT, TAS atau crime di TAS).

## 4. Konvensi Kode

- **TypeScript:** mode `strict`, tanpa `any` kecuali disertai komentar alasan yang sah. Validasi semua input eksternal dan variabel environment menggunakan `zod`.
- **UI & Styling:** komponen wajib mengikuti `DESIGN.md` dan memakai CSS custom properties di `src/styles/tokens.css`, bukan warna atau ukuran hardcode.
- **Nama berkas:** gunakan `kebab-case` untuk seluruh berkas di repo web.
- **Komentar:** jelaskan **alasan** keputusan teknis, bukan mengulang apa yang sudah jelas dari kode.

## 5. Penanganan Data Sensitif dan Bias

- Variabel sensitif seperti status Indigenous, negara kelahiran, dan crime rate hanya disajikan sebagai konteks deskriptif dengan sumber dan penjelasan, tidak dilabeli secara emosional (hindari istilah seperti "suburb berbahaya").
- Setiap halaman analitik dan detail suburb **wajib** memuat komponen disclaimer standar (`DESIGN.md` bagian 9).
- Jangan menghasilkan teks UI yang menyiratkan jaminan keuntungan, kepastian kenaikan harga, atau rekomendasi beli/jual.

## 6. Checklist Pull Request

- [ ] `pnpm lint`, `pnpm typecheck`, dan `pnpm test` hijau
- [ ] Test baru ditambahkan untuk logika baru (termasuk kasus data kosong atau tipis)
- [ ] Perubahan skema DB di `drizzle/` bersifat aditif
- [ ] Kontrak OpenAPI diperbarui dan `pnpm types:generate` dijalankan (bila berlaku)
- [ ] Tidak ada secret atau data mentah yang ikut ter-commit
- [ ] UI memakai design tokens dari `src/styles/tokens.css` dan lolos cek aksesibilitas dasar (WCAG 2.2 AA)
- [ ] Dokumentasi diperbarui bila ada perubahan alur atau konfigurasi

## 7. Kapan Harus Bertanya Dulu

Agent harus berhenti dan meminta konfirmasi sebelum:

- Mengubah ekspektasi skema yang dibaca lintas repo (`analytics.*`)
- Menambah sumber data baru dengan lisensi tak jelas
- Mengubah rumus indikator atau metodologi analisis
- Mengubah aturan autentikasi atau otorisasi
- Menjalankan perintah destruktif di database
- Menambah dependensi besar di `package.json`

## 8. Definition of Done

Pekerjaan dianggap selesai bila fitur berfungsi sesuai spesifikasi, `pnpm lint`, `pnpm typecheck`, dan `pnpm test` lulus, dokumentasi terkait diperbarui, dan perubahan dapat dijelaskan secara ringkas (apa, kenapa, dampaknya, dan cara menguji).

