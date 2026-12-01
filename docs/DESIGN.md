# DESIGN.md — Sistem Desain Property Market Web

Dokumen ini menjadi acuan desain tunggal di `property-market-web`. Seluruh komponen wajib mengacu pada design tokens di `src/styles/tokens.css`.

## 1. Prinsip Desain

1. **Jelas dan jujur.** Tampilkan sumber, periode, dan kualitas data. Jangan menyembunyikan ketidakpastian.
2. **Peta sebagai pusat.** Eksplorasi dimulai dari peta, rincian muncul sesuai kebutuhan.
3. **Kendali ada di pengguna.** Pengguna memilih indikator, periode, dan wilayah, lalu melihat efeknya langsung dan memahami cara indikator dihitung.
4. **Tenang dan tidak menakut-nakuti.** Data sensitif seperti crime disajikan netral dan kontekstual.
5. **Aksesibel.** Tidak pernah bergantung pada warna saja; selalu pasangkan dengan teks, pola, atau ikon.

## 2. Layar Utama

| Layar | Rute | Tujuan | Elemen Utama |
| --- | --- | --- | --- |
| Landing & Market Overview | `/` | Menjelaskan nilai, ringkasan makro nasional & per state | Hero singkat, tombol Mulai Eksplor, cash rate, KPR, median harga, populasi, migrasi, penjelasan sumber data |
| Market Explorer | `/market` | Menjelajahi indikator pasar per wilayah | Peta choropleth, pemilih indikator/periode/state, tabel peringkat, drawer detail |
| Suburb Detail | `/suburb/[code]` | Memahami satu suburb berdasarkan kode SAL | Ringkasan indikator, grafik tren harga, demografi, sekolah, konteks keamanan, badge kualitas data, sumber |
| Compare | `/compare` | Membandingkan 2 sampai 4 suburb | Tabel berdampingan, grafik perbandingan per indikator |
| Watchlist | `/watchlist` | Memantau suburb pilihan pengguna | Daftar pantauan, perubahan indikator terbaru, catatan pribadi |
| Admin | `/admin` | Memantau kesehatan sistem dan data | Status pipeline, versi model aktif, cakupan data per state |

## 3. Layout

- **Desktop (`>= 1024px`):** panel kiri untuk filter dan daftar peringkat (lebar `360px`–`400px`), peta mengisi sisa layar utama, dan panel rincian muncul sebagai drawer kanan.
- **Mobile (`< 1024px`):** peta tampil penuh dengan bottom sheet untuk daftar hasil dan tombol pembuka filter.
- **Grid dasar:** `8px`.
- **Breakpoint:** `640px`, `1024px`, `1440px`.

## 4. Design Tokens

### 4.1 Tipografi

#### Font Families

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `--font-sans` | `var(--font-plus-jakarta), "Plus Jakarta Sans", system-ui, ...` | Font tunggal seluruh UI (sesuai desain Figma) |
| `--font-family-base` | `var(--font-sans)` | Alias base font komponen |
| `--font-display` | `var(--font-sans)` | Judul, heading besar |
| `--font-body` | `var(--font-sans)` | Body text, paragraf |
| `--font-mono` | `var(--font-sans)` | Kode, tabel, metric (pasangkan `tabular-nums`) |

#### Font Sizes (px → rem)

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `--font-size-10` | `0.625rem` | caption kecil |
| `--font-size-12` | `0.75rem` | caption |
| `--font-size-14` | `0.875rem` | body dasar |
| `--font-size-16` | `1rem` | body besar |
| `--font-size-18` | `1.125rem` | subtitle kecil |
| `--font-size-20` | `1.25rem` | subtitle |
| `--font-size-24` | `1.5rem` | heading 3 |
| `--font-size-32` | `2rem` | heading 2 |
| `--font-size-40` | `2.5rem` | heading 1 |
| `--font-size-48` | `3rem` | hero heading |

#### Font Weights

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `--font-weight-regular` | `400` | body |
| `--font-weight-medium` | `500` | label |
| `--font-weight-semibold` | `600` | highlight |
| `--font-weight-bold` | `700` | heading |

#### Line Heights

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `--line-height-16` | `1rem` | compact text |
| `--line-height-18` | `1.125rem` | headings kecil |
| `--line-height-20` | `1.25rem` | headings sedang |
| `--line-height-24` | `1.5rem` | body |
| `--line-height-28` | `1.75rem` | readability |

#### Web Fonts Loading

- Plus Jakarta Sans (weights `400;500;600;700`) di-load via `next/font/google` (`Plus_Jakarta_Sans` dengan CSS variable `--font-plus-jakarta` dan `display: "swap"`) di `src/app/layout.tsx`, sehingga file `.woff2` di-self-host otomatis saat `next build`.
- Angka statistik dan tabel menggunakan `font-variant-numeric: tabular-nums` agar kolom sejajar rapi.
- Semua font menggunakan `antialiased` rendering untuk kualitas tampilan di Windows.

---

### 4.2 Warna (Primary Palette — Orange)

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `--color-primary-900` | `#F46523` | Tombol utama, highlight |
| `--color-primary-800` | `#F57439` | Hover state |
| `--color-primary-700` | `#F6844F` | Icon focus |
| `--color-primary-600` | `#F79365` | |
| `--color-primary-500` | `#F8A37B` | Dark mode primary |
| `--color-primary-400` | `#FAB291` | |
| `--color-primary-300` | `#FBC1A7` | |
| `--color-primary-200` | `#FCD1BD` | |
| `--color-primary-100` | `#FDE0D3` | Background lembut |
| `--color-primary-50` | `#FEF0E9` | Background sangat lembut |

### 4.3 Warna (Secondary Palette — Green)

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `--color-secondary-900` | `#01684B` | Status positif |
| `--color-secondary-800` | `#1A775D` | |
| `--color-secondary-700` | `#34866F` | |
| `--color-secondary-600` | `#4D9581` | |
| `--color-secondary-500` | `#67A493` | |
| `--color-secondary-400` | `#80B4A5` | |
| `--color-secondary-300` | `#99C3B7` | |
| `--color-secondary-200` | `#B3D2C9` | Background lembut |
| `--color-secondary-100` | `#CCE1DB` | |
| `--color-secondary-50` | `#E6F0ED` | |

### 4.4 Warna (Warning Palette — Amber)

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `--color-warning-900` | `#F4A723` | Status peringatan |
| `--color-warning-500` | `#F8CA7B` | Dark mode warning |
| `--color-warning-50` | `#FEF6E9` | Background |

### 4.5 Warna (Danger Palette — Red)

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `--color-danger-900` | `#B91C1C` | Status error |
| `--color-danger-500` | `#D57777` | Dark mode danger |
| `--color-danger-50` | `#F8E8E8` | Background |

### 4.6 Warna (Success Palette — Teal)

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `--color-success-900` | `#15803D` | Status sukses |
| `--color-success-500` | `#73B38B` | Dark mode success |
| `--color-success-50` | `#E8F2EC` | Background |

### 4.7 Warna (Neutral Palette — Gray)

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `--color-neutral-900` | `#212121` | Teks gelap |
| `--color-neutral-800` | `#373737` | |
| `--color-neutral-700` | `#4D4D4D` | |
| `--color-neutral-600` | `#646464` | Teks sekunder |
| `--color-neutral-500` | `#7A7A7A` | |
| `--color-neutral-400` | `#909090` | Dark mode text-muted |
| `--color-neutral-300` | `#A6A6A6` | |
| `--color-neutral-200` | `#BCBCBC` | Border light |
| `--color-neutral-100` | `#D3D3D3` | |
| `--color-neutral-50` | `#E9E9E9` | Background light |

### 4.8 Semantic Aliases (Light Mode)

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `--color-bg` | `#FFFFFF` | Latar halaman |
| `--color-surface` | `#FAFAFA` | Kartu, panel |
| `--color-text` | `var(--color-neutral-900)` | Teks utama |
| `--color-text-muted` | `var(--color-neutral-600)` | Teks sekunder |
| `--color-border` | `var(--color-neutral-200)` | Garis pemisah |
| `--color-primary` | `var(--color-primary-900)` | Tombol utama |
| `--color-primary-contrast` | `#FFFFFF` | Teks di atas primary |
| `--color-accent` | `var(--color-primary-700)` | Fokus keyboard |
| `--color-success` | `var(--color-success-900)` | Status sukses |
| `--color-warning` | `var(--color-warning-900)` | Peringatan |
| `--color-danger` | `var(--color-danger-900)` | Error |

### 4.9 Semantic Aliases (Dark Mode)

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `--color-bg` | `#0F1117` | Latar halaman gelap |
| `--color-surface` | `#161B22` | Kartu, panel |
| `--color-text` | `#E6EDF3` | Teks utama |
| `--color-text-muted` | `var(--color-neutral-400)` | Teks sekunder |
| `--color-border` | `var(--color-neutral-700)` | Garis pemisah |
| `--color-primary` | `var(--color-primary-500)` | Tombol utama |
| `--color-primary-contrast` | `var(--color-neutral-900)` | Teks di atas primary |
| `--color-accent` | `var(--color-primary-400)` | Fokus keyboard |
| `--color-success` | `var(--color-success-400)` | Status sukses |
| `--color-warning` | `var(--color-warning-500)` | Peringatan |
| `--color-danger` | `var(--color-danger-500)` | Error |

### 4.10 Skala Choropleth (5-class Sequential)

| Kelas | Token | Nilai | Pemakaian |
| --- | --- | --- | --- |
| 1 | `--color-choropleth-1` | `var(--color-primary-100)` | Nilai rendah |
| 2 | `--color-choropleth-2` | `var(--color-primary-300)` | |
| 3 | `--color-choropleth-3` | `var(--color-primary-700)` | |
| 4 | `--color-choropleth-4` | `var(--color-primary-900)` | |
| 5 | `--color-choropleth-5` | `var(--color-neutral-900)` | Nilai tinggi |
| No-data | `--color-choropleth-nodata-bg` | `var(--color-neutral-200)` | Tanpa data (light) |
| No-data | `--color-choropleth-nodata-stripe` | `var(--color-neutral-500)` | Tanpa data (dark) |

- Sekuensial satu hue (orange ke hitam), aman untuk buta warna (luminansi menurun bertahap).
- Hindari kombinasi merah–hijau.
- Wilayah **tanpa data** wajib memakai pola garis diagonal abu-abu, bukan warna kelas terendah.

### 4.11 Spasi (8px Grid)

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `--space-4` | `0.25rem` | 4px |
| `--space-8` | `0.5rem` | 8px |
| `--space-12` | `0.75rem` | 12px |
| `--space-16` | `1rem` | 16px |
| `--space-24` | `1.5rem` | 24px |
| `--space-32` | `2rem` | 32px |
| `--space-48` | `3rem` | 48px |
| `--space-64` | `4rem` | 64px |

### 4.12 Radius

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `--radius-input` | `6px` | Input/tombol |
| `--radius-card` | `10px` | Kartu/panel |
| `--radius-sheet` | `16px` | Bottom sheet/drawer |
| `--radius-full` | `9999px` | Badge/pill |

### 4.13 Bayangan

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `--shadow-xs` | `0 1px 2px rgba(0,0,0,0.05)` | Hover kecil |
| `--shadow-sm` | `0 1px 3px rgba(0,0,0,0.1)` | Tooltip |
| `--shadow-md` | `0 4px 6px rgba(0,0,0,0.1)` | Dropdown |
| `--shadow-lg` | `0 10px 15px rgba(0,0,0,0.1)` | Modal |
| `--shadow-floating` | `0 8px 24px rgba(0,0,0,0.14)` | Drawer/popover |

### 4.14 Layout

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `--layout-split-map` | `60%` | Panel peta (desktop) |
| `--layout-split-panel` | `40%` | Panel leader-board (desktop) |
| `--explorer-sidebar-width` | `380px` | Sidebar filter |
| `--explorer-drawer-width` | `400px` | Drawer detail |

**Breakpoint split layout:** `>= 1280px` (desktop). Mobile/tablet tampilan stack vertikal.

### 4.15 Transisi & Animasi

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `--transition-fast` | `150ms cubic-bezier(0.2,0,0,1)` | Hover, toggle |
| `--transition-base` | `220ms cubic-bezier(0.2,0,0,1)` | Modal, drawer |
| `--transition-slow` | `300ms cubic-bezier(0.2,0,0,1)` | Full page transition |

- Semua animasi menggunakan `prefers-reduced-motion` media query.
- Wajib menghormati `@media (prefers-reduced-motion: reduce)`.

### 4.16 Z-Index

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `--z-base` | `0` | Normal |
| `--z-dropdown` | `100` | Dropdown |
| `--z-sticky` | `200` | Sticky header |
| `--z-fixed` | `300` | Fixed header |
| `--z-modal-backdrop` | `400` | Modal backdrop |
| `--z-modal` | `500` | Modal |
| `--z-popover` | `600` | Popover |
| `--z-tooltip` | `700` | Tooltip |

---

Setiap pasangan teks dan latar wajib memenuhi kontras minimum WCAG 2.2 AA (`4.5:1` untuk teks normal, `3:1` untuk teks besar dan komponen UI).

## 5. Spesifikasi Komponen Inti

## 5. Spesifikasi Komponen Inti

- **Indicator Selector:** pilihan indikator (median harga, pertumbuhan harga, volume penjualan, suku bunga, pertumbuhan populasi, migrasi bersih), pemilih periode, pemilih state, serta tombol reset. Pembaruan menggunakan debounce `300ms`.
- **Suburb Card:** menampilkan nama suburb, kode SAL & state, tiga indikator utama beserta perubahannya, dan `DataQualityBadge`.
- **Data Quality Badge:** tiga tingkat (`Lengkap`, `Sebagian`, `Terbatas`) dengan ikon + label teks eksplisit serta keterangan cakupan sumber data.
- **Metric Panel:** kartu indikator dengan angka `tabular-nums`, perubahan periode, dan pembanding terhadap median state.
- **Trend Chart:** grafik garis dengan sumbu berlabel, rentang periode jelas, pita ketidakpastian (bila proyeksi), serta ringkasan teks/tabel alternatif bagi pembaca layar.
- **Source Footnote:** setiap panel data mencantumkan sumber resmi dan periode/tanggal pembaruan.
- **Empty, Loading, & Error State:** skeleton saat memuat, penjelasan langkah berikutnya saat data kosong atau gagal dimuat, serta tombol coba lagi.

## 6. Aturan Peta

- Batas wilayah mengacu pada ASGS (SAL/SA2) dengan simplifikasi geometri per level zoom.
- Zoom rendah menampilkan agregasi wilayah (SA4/LGA); zoom tinggi menampilkan suburb (SAL).
- Legenda selalu terlihat lengkap dengan satuan dan rentang nilai tiap kelas.
- Hover menampilkan nama wilayah dan nilai indikator; klik membuka drawer rincian tanpa menggeser viewport secara mengejutkan.
- Kontrol peta dapat dioperasikan dengan keyboard, dan selalu tersedia **tampilan daftar/tabel** sebagai alternatif setara peta.

## 7. Interaksi dan Gerak

- Durasi transisi `150ms`–`250ms` dengan easing halus.
- Wajib menghormati `@media (prefers-reduced-motion: reduce)`.
- Fokus keyboard selalu tampak jelas (`2px solid var(--color-accent)` dengan `outline-offset: 2px`).

## 8. Aksesibilitas

- Target kepatuhan: **WCAG 2.2 AA**.
- Informasi tidak pernah disampaikan lewat warna semata.
- Seluruh kontrol form memiliki `<label>` terasosiasi, dan visualisasi grafik disertai ringkasan teks atau tabel data.

## 9. Konten, Nada, dan Disclaimer Wajib

- Gunakan bahasa objektif dan netral. Hindari klaim spekulatif seperti *"pasti naik"* atau *"investasi terbaik"*.
- Data kriminalitas disajikan sebagai angka per `100.000` penduduk beserta periode, sumber, dan catatan metodologi state.
- **Disclaimer wajib** pada seluruh halaman analitik dan detail suburb:
  > Informasi ini bersifat umum dan hanya untuk tujuan analitik pasar, bukan merupakan nasihat keuangan, hukum, perpajakan, atau investasi personal. Hasil bergantung pada kualitas serta cakupan data yang bervariasi antar wilayah. Konsultasikan dengan profesional berlisensi sebelum mengambil keputusan properti atau keuangan.
- Seluruh teks antarmuka disimpan terpusat di modul pesan/terjemahan agar siap mendukung penambahan bahasa.

## 10. Target Performa

- Muat komponen peta berat secara lazy; indikator deskriptif dibaca dari hasil batch database, bukan dihitung ulang di browser.
- Target LCP `< 2,5 detik` pada jaringan 4G, dan pembaruan tampilan setelah debounce filter `< 200ms`.

