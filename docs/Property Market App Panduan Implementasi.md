# Property Market: Panduan Implementasi

Dokumen ini berisi struktur folder, workflow, authorization, agent guide, dan DESIGN.md untuk aplikasi Property Market (analisis pasar properti Australia). Arsitekturnya memakai dua repo: **property-market-web** (Next.js, frontend dan backend utama) dan **property-market-model** (FastAPI, pipeline data, dan training).

**Lingkup produk:** aplikasi ini adalah platform **analitik pasar properti Australia**: peta dan dashboard indikator pasar, tren, perbandingan wilayah, dan konteks makro (suku bunga, populasi, migrasi). Aplikasi tidak memberi rekomendasi pembelian personal. Peran model adalah menghitung indikator, menyusun tren, dan membuat proyeksi dengan batas ketidakpastian yang jelas.

## 1. Ringkasan Arsitektur

```
Browser -> Next.js (UI + Route Handlers)
              |-- PostgreSQL/PostGIS (schema app dan schema analytics)
              '-- FastAPI model-api (jaringan privat) -> artefak model

Pipeline offline (repo model): ingest -> transform -> train -> export skor ke schema analytics
```

Keputusan utama:

- Model **dilatih offline** dan tidak pernah di request path pengguna.
- Indikator pasar per suburb/SA2 (median harga, pertumbuhan, volume penjualan, suku bunga, populasi, migrasi) **dihitung batch** dan disimpan di database. FastAPI dipanggil hanya untuk analisis dinamis, misalnya proyeksi tren atau skenario suku bunga (what-if).
- Next.js adalah satu-satunya pintu masuk publik. FastAPI tidak boleh dijangkau dari internet.
- Database server berada di infrastruktur terpisah. Repo hanya menyimpan skema dan migrasi.
- Mulai dari **indikator deskriptif yang transparan** (median, pertumbuhan, volume, konteks makro), lalu tambahkan model tren dan proyeksi setelah pipeline data stabil.

## 2. Struktur Folder

### 2.1 Repo `property-market-web`

```
property-market-web/
├── AGENTS.md                         # panduan agent AI (lihat bagian 5)
├── DESIGN.md                         # sistem desain (lihat bagian 6)
├── src/
│   ├── app/
│   │   ├── (public)/
│   │   │   ├── page.tsx                    # landing + dashboard pasar (leaderboard & choropleth)
│   │   │   └── suburb/[code]/page.tsx      # detail suburb
│   │   ├── (app)/
│   │   │   ├── market/page.tsx            # peta pasar + filter indikator
│   │   │   ├── compare/page.tsx            # bandingkan suburb
│   │   │   └── watchlist/page.tsx          # daftar pantauan
│   │   ├── (admin)/
│   │   │   └── admin/page.tsx              # status pipeline, versi model
│   │   └── api/
│   │       ├── analytics/route.ts          # memanggil model-api
│   │       ├── suburbs/                    # data suburb dari DB & quick-inspect
│   │       │   ├── route.ts
│   │       │   └── [code]/quick-inspect/route.ts
│   │       ├── watchlist/route.ts          # CRUD daftar pantauan
│   │       └── health/route.ts
│   ├── components/
│   │   ├── home/                           # komponen spesifik dashboard utama
│   │   │   ├── hooks/
│   │   │   │   ├── useDashboardData.ts     # fetch leaderboard & years, komposit skor, agregasi
│   │   │   │   └── useDashboardState.ts    # state kontrol & sinkronisasi peta <-> leaderboard
│   │   │   ├── HomeNavbar.tsx
│   │   │   ├── ResetViewButton.tsx
│   │   │   ├── SuburbLeaderboard.tsx       # tabel ranking suburb & state
│   │   │   ├── SuburbSearchBox.tsx
│   │   │   ├── dashboardLayout.module.css
│   │   │   └── homeStyles.ts               # style inline bersama (tahap migrasi ke CSS Modules)
│   │   ├── map/                            # modul peta interaktif choropleth Australia
│   │   │   ├── constants/
│   │   │   │   └── mapConstants.ts         # konstanta viewBox, center, zoom presets per state, label
│   │   │   ├── hooks/
│   │   │   │   ├── useMapData.ts           # load TopoJSON & ResizeObserver dimensi canvas
│   │   │   │   ├── useMapView.ts           # pan, zoom wheel/controls, drag gesture, animasi viewport
│   │   │   │   ├── useNationalView.ts      # view nasional (All Australia), beacon dot, leader line
│   │   │   │   └── useSuburbSelection.ts   # status drawer suburb & fetch data quick-inspect
│   │   │   ├── states/                     # layer polygon & boundary khusus per state (NSW, VIC, QLD, dsb.)
│   │   │   ├── types/
│   │   │   │   └── mapTypes.ts             # tipe & interface (props, transform, tooltip)
│   │   │   ├── utils/
│   │   │   │   └── mapUtils.ts             # utilitas normalisasi nama, format key, unpublished fallback
│   │   │   ├── AustraliaMap.tsx            # komponen orkestrasi peta utama & canvas SVG
│   │   │   ├── AustraliaStateMap.tsx
│   │   │   ├── HoverTooltipCard.tsx        # floating tooltip saat hover suburb
│   │   │   ├── MapFloatingControls.tsx     # tombol zoom in / out
│   │   │   ├── MapLegendBar.tsx            # batang gradien skala harga choropleth
│   │   │   ├── MapStateInspectionCard.tsx  # kartu inspeksi state level nasional
│   │   │   ├── MapStateLayer.tsx
│   │   │   ├── MapSuburbInspectionCard.tsx # kartu ringkasan suburb yang aktif dipilih
│   │   │   ├── MapSuburbTierPanel.tsx      # panel 6 tier suburb teratas
│   │   │   ├── MarketDataNotice.tsx
│   │   │   ├── NationalMapLayer.tsx        # layer peta choropleth nasional (8 state & territory)
│   │   │   ├── PanelDrawerDetailSuburb.tsx # drawer detail quick-inspect suburb (SEIFA, ICSEA, tren)
│   │   │   ├── StateLocator.tsx            # mini locator map pojok kanan bawah
│   │   │   └── StateSuburbMap.tsx          # render polygon suburb level state
│   │   ├── filters/                        # pemilih indikator, periode, state, & kualitas
│   │   │   ├── FilterQualityRisk.tsx
│   │   │   ├── PropertyTypeToggle.tsx
│   │   │   ├── SearchableDropdown.tsx
│   │   │   ├── StateFilterDropdown.tsx
│   │   │   └── YearFilterDropdown.tsx
│   │   ├── data-quality/                   # badge kualitas data
│   │   └── ui/                             # komponen dasar reusable
│   │       ├── DonutChart.tsx
│   │       ├── EmptyState.tsx
│   │       ├── TablePagerBar.tsx
│   │       └── ThemeToggle.tsx
│   ├── lib/
│   │   ├── db/
│   │   │   ├── client.ts
│   │   │   ├── schema.ts                   # tabel aplikasi (schema app)
│   │   │   ├── seed.ts                     # seeding data awal
│   │   │   └── queries/                    # query baca schema analytics
│   │   ├── geo/                            # utilitas geospasial & kalkulasi choropleth
│   │   │   ├── choropleth.ts               # skala warna log/linear, interpolasi rona warna
│   │   │   ├── compositeScore.ts           # perangkingan komposit suburb
│   │   │   ├── stateStats.ts               # kalkulasi statistik agregat per state
│   │   │   └── topojsonLoader.ts           # parser & loader boundary TopoJSON SAL/STE
│   │   ├── model-client.ts                 # fetch ke FastAPI + timeout + token
│   │   ├── auth/                           # konfigurasi auth, helper role
│   │   ├── rate-limit.ts
│   │   └── env.ts                          # validasi env (zod)
│   ├── styles/
│   │   ├── globals.css                     # style global, scrollbar & CSS variables
│   │   └── tokens.css                      # design tokens dari DESIGN.md
│   └── types/
│       ├── market.ts                       # tipe data pasar, suburb, property type, state
│       ├── mapshaper.d.ts                  # deklarasi modul parser TopoJSON
│       └── model-api.d.ts                  # GENERATED dari OpenAPI, jangan edit
├── drizzle/                                # migrasi tabel aplikasi
├── contracts/
│   └── openapi.json                        # salinan kontrak dari repo model
├── scripts/
│   └── generate-types.sh
├── tests/
│   ├── unit/                               # pengujian unit komponen, mapping, & choropleth
│   ├── e2e/                                # Playwright
│   └── contract/                           # cek kompatibilitas OpenAPI
├── .github/workflows/ci.yml
├── docker-compose.yml                      # web + db lokal
├── Dockerfile
├── .env.example
├── package.json
└── README.md
```

### 2.2 Repo `property-market-model`

```
property-market-model/
├── AGENTS.md
├── api/                                    # FastAPI (hanya inference)
│   ├── app/
│   │   ├── main.py                         # load model saat startup
│   │   ├── routers/
│   │   │   ├── indicators.py                     # GET /v1/indicators
│   │   │   ├── forecast.py                  # POST /v1/forecast
│   │   │   └── health.py                   # GET /health, /model-info
│   │   ├── schemas.py                      # Pydantic request/response
│   │   ├── services/
│   │   │   ├── metrics.py                  # indikator pasar (MVP)
│   │   │   └── explain.py                  # driver tren, SHAP (tahap lanjut)
│   │   ├── model_loader.py
│   │   └── security.py                     # verifikasi token internal
│   ├── tests/
│   └── Dockerfile
├── pipelines/
│   ├── ingest/
│   │   ├── abs_boundaries.py               # SAL, SA2
│   │   ├── abs_census_seifa.py
│   │   ├── abs_population_migration.py
│   │   ├── rba_rates.py                    # cash rate, F5, F6
│   │   ├── sales_by_state.py
│   │   ├── crime_by_state.py               # NSW, VIC, QLD, WA, SA, NT, TAS
│   │   └── acara_schools.py
│   ├── transform/
│   │   ├── geo_join.py                     # kunci SAL/SA2, correspondence
│   │   ├── features.py                     # rate per 100rb, tren harga
│   │   └── quality_flags.py                # flag cakupan data per suburb
│   ├── train/
│   │   ├── train_price_trend.py
│   │   ├── evaluate.py                     # quality gate sebelum rilis
│   │   └── export_scores.py                # tulis metrik ke schema analytics
│   ├── flows/                              # Prefect/Airflow DAG atau cron
│   └── config/
│       └── sources.yaml                    # URL, jadwal, lisensi tiap sumber
├── core/                                   # kode bersama api dan pipelines
│   ├── features.py                         # fitur identik di training dan inference
│   ├── geo.py
│   └── settings.py
├── db/
│   ├── init/                               # PostGIS, schema, role
│   └── migrations/                         # tabel schema analytics
├── models/                                 # artefak lokal (gitignored)
├── data/                                   # raw, interim, processed (gitignored)
├── contracts/
│   └── export_openapi.py
├── tests/
├── docs/
│   ├── data-sources.md
│   ├── methodology.md
│   └── architecture.md
├── .github/workflows/
│   ├── ci.yml
│   └── publish-contract.yml
├── docker-compose.yml
├── pyproject.toml
├── Makefile                                # ingest, train, serve, contract, test
├── .env.example
└── README.md
```

### 2.3 Kepemilikan database

| Isi | Pemilik | Lokasi migrasi | Akses web |
| --- | --- | --- | --- |
| Tabel aplikasi (user, preferensi, watchlist) di schema `app` | web | `drizzle/` | baca dan tulis |
| Tabel analitik (suburb, fitur, skor, flag kualitas) di schema `analytics` | model | `db/migrations/` | baca saja |
| Inisialisasi (PostGIS, schema, role) | model | `db/init/` | tidak ada |

Web membaca lewat view stabil seperti `analytics.v_suburb_metrics`, sehingga struktur tabel internal bisa berubah tanpa mematahkan aplikasi.

## 3. Workflow

### 3.1 Alur pengembangan harian

1. Buat branch pendek dari `main` (trunk-based). Format nama: `feat/...`, `fix/...`, `data/...`.
2. Commit dengan Conventional Commits (`feat:`, `fix:`, `chore:`, `data:`).
3. Buka Pull Request kecil dengan deskripsi, screenshot untuk perubahan UI, dan checklist (bagian 5.6).
4. CI harus hijau sebelum merge. Merge dengan squash.
5. Deploy otomatis ke staging dari `main`. Produksi lewat tag rilis atau persetujuan manual.

### 3.2 CI per repo

**Web:** lint, typecheck, unit test, build, e2e (Playwright) terhadap data seed, dan **cek kontrak**: jalankan `generate-types.sh` lalu pastikan tidak ada diff yang belum di-commit.

**Model:** ruff dan mypy, pytest (unit dan data test), export OpenAPI lalu bandingkan dengan versi sebelumnya (tandai perubahan yang memutus kompatibilitas), dan migrasi ke database uji.

### 3.3 Sinkronisasi kontrak API

1. Repo model menghasilkan `openapi.json` (`make contract`) dan memublikasikannya saat rilis.
2. Repo web menyalin file itu ke `contracts/openapi.json`, lalu menjalankan `generate-types.sh`.
3. API diberi versi (`/v1/...`). Perubahan yang memutus kompatibilitas harus lewat versi baru (`/v2/...`), dan versi lama dipertahankan sampai web beralih.

### 3.4 Urutan deploy dan migrasi

Urutan aman untuk perubahan skema `analytics`:

1. Model merilis migrasi **aditif** (tambah kolom atau view baru).
2. Pipeline menulis data baru.
3. Web dideploy untuk membaca kolom baru.
4. Setelah web stabil, model merilis migrasi pembersihan (hapus kolom lama).

Migrasi dijalankan oleh CI/CD repo pemiliknya, bukan dari laptop ke produksi.

### 3.5 Workflow data dan model

```
ingest -> validate (schema, rentang, null) -> transform/features
   -> quality_flags -> train -> evaluate (gate) -> register model
   -> export_scores ke analytics -> refresh view -> smoke test web
```

Jadwal refresh yang disarankan (sesuaikan dengan rilis sumber):

| Sumber | Frekuensi cek |
| --- | --- |
| RBA (cash rate, F5, F6) | Bulanan, dan setelah rapat kebijakan |
| Crime (NSW, VIC, QLD, WA, SA, NT, TAS) | Bulanan atau kuartalan sesuai state |
| Sales (NSW, VIC, state lain) | Mingguan sampai kuartalan sesuai sumber |
| ABS Regional Population dan migrasi | Tahunan atau kuartalan |
| Census dan SEIFA | Hanya saat rilis baru |
| ACARA (My School) | Tahunan |

Quality gate sebelum model dipromosikan:

- Metrik evaluasi tidak lebih buruk dari model aktif di atas ambang yang disepakati.
- Cakupan data per state dilaporkan. Wilayah dengan data tipis (misalnya ACT, NT, TAS untuk sales) diberi flag, bukan disembunyikan.
- Tidak ada kolom fitur dengan lonjakan null atau distribusi yang drastis berubah.

Rollback: simpan model aktif sebelumnya di registry. Rollback berarti mengganti penunjuk versi model dan menulis ulang skor dari versi itu.

### 3.6 Environment

| Environment | Tujuan | Data |
| --- | --- | --- |
| local | Pengembangan | Seed kecil (satu state) |
| staging | Uji integrasi dan e2e | Salinan terbatas |
| production | Pengguna | Data lengkap |

Secret tidak pernah masuk repo. Gunakan secret manager platform deploy, dan `.env.example` hanya berisi nama variabel.

## 4. Authorization

### 4.1 Prinsip

- Hak akses **minimum** untuk setiap peran dan layanan.
- Semua keputusan akses diambil di **server** (Next.js route handlers dan database), bukan di UI.
- Kontrol berlapis: autentikasi pengguna, otorisasi per resource, role database, dan token antar-layanan.

### 4.2 Peran pengguna aplikasi

| Peran | Cara masuk | Hak akses |
| --- | --- | --- |
| anonymous | Tanpa login | Lihat peta dan detail suburb, analitik dengan batas rate yang ketat |
| user | Login | Simpan watchlist suburb, simpan filter dan tampilan, bandingkan suburb, ekspor grafik |
| admin | Login + peran admin | Lihat status pipeline, versi model, flag kualitas, kelola pengguna |

Implementasi yang disarankan: Auth.js (NextAuth) atau penyedia terkelola seperti Clerk atau Supabase Auth. Sesi memakai cookie httpOnly, Secure, dan SameSite=Lax. Peran disimpan di database dan diperiksa di server pada setiap permintaan sensitif.

### 4.3 Otorisasi data pengguna

- Setiap tabel milik pengguna (`app.watchlist_suburbs`, `app.preferences`) punya kolom `user_id`.
- Aktifkan **Row Level Security** di PostgreSQL atau selalu filter `WHERE user_id = :sessionUser` di semua query. Jangan pernah menerima `user_id` dari body request.
- Endpoint admin memeriksa peran `admin` di server dan mencatat setiap akses ke audit log.

### 4.4 Autentikasi antar-layanan (web ke model-api)

- FastAPI berada di jaringan privat (di compose pakai `expose`, bukan `ports`) dan tidak punya DNS publik.
- Next.js menyertakan token internal di header. Versi awal: `X-Internal-Key` dengan rotasi berkala. Versi lebih kuat: JWT jangka pendek (menit) yang ditandatangani, diverifikasi di `security.py`.
- FastAPI menolak permintaan tanpa token yang valid dengan 401, dan tidak memberi detail internal di pesan error.
- Browser tidak pernah menerima kunci atau URL internal model-api.

### 4.5 Role database

| Role | Dipakai oleh | Izin |
| --- | --- | --- |
| `app_rw` | Web | Baca dan tulis schema `app`, `SELECT` pada view di schema `analytics` |
| `analytics_rw` | Pipeline dan model | Baca dan tulis schema `analytics`, tidak ada akses ke schema `app` |
| `analytics_ro` | Admin tools dan notebook | Baca saja di schema `analytics` |
| `migrator` | CI/CD | Hak DDL, dipakai hanya saat migrasi |

Kredensial tiap role berbeda dan disimpan sebagai secret terpisah.

### 4.6 Perlindungan endpoint

- **Rate limiting** pada `/api/analytics` dan endpoint yang memanggil model (per IP untuk anonymous, per user untuk yang login).
- **Validasi input** dengan skema (zod di web, Pydantic di model): batas jumlah suburb, rentang tanggal yang valid, batas ukuran body.
- **CORS** hanya untuk origin aplikasi. **CSRF**: gunakan SameSite cookie dan token untuk operasi yang mengubah data.
- **Header keamanan** (CSP, HSTS, X-Content-Type-Options) dan HTTPS di semua environment non-lokal.
- Log tidak boleh memuat token, cookie, atau data pribadi.

### 4.7 Akses terhadap data dan lisensi

- Catat lisensi tiap sumber di `pipelines/config/sources.yaml`.
- Data dengan syarat khusus (misalnya data sekolah yang diperoleh lewat program akses ACARA, data komersial) **tidak** dipublikasikan ulang secara mentah lewat API. Tampilkan hanya hasil olahan sesuai syarat penggunaan.
- Endpoint publik tidak mengembalikan data mentah per transaksi atau per individu.

### 4.8 Privasi

- Kumpulkan data pengguna seminimal mungkin (email, preferensi). Tidak perlu data sensitif untuk fungsi inti.
- Sediakan penghapusan akun dan data. Tinjau kewajiban privasi yang berlaku di Australia sebelum rilis publik.

## 5. Agent Guide (AGENTS.md)

Panduan ini ditaruh sebagai `AGENTS.md` di akar tiap repo agar agent coding AI bekerja dengan aturan yang sama. Salin bagian yang relevan ke masing-masing repo.

### 5.1 Konteks proyek

Aplikasi web **analitik pasar properti Australia**: pengguna menjelajahi indikator pasar (harga, pertumbuhan, volume penjualan, suku bunga, demografi, migrasi, sekolah, dan crime sebagai konteks) per suburb, SA2, LGA, dan state, membandingkan wilayah, dan melihat tren. Data berasal dari ABS, RBA, Valuer-General dan statistik kriminal tiap state, serta ACARA. Hasilnya bersifat **informasi**, bukan nasihat keuangan, dan aplikasi tidak memberi rekomendasi pembelian personal.

### 5.2 Perintah standar

**Web:** `pnpm install`, `pnpm dev`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm build`, `pnpm types:generate`.

**Model:** `make install`, `make ingest`, `make train`, `make serve`, `make test`, `make contract`.

Jalankan lint, typecheck, dan test sebelum menyatakan pekerjaan selesai.

### 5.3 Aturan yang wajib diikuti

1. **Jangan melatih model di dalam request pengguna.** Training hanya di `pipelines/train`.
2. **Jangan mengedit file generated**, misalnya `src/types/model-api.d.ts` dan `contracts/openapi.json` di repo web. Ubah sumbernya lalu generate ulang.
3. **Web tidak menulis ke schema `analytics`**. Model tidak menulis ke schema `app`.
4. **Perubahan skema harus aditif lebih dulu.** Jangan menghapus atau mengganti nama kolom yang dibaca repo lain tanpa rencana migrasi bertahap.
5. **Fitur yang sama untuk training dan inference.** Definisikan fitur di `core/features.py` dan impor dari sana, jangan menyalin logika.
6. **Jangan pernah menaruh secret, data mentah, atau artefak model besar di git.** Gunakan `.env` dan `.gitignore`.
7. **Kunci join geografis adalah kode SAL/SA2**, bukan nama suburb. Nama suburb kembar di banyak state.
8. **Normalisasi crime ke rate per 100.000 penduduk**, dan catat perbedaan definisi antar state.
9. **Jangan mengubah definisi indikator atau metodologi analisis tanpa memperbarui `docs/methodology.md`** dan menambahkan test.
10. **Setiap data yang tipis harus diberi flag kualitas**, bukan diisi diam-diam. Cakupan tidak merata (misalnya sales di ACT, NT, TAS dan crime di TAS) harus terlihat di UI.

### 5.4 Konvensi kode

- **TypeScript:** mode strict, tanpa `any` kecuali dengan komentar alasan. Validasi input dengan zod. Komponen mengikuti `DESIGN.md` dan memakai design tokens, bukan warna atau ukuran hardcode.
- **Python:** type hints, ruff dan mypy bersih, Pydantic untuk skema. Fungsi pipeline harus idempoten (aman dijalankan ulang).
- Nama berkas: `kebab-case` untuk berkas web, `snake_case` untuk Python.
- Komentar menjelaskan **alasan**, bukan mengulang kode.

### 5.5 Penanganan data sensitif dan bias

- Variabel seperti status Indigenous, negara kelahiran, dan crime rate **tidak dipakai sebagai fitur model langsung** tanpa tinjauan manusia. Gunakan untuk konteks yang ditampilkan, dengan penjelasan.
- Crime ditampilkan sebagai konteks dengan periode, definisi, dan sumber, bukan label seperti suburb berbahaya.
- Setiap halaman analitik dan detail suburb memuat disclaimer (lihat bagian 6.9).
- Jangan menghasilkan teks yang menyiratkan jaminan keuntungan atau kenaikan harga.

### 5.6 Checklist Pull Request

- [ ] Lint, typecheck, dan test hijau
- [ ] Test baru untuk logika baru (termasuk kasus data kosong atau tipis)
- [ ] Perubahan skema DB bersifat aditif, dengan migrasi
- [ ] Kontrak OpenAPI diperbarui dan tipe digenerate ulang (bila berlaku)
- [ ] Tidak ada secret atau data mentah yang ikut ter-commit
- [ ] UI memakai design tokens dan lolos cek aksesibilitas dasar
- [ ] Dokumen (`methodology.md`, `data-sources.md`) diperbarui bila perlu
- [ ] Lisensi sumber data dicek untuk sumber baru

### 5.7 Kapan harus bertanya dulu

Agent harus berhenti dan meminta konfirmasi sebelum: mengubah skema yang dibaca repo lain, menambah sumber data baru dengan lisensi tak jelas, mengubah rumus skor, mengubah aturan autentikasi atau otorisasi, menjalankan perintah destruktif di database, atau menambah dependensi besar.

### 5.8 Definition of Done

Pekerjaan dianggap selesai bila fungsi berjalan, test dan lint lulus, dokumentasi terkait diperbarui, dan perubahan dapat dijelaskan dalam deskripsi PR (apa, kenapa, dampaknya, cara menguji).

## 6. DESIGN.md

Bagian ini menjadi isi `DESIGN.md` di repo web. Semua komponen mengacu pada tokens di `src/styles/tokens.css`.

### 6.1 Prinsip

1. **Jelas dan jujur.** Tampilkan sumber, periode, dan kualitas data. Jangan menyembunyikan ketidakpastian.
2. **Peta sebagai pusat.** Eksplorasi dimulai dari peta, rincian muncul sesuai kebutuhan.
3. **Kendali ada di pengguna.** Pengguna memilih indikator, periode, dan wilayah, lalu melihat efeknya langsung dan memahami cara indikator dihitung.
4. **Tenang dan tidak menakut-nakuti.** Data sensitif seperti crime disajikan netral dan kontekstual.
5. **Aksesibel.** Tidak bergantung pada warna saja.

### 6.2 Layar utama

| Layar | Tujuan | Elemen utama |
| --- | --- | --- |
| Landing | Menjelaskan nilai dan mengajak mulai | Hero singkat, tombol Mulai Eksplor, penjelasan sumber data |
| Market Overview | Gambaran pasar nasional dan per state | Cash rate, suku bunga KPR, median harga, populasi, migrasi, tren utama |
| Market Explorer | Menjelajahi indikator pasar per wilayah | Peta choropleth, pemilih indikator dan periode, tabel peringkat per indikator |
| Suburb detail | Memahami satu suburb | Ringkasan indikator, tren harga, demografi, sekolah, keamanan, kualitas data, sumber |
| Compare | Membandingkan 2 sampai 4 suburb | Tabel berdampingan, grafik garis dan bar per indikator |
| Watchlist | Memantau suburb pilihan | Daftar pantauan, perubahan indikator terbaru, catatan pribadi |
| Admin | Memantau sistem | Status pipeline, versi model, cakupan data |

### 6.3 Layout

- **Desktop:** panel kiri (filter dan hasil, lebar 360 sampai 400 px), peta mengisi sisa layar, panel detail muncul sebagai drawer kanan.
- **Mobile:** peta penuh dengan bottom sheet untuk hasil dan filter. Filter dibuka dari tombol, bukan selalu terlihat.
- Grid 8 px. Breakpoint: 640, 1024, 1440.

### 6.4 Design tokens

**Warna (terang)**

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `--color-bg` | #FEF3E2 | Latar halaman |
| `--color-surface` | #FFFBF5 | Kartu, panel |
| `--color-text` | #2A1A0E | Teks utama |
| `--color-text-muted` | #6B5440 | Teks sekunder |
| `--color-border` | #E6D3B3 | Garis pemisah |
| `--color-primary` | #F4AE52 | Isi tombol dan status aktif (bukan teks) |
| `--color-primary-contrast` | #2A1A0E | Teks di atas primary |
| `--color-primary-text` | #A84A0E | Tautan dan teks kecil beraksen |
| `--color-accent` | #D4621A | Fokus keyboard, ikon, seri grafik, teks besar |
| `--color-success` | #2E7D32 | Status baik |
| `--color-warning` | #946200 | Data tipis, peringatan |
| `--color-danger` | #B3261E | Error |

Palet dasar berasal dari Color Hunt: #FEF3E2 (krem), #F4AE52 (amber), #D4621A (oranye terakota), dan #2A1A0E (coklat tua). Nilai lain (surface, text-muted, border, primary-text) adalah turunan agar kontras memenuhi WCAG AA. Amber dipakai sebagai isi tombol dengan teks coklat tua (kontras sekitar 8,8:1). Oranye #D4621A hanya sekitar 3,4:1 di atas krem, jadi dipakai untuk ikon, fokus, grafik, dan teks besar, bukan teks kecil. Warna warning dipasangkan selalu dengan ikon dan teks agar tidak tertukar dengan amber primary.

**Warna (gelap)** didefinisikan ulang dengan `prefers-color-scheme: dark` pada variabel yang sama. Latar #1C120A, surface #2A1A0E, teks #FEF3E2, teks sekunder #CDBBA3, garis #4A3624, primary tetap #F4AE52 dengan teks #2A1A0E, accent diterangkan menjadi #E87A35, dan primary-text menjadi #F4AE52. Setiap pasangan teks dan latar harus memenuhi kontras WCAG AA (4,5:1 untuk teks normal).

**Skala choropleth:** sekuensial 5 kelas satu warna dari krem ke coklat tua (#FBE3BC, #F4AE52, #D4621A, #8F3D10, #2A1A0E), aman untuk buta warna karena kecerahannya menurun bertahap. Hindari kombinasi merah-hijau. Wilayah **tanpa data** memakai pola garis diagonal abu-abu, bukan warna kelas terendah.

**Tipografi**

- Font: Inter (fallback: system-ui, sans-serif). Angka memakai `font-variant-numeric: tabular-nums`.
- Skala: 12, 14 (isi), 16, 20, 24, 32. Berat 400, 500, 600.
- Tinggi baris 1,4 sampai 1,6.

**Spasi, radius, bayangan**

- Spasi: 4, 8, 12, 16, 24, 32, 48.
- Radius: 6 (input), 10 (kartu), 16 (sheet).
- Bayangan ringan hanya untuk elemen yang melayang (drawer, popover).

### 6.5 Komponen

- **Indicator selector:** pilihan indikator (median harga, pertumbuhan, volume, suku bunga, populasi, migrasi), pemilih periode dan state, dan tombol reset. Perubahan memperbarui peta dengan debounce 300 ms.
- **Suburb card:** nama, state, tiga indikator utama dan perubahannya, dan badge kualitas data.
- **Data quality badge:** tiga tingkat (Lengkap, Sebagian, Terbatas) dengan ikon dan teks, bukan hanya warna. Tooltip menjelaskan data apa yang kurang dan sumbernya.
- **Metric panel:** kartu indikator dengan nilai, perubahan periode, dan perbandingan terhadap median state.
- **Trend chart:** garis dengan sumbu jelas, periode ditulis, dan area ketidakpastian bila ada.
- **Source footnote:** setiap panel data memuat sumber dan tanggal pembaruan.
- **Empty, loading, dan error state:** skeleton untuk loading, pesan yang menjelaskan langkah berikutnya untuk kosong dan error, tombol coba lagi.

### 6.6 Aturan peta

- Batas suburb dari ASGS (SAL). Gunakan simplifikasi geometri per level zoom agar tetap lancar.
- Pada zoom rendah tampilkan agregat (SA4 atau LGA), pada zoom tinggi tampilkan suburb.
- Legenda selalu terlihat, dengan satuan dan rentang kelas.
- Hover menampilkan nama dan skor. Klik membuka detail di drawer.
- Kontrol zoom dan geolokasi dapat dipakai dengan keyboard. Sediakan tampilan daftar sebagai alternatif peta.

### 6.7 Interaksi dan gerak

- Transisi 150 sampai 250 ms, easing halus. Hormati `prefers-reduced-motion`.
- Fokus terlihat jelas (outline accent 2 px, kontras minimal 3:1 terhadap latar).
- Tidak ada pembaruan peta yang mengubah posisi viewport tanpa tindakan pengguna.

### 6.8 Aksesibilitas

- Target WCAG 2.2 AA.
- Semua informasi yang dibawa warna juga ada dalam bentuk teks atau ikon.
- Elemen interaktif punya label, dan grafik punya ringkasan teks atau tabel alternatif.
- Navigasi penuh dengan keyboard, urutan fokus logis, dan uji dengan pembaca layar untuk alur utama.

### 6.9 Konten dan nada

- Bahasa jelas dan netral. Hindari klaim seperti pasti naik atau investasi terbaik.
- Penyajian crime: tampilkan jumlah per 100.000 penduduk, periode, dan sumber, tanpa label emosional.
- Disclaimer pada halaman analitik dan detail suburb: informasi ini bersifat umum dan tidak merupakan nasihat keuangan, hukum, atau investasi. Hasil bergantung pada kualitas dan cakupan data yang bervariasi antar wilayah. Pengguna sebaiknya berkonsultasi dengan profesional berlisensi sebelum membeli properti.
- Dukungan bahasa: mulai dari satu bahasa UI, simpan teks dalam berkas terjemahan agar bisa ditambah bahasa lain.

### 6.10 Performa

- Muat peta dan data berat secara lazy. Skor batch dari database, bukan dihitung ulang di klien.
- Target: LCP di bawah 2,5 detik pada jaringan 4G, interaksi filter di bawah 200 ms untuk pembaruan peta setelah debounce.

## 7. Urutan Pengerjaan yang Disarankan

1. Repo model: `db/init`, ingest SAL dan Census, satu state (misalnya NSW).
2. Repo model: transform, quality flags, indikator pasar, dan `export_scores.py`.
3. Repo web: tokens, peta, pemilih indikator, membaca view metrik dari database.
4. Repo web: autentikasi, simpan suburb, rate limit.
5. Repo model: aktifkan `api/` bila model Python siap dilayani, lalu hubungkan lewat `model-client.ts`.
6. Tambah state lain bertahap dan tinjau kembali metodologi serta disclaimer sebelum rilis publik.
