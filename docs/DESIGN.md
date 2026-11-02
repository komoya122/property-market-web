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

### 4.1 Warna (Mode Terang)

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `--color-bg` | `#FEF3E2` | Latar halaman |
| `--color-surface` | `#FFFBF5` | Kartu, panel, drawer |
| `--color-text` | `#2A1A0E` | Teks utama |
| `--color-text-muted` | `#6B5440` | Teks sekunder |
| `--color-border` | `#E6D3B3` | Garis pemisah |
| `--color-primary` | `#F4AE52` | Isi tombol utama dan status aktif (bukan teks kecil) |
| `--color-primary-contrast` | `#2A1A0E` | Teks di atas `--color-primary` (kontras ~8,8:1) |
| `--color-primary-text` | `#A84A0E` | Tautan dan teks kecil beraksen |
| `--color-accent` | `#D4621A` | Fokus keyboard, ikon, seri grafik, teks besar |
| `--color-success` | `#2E7D32` | Status baik |
| `--color-warning` | `#946200` | Data tipis, peringatan (selalu pasangkan dengan ikon & teks) |
| `--color-danger` | `#B3261E` | Error |

### 4.2 Warna (Mode Gelap — `prefers-color-scheme: dark`)

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `--color-bg` | `#1C120A` | Latar halaman gelap |
| `--color-surface` | `#2A1A0E` | Kartu, panel, drawer |
| `--color-text` | `#FEF3E2` | Teks utama |
| `--color-text-muted` | `#CDBBA3` | Teks sekunder |
| `--color-border` | `#4A3624` | Garis pemisah |
| `--color-primary` | `#F4AE52` | Isi tombol utama |
| `--color-primary-contrast` | `#2A1A0E` | Teks di atas `--color-primary` |
| `--color-primary-text` | `#F4AE52` | Tautan dan teks beraksen di latar gelap |
| `--color-accent` | `#E87A35` | Fokus keyboard, ikon, seri grafik |

Setiap pasangan teks dan latar wajib memenuhi kontras minimum WCAG 2.2 AA (`4.5:1` untuk teks normal, `3:1` untuk teks besar dan komponen UI).

### 4.3 Skala Choropleth

- Sekuensial 5 kelas satu hue dari krem ke coklat tua (aman untuk buta warna karena luminansi menurun bertahap):
  1. `#FBE3BC`
  2. `#F4AE52`
  3. `#D4621A`
  4. `#8F3D10`
  5. `#2A1A0E`
- Hindari kombinasi merah–hijau.
- Wilayah **tanpa data** wajib memakai pola garis diagonal abu-abu, bukan warna kelas terendah.

### 4.4 Tipografi

- **Font:** `Inter` (fallback: `system-ui, sans-serif`).
- **Angka metrik & tabel:** wajib memakai `font-variant-numeric: tabular-nums`.
- **Skala ukuran:** `12px`, `14px` (isi dasar), `16px`, `20px`, `24px`, `32px`.
- **Ketebalan:** `400`, `500`, `600`.
- **Tinggi baris:** `1.4` sampai `1.6`.

### 4.5 Spasi, Radius, dan Bayangan

- **Spasi:** `4px`, `8px`, `12px`, `16px`, `24px`, `32px`, `48px`.
- **Radius:** `6px` (input/tombol), `10px` (kartu/panel), `16px` (bottom sheet/drawer).
- **Bayangan:** bayangan ringan hanya untuk elemen melayang (drawer, popover).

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

