# Tahap 2: Relasi Navigasi (`01-navigasi.md`)

**Proyek:** `property-market-web` (PropMark — Australia Property Market Intelligence Platform)
**Tanggal Analisis:** 28 Desember 2026
**Status Dokumen:** Tahap 2 Selesai — Menunggu Konfirmasi untuk Tahap 3

---

## Ringkasan Guard Global (Syarat Akses Rute)

| Lingkup Rute | Mekanisme Guard | Syarat & Perilaku | Status | Bukti |
|---|---|---|---|---|
| `src/app/(app)/*` (`/market`, `/prediction`, `/profile`, `/suburbs/[code]`) | Server Component `ProtectedAppLayout` | Memanggil `getSessionUser()`. Jika `user === null`, langsung `redirect("/")`. Jika query `getSessionUser()` melempar error DB: cek `extractSessionToken()`; bila tidak ada cookie token -> `redirect("/")`; bila ada cookie token -> render children dengan `user={null}` agar error state lokal dapat tampil. | TERKONFIRMASI | `src/app/(app)/layout.tsx:16-43` |
| `/login`, `/register` | Server Component Page | Memanggil `getSessionUser().catch(() => null)`. Jika `user` sudah login, langsung `redirect("/market")`. | TERKONFIRMASI | `src/app/(public)/login/page.tsx:8-11`, `src/app/(public)/register/page.tsx:8-11` |
| `/` (Landing Page) | Server Component `HomePage` | Memanggil `getSessionUser().catch(() => null)` untuk menentukan prop `isAuthenticated` (mengubah target tombol CTA/navbar). | TERKONFIRMASI | `src/app/(public)/page.tsx:15-19` |
| `/api/admin/*` | `requireAdmin()` | Membutuhkan sesi aktif (`401`) dan `user.role === "admin"` (`403`). Tidak ada halaman UI admin aktif di `src/app/(admin)/admin/`. | TERKONFIRMASI | `src/lib/auth/session.ts:161-182` |

---

## 1. Module Publik & Autentikasi (`/`, `/login`, `/register`)

### Peta Tombol, Link, Dropdown & Redirect

| Halaman / Komponen | Elemen Interaktif | Arah / Aksi | Syarat / Kondisi | Status | Bukti |
|---|---|---|---|---|---|
| `/` (`LandingHero`) | Brand `PropMark` | `/` | Selalu aktif | TERKONFIRMASI | `LandingHero.tsx:177` |
| `/` (`LandingHero`) | Link `About`, `Contact` | Anchor `#about`, `#footer` | Selalu aktif | TERKONFIRMASI | `LandingHero.tsx:182-186` |
| `/` (`LandingHero`) | Link `Sign in` / `Explore map` | Jika `isAuthenticated === false` -> `/login`; jika `true` -> `/market` | Bergantung status login dari `HomePage` | TERKONFIRMASI | `LandingHero.tsx:188-190` |
| `/` (`LandingHero`) | Tombol hamburger (`Toggle navigation menu`) | Membuka/menutup `mobileDrawer` (`Houses`, `Units`, `About`, `Contact`, `Explore map`) | Tampil di viewport mobile/tablet; link `Houses`/`Units`/`Explore map` membelok ke `/login?next=...` jika belum login | TERKONFIRMASI | `LandingHero.tsx:194-258` |
| `/` (`LandingHero`) | Dropdown `Houses` / `Units` + Input Search + Submit `Explore map` | Jika belum login -> `/login?next=%2Fmarket%3F...`; jika sudah login -> `/market?type=...&q=...&sal=...&state=...` | Autocomplete aktif saat `searchQuery.trim()` terisi (memanggil `GET /api/suburbs/autocomplete`); parameter `sal` & `state` ikut terbawa hanya jika user memilih item dari saran | TERKONFIRMASI | `LandingHero.tsx:66-158, 328-446` |
| `/` (`LandingAboutStats`, `LandingAdvantagesCards`, `LandingAdvantagesList`, `LandingCtaBanner`, `LandingFooter`) | Tombol/link `Learn more about us`, `Explore the map`, baris `01–05`, footer `Houses`/`Units`/`Suburb profile` | `/market` atau `/market?type=units` atau `/market?type=houses` (anchor `#about`/`#footer` untuk Methodology/About/Contact/Privacy/Terms/Data sources) | Tidak memakai cek `isAuthenticated`; jika belum login saat diklik, `ProtectedAppLayout` di `(app)/layout.tsx` akan langsung `redirect("/")` kembali ke Landing Page | TERKONFIRMASI | `LandingAboutStats.tsx:34`, `LandingAdvantagesList.tsx:8-34, 55`, `LandingCtaBanner.tsx:19`, `LandingFooter.tsx:28-64`, `(app)/layout.tsx:41-43` |
| `/` (`LandingAdvantagesCards`) | Kartu tab tablet (`onClick={() => setActiveTabletCard(0/1/2)}`) | Mengganti kartu aktif pada tampilan tablet | State lokal komponen | TERKONFIRMASI | `LandingAdvantagesCards.tsx:70, 96, 123` |
| `/login` (`LoginForm`) | Logo `PropMark`, Link `Forgot password?`, Link `Sign up` | Logo -> `/`; `Forgot password?` -> `/#footer`; `Sign up` -> `/register` | Selalu aktif (`Forgot password?` hanya mengarah ke footer, bukan halaman reset password) | TERKONFIRMASI | `AuthSplitLayout.tsx:18`, `LoginForm.tsx:191, 263` |
| `/login` (`LoginForm`) | Tombol `Show/Hide password` & Submit `Sign in` | Submit memanggil `POST /api/auth/login`. Jika sukses (`200`) -> `router.push(safeNext)` (default `/market` jika query `?next` tidak valid/tidak diawali `/`). Jika `401`/`403`/`429`/`400`/`500` -> tampil `AuthAlertBanner` atau error field. | Validasi frontend: `identifier` wajib (<=255), `password` wajib (<=128). Tombol submit diblokir saat `isSubmitting`, `rate_limit` (`secondsLeft > 0`), atau `account_disabled` (`403`). Checkbox `Remember me` adalah state UI lokal (`rememberMe`) yang **tidak dikirim** ke payload `/api/auth/login`. | TERKONFIRMASI | `LoginForm.tsx:24-131, 224-258` |
| `/register` (`RegisterForm`) | Logo `PropMark`, Link `Sign in`, Submit `Create account` | Logo -> `/`; `Sign in` -> `/login`. Submit memanggil `POST /api/auth/signup`. Jika sukses (`200`) -> `router.push(safeNext)` (default `/market`). Jika `409`/`429`/`400`/`500` -> tampil banner/error field. | Validasi frontend: `name` (1–100), `username` (3–50, `^[a-z0-9_.]+$`), `email` (format email & <=255), `password` (8–128), `confirmPassword === password`. Tombol diblokir saat `isSubmitting` atau `rate_limit`. | TERKONFIRMASI | `RegisterForm.tsx:76-188, 449-478` |

### Diagram Mermaid — Module Publik & Autentikasi

```mermaid
flowchart TD
    L["Landing Page (/)"] -->|Klik Sign in belum login| LG["Login (/login)"]
    L -->|Klik Explore map atau Search belum login| LGN["Login (/login?next=...)"]
    L -->|Klik Explore map atau Search sudah login| MKT["Market Explorer (/market)"]
    L -->|Klik CTA /market tanpa login| GUARD["ProtectedAppLayout (app)/layout.tsx"]
    GUARD -->|Session tidak valid| L
    GUARD -->|Session valid| MKT
    LG -->|Klik Sign up| REG["Register (/register)"]
    REG -->|Klik Sign in| LG
    LG -->|POST /api/auth/login 200 OK| SAFE["safeNext atau /market"]
    REG -->|POST /api/auth/signup 200 OK| SAFE
    LG -->|401 / 403 / 429 / 500| LGB["AuthAlertBanner + Blokir Submit"]
    REG -->|409 / 429 / 400 / 500| REGB["AuthAlertBanner + Error Field"]
    LG -->|Forgot password?| FOOT["Landing Footer (/#footer)"]
```

---

## 2. Navigasi Global: Sidebar & HomeNavbar (Lintas Module App)

| Komponen | Elemen Interaktif | Arah / Aksi | Syarat / Kondisi | Status | Bukti |
|---|---|---|---|---|---|
| `Sidebar` | Brand Mark / Brand Lockup (`Aussie Property`) | `/` | Selalu aktif | TERKONFIRMASI | `Sidebar.tsx:318, 376` |
| `Sidebar` | Menu `Market Explorer` | `/market` | Hanya dapat diakses setelah melewati `(app)/layout.tsx` | TERKONFIRMASI | `Sidebar.tsx:28-33, 419` |
| `Sidebar` | Menu `Price Prediction` | `/prediction` | Hanya dapat diakses setelah melewati `(app)/layout.tsx` | TERKONFIRMASI | `Sidebar.tsx:36-40, 419` |
| `Sidebar` | Menu `Suburb Profile` & `Data Map` | `href="#"` (tidak berpindah halaman) | Stub menu statis | TERKONFIRMASI | `Sidebar.tsx:43-55` |
| `Sidebar` | Avatar & Blok Profil Pengguna | `/profile` | Menampilkan inisial/nama dari `AuthSessionContext` atau fallback `GET /api/auth/me` | TERKONFIRMASI | `Sidebar.tsx:203-220, 521-523` |
| `Sidebar` | Tombol `Expand Sidebar` / `Collapse Sidebar` | Toggle state `isExpanded` (lebar/ringkas) | Tombol Escape juga menutup mode expanded | TERKONFIRMASI | `Sidebar.tsx:231-241, 616-636` |
| `HomeNavbar` | Brand Lockup (`Australia Property`) | `/` | Selalu aktif | TERKONFIRMASI | `HomeNavbar.tsx:55-60` |
| `HomeNavbar` | `PropertyTypeToggle` (`Houses` / `Units`) | Memanggil `onPropertyTypeChange("houses" \| "units")` | Mengubah state & warna tema aksen halaman induk | TERKONFIRMASI | `HomeNavbar.tsx:76`, `PropertyTypeToggle.tsx:20-45` |
| `HomeNavbar` | `StateFilterDropdown` | Membuka listbox `All Australia`, `NSW`, `VIC`, `QLD`, `WA`, `SA`, `TAS`, `ACT`, `NT` -> `onStateChange` | Ditampilkan jika `showStateFilter === true` (`/market` dan `/suburbs/[code]`; disembunyikan di `/prediction` dan `/profile`) | TERKONFIRMASI | `HomeNavbar.tsx:77-79`, `StateFilterDropdown.tsx:12-26`, `PricePredictionClient.tsx:140`, `ProfilePageClient.tsx:48` |
| `HomeNavbar` | `YearFilterDropdown` | Membuka dropdown tahun (2021–2026) -> `onYearChange` | Ditampilkan jika `showYearFilter === true` (`/market` dan `/suburbs/[code]`; disembunyikan di `/prediction` dan `/profile`) | TERKONFIRMASI | `HomeNavbar.tsx:80-87`, `PricePredictionClient.tsx:141`, `ProfilePageClient.tsx:49` |
| `HomeNavbar` | `SuburbSearchBox` | Mengetik memanggil `GET /api/suburbs/autocomplete`; memilih saran memanggil `onSelectSuggestion` | Perilaku saat dipilih berbeda per halaman: di `/market` men-zoom peta & set suburb terpilih; di `/suburbs/[code]`, `/prediction`, dan `/profile` menavigasi ke `/suburbs/[salCode2021]` | TERKONFIRMASI | `HomeNavbar.tsx:88`, `MarketPage:177-179`, `SuburbDetailPageClient.tsx:131-135`, `PricePredictionClient.tsx:142-146`, `ProfilePageClient.tsx:50-52` |

---

## 3. Module Market Explorer (`/market` & `/suburbs/[code]`)

### A. Market Explorer (`/market`)

| Area / Komponen | Elemen Interaktif | Arah / Aksi | Syarat / Kondisi | Status | Bukti |
|---|---|---|---|---|---|
| `AustraliaMap` | Segmented Toggle `By State` / `Trend` | Mengganti `panelViewMode` antara tampilan peta (`state`) dan grafik tren (`trend`) | Tampil di header kartu peta | TERKONFIRMASI | `AustraliaMap.tsx:486-525` |
| `AustraliaMap` | Tombol `+` (`Zoom in`) & `-` (`Zoom out`) | Mengubah `view.scale` (`* 1.35` / `/ 1.35`) pada canvas peta | Selalu aktif saat data GeoJSON siap | TERKONFIRMASI | `MapFloatingControls.tsx:34-39`, `AustraliaMap.tsx:573-577` |
| `AustraliaMap` (National View) | Klik Poligon State / Hover State | Hover menampilkan tooltip; klik men-toggle `activeNationalState` -> memunculkan `MapStateInspectionCard` + `MapSuburbTierPanel` | Hanya saat `selectedState === "All Australia"` | TERKONFIRMASI | `AustraliaMap.tsx:614-631, 718-750` |
| `MapStateInspectionCard` | Klik Kartu State (`onExploreSuburbs`) | Drill-down ke State View (`onStateSelect(activeNationalState)`) | Muncul saat `activeNationalState` aktif di National View | TERKONFIRMASI | `MapStateInspectionCard.tsx:80`, `AustraliaMap.tsx:748` |
| `AustraliaMap` (State View) | Klik Poligon Suburb | Memilih suburb (`featuredSuburb`) & menampilkan `MapSuburbInspectionCard` | Hanya saat `selectedState !== "All Australia"` | TERKONFIRMASI | `AustraliaMap.tsx:632-655, 753-768` |
| `MapSuburbInspectionCard` | Tombol `View Suburb Profile` & Tombol Close (`X`) | `View Suburb Profile` -> `/suburbs/[id]?type=...&year=...`; Close (`X`) -> `onSuburbSelect(null)` | Muncul saat `isStateSelected && featuredSuburb` | TERKONFIRMASI | `MapSuburbInspectionCard.tsx:200, 369-391`, `AustraliaMap.tsx:753-768`, `market/page.tsx:148-152` |
| `StateLocator` | Mini-map locator di pojok kanan bawah | Klik mengembalikan peta ke `All Australia` (`onResetToNational`) | Muncul saat `isStateSelected` (`selectedState !== "All Australia"`) | TERKONFIRMASI | `StateLocator.tsx:25`, `AustraliaMap.tsx:771-778` |
| `MapTrendChartView` | Tombol `Select all` & Chip State | Memilih semua atau toggle seri tren harga state di grafik | Muncul saat `panelViewMode === "trend"` | TERKONFIRMASI | `MapTrendChartView.tsx:537, 936, 961` |
| `SuburbLeaderboard` | Popover `FilterQualityRisk` (`Filter`, `Apply`, `Reset`, `Close`) | Membuka popover filter kualitas; `Apply` menyaring `filteredSuburbs` & dapat mengubah `selectedState`; `Reset` kembali ke default | Selalu tersedia di header Leaderboard | TERKONFIRMASI | `FilterQualityRisk.tsx:202, 272, 534, 555`, `SuburbLeaderboard.tsx:603-624` |
| `SuburbLeaderboard` | Tombol info (`Composite score methodology info`) | Membuka/menutup tooltip metodologi skor | Muncul pada `viewVariant === "top-suburbs"` | TERKONFIRMASI | `SuburbLeaderboard.tsx:627-675` |
| `SuburbLeaderboard` | Header kolom sort (`Rank`, `Suburb`, `State`, `Median`, `YoY`) | Mengurutkan baris tabel ascending/descending | Aktif di National View & State/Top Suburbs View | TERKONFIRMASI | `SuburbLeaderboard.tsx:701-716, 885-921` |
| `SuburbLeaderboard` | Klik baris State (National) atau baris Suburb (Top Suburbs) | Baris State -> `onStateSelect(stateCode)` (drill-down ke state). Baris Suburb -> `onSuburbSelect(item)` (menyorot suburb & membuka `MapSuburbInspectionCard`). | Baris suburb menampilkan `TablePagerBar` (`Prev`/`Next`) jika `sortedSuburbs.length > 0` | TERKONFIRMASI | `SuburbLeaderboard.tsx:751-755, 962, 1113-1122` |
| `MarketExplorerPage` | Kondisi `isServerError === true` | Mengganti tampilan utama menjadi `ErrorStatePage` (`Error 500`) dengan tombol `Try again` (`retryLoad`) & `Back to Home` (`/`) | Terjadi jika `GET /api/suburbs/leaderboard` mengembalikan HTTP `>= 500` | TERKONFIRMASI | `useDashboardData.ts:165-169, 184-187`, `market/page.tsx:154-164` |
| `PanelDrawerDetailSuburb` & `ResetViewButton` | Komponen tersimpan di repo | **Tidak dipakai/dirender** di halaman mana pun saat ini (`Select-String` nihil import di `src/`). | Dead/unused components untuk QA | TERKONFIRMASI | Pengecekan import `ResetViewButton\|PanelDrawerDetailSuburb` (0 hasil) |

### B. Detail Suburb (`/suburbs/[code]`)

| Komponen | Elemen Interaktif | Arah / Aksi | Syarat / Kondisi | Status | Bukti |
|---|---|---|---|---|---|
| `SuburbDetailPageClient` | Breadcrumb `Market Explorer` | `/market?type=${propertyType}` | Selalu aktif | TERKONFIRMASI | `SuburbDetailPageClient.tsx:151-156` |
| `SuburbOverviewSection` | Toggle `Houses` / `Units` & Tombol `View on map` | Toggle memanggil `onPropertyTypeChange` -> fetch ulang `GET /api/suburbs/[code]/quick-inspect`. `View on map` -> `/market?type=...&year=...&state=...&sal=...&suburb=...` | `View on map` mengaktifkan suburb langsung tanpa men-trigger search ulang (`preserveSearch = !qParam`) | TERKONFIRMASI | `SuburbOverviewSection.tsx:187, 208`, `SuburbDetailPageClient.tsx:97-110`, `market/page.tsx:48-68` |
| `SuburbPriceTrendCard` | Tab rentang waktu `3Y` / `5Y` / `10Y` | Mengganti rentang tahun grafik `SuburbPriceTrendCard` (`range`) | State lokal kartu | TERKONFIRMASI | `SuburbPriceTrendCard.tsx:24, 160` |
| `SuburbSocioEconomicCard` / `SuburbCrimeCard` / dll. | Tombol ikon info (`SuburbInfoIcon`) | Hover/fokus/klik menampilkan popover penjelasan metrik | State lokal komponen | TERKONFIRMASI | `SuburbInfoIcon.tsx` (`Select-String` di `src/components/suburb/`) |
| Tombol `Save to Watchlist` di `/suburbs/[code]` atau `/market` | — | **TIDAK DITEMUKAN** di UI saat ini | Endpoint `/api/watchlist` (`POST`/`DELETE`) ada di backend, tetapi belum ada tombol UI di halaman detail suburb atau peta untuk menambah/menghapus watchlist | TERKONFIRMASI | Pengecekan `/api/watchlist` di `src/**/*.tsx` (0 hasil) |

### Diagram Mermaid — Module Market Explorer & Detail Suburb

```mermaid
flowchart TD
    MKT["Market Explorer (/market)"] -->|Klik toggle By State / Trend| VIEW["Mode Peta vs Grafik Tren"]
    MKT -->|National View: Klik State di Peta| STCARD["MapStateInspectionCard + TierPanel"]
    STCARD -->|Klik Kartu State| STVIEW["State View (Suburb Choropleth)"]
    MKT -->|StateFilterDropdown / Klik Baris State di Leaderboard| STVIEW
    STVIEW -->|Klik Suburb di Peta atau Leaderboard| SUBCARD["MapSuburbInspectionCard"]
    STVIEW -->|Klik StateLocator| MKT
    SUBCARD -->|Klik Close X| STVIEW
    SUBCARD -->|Klik View Suburb Profile| DETAIL["Detail Suburb (/suburbs/[code])"]
    MKT -->|SuburbSearchBox pilih saran| STVIEW
    MKT -->|API Leaderboard status >= 500| ERR500["ErrorStatePage (Error 500)"]
    ERR500 -->|Klik Try again| MKT
    ERR500 -->|Klik Back to Home| HOME["Landing (/)"]
    DETAIL -->|Breadcrumb atau View on map| MKT
    DETAIL -->|HomeNavbar StateFilter| STVIEW
    DETAIL -->|HomeNavbar Search pilih saran| DETAIL2["Detail Suburb Lain (/suburbs/[code])"]
    DETAIL -->|Tab 3Y / 5Y / 10Y| TREND["Update Grafik Price Trend"]
```

---

## 4. Module Price Prediction (`/prediction`)

*(Catatan: Modul ini dikecualikan dari scope pengujian QA yang diminta sebelumnya, tetap dipetakan di sini untuk kelengkapan analisis codebase.)*

| Komponen | Elemen Interaktif | Arah / Aksi | Syarat / Kondisi | Status | Bukti |
|---|---|---|---|---|---|
| `PricePredictionClient` | Tombol `Reset Form` | Mengembalikan `propertyType` ke `"houses"`, `propertyForm` & `forecastForm` ke nilai awal, serta status hasil ke `"idle"` | Selalu aktif | TERKONFIRMASI | `PricePredictionClient.tsx:85-97, 157` |
| `PricePredictionClient` | Tab `Property price` & Tab `Price forecast` | Mengganti `activeTab` antara `PropertyPriceTab` dan `PriceForecastTab` | State lokal halaman | TERKONFIRMASI | `PricePredictionClient.tsx:167-207` |
| `PropertyDetailsForm` (`PropertyPriceTab`) | Pemilih State (`StateSegmentedField`), Autocomplete Suburb/Postcode (`SuburbAutocompleteField`), tombol subtype (`House`/`Townhouse`/`Villa` atau `Unit`/`Apartment`/`Studio`), stepper +/- Bedrooms/Bathrooms, input Land size, tombol `Predict Price` | Memanggil `handlePredictPrice`: set status `"loading"` selama `650ms` lalu `"ready"` (perhitungan lokal di `predictionCalculators.ts`, tanpa request ke backend prediksi) | Validasi/pencarian suburb memanggil `GET /api/suburbs/autocomplete`; tidak ada API prediksi di backend | TERKONFIRMASI | `PricePredictionClient.tsx:99-107`, `PropertyDetailsForm.tsx:184-344`, `SuburbAutocompleteField.tsx` |
| `ForecastScopeForm` (`PriceForecastTab`) | Field lokasi & parameter forecast, tombol submit | Memanggil `handleRunForecast`: simulasi loading timer lalu tampil `PriceForecastResult` | Perhitungan lokal klien (`predictionCalculators.ts`) | TERKONFIRMASI | `ForecastScopeForm.tsx:258`, `PricePredictionClient.tsx:108-123` |

### Diagram Mermaid — Module Price Prediction

```mermaid
flowchart LR
    PRD["Price Prediction (/prediction)"] -->|Klik Tab Property price| TAB1["PropertyPriceTab + PropertyDetailsForm"]
    PRD -->|Klik Tab Price forecast| TAB2["PriceForecastTab + ForecastScopeForm"]
    PRD -->|Klik Reset Form| RST["Reset Form & Status Idle"]
    PRD -->|HomeNavbar Search pilih suburb| SUB["Detail Suburb (/suburbs/[code])"]
    TAB1 -->|Submit Predict Price| LOAD1["Status Loading (650ms)"]
    LOAD1 --> RES1["PropertyPriceResult (Kalkulator Lokal)"]
    TAB2 -->|Submit Forecast| LOAD2["Status Loading"]
    LOAD2 --> RES2["PriceForecastResult (Kalkulator Lokal)"]
```

---

## 5. Module Profil Pengguna, Preferensi & Sesi (`/profile`)

| Komponen | Elemen Interaktif | Arah / Aksi | Syarat / Kondisi | Status | Bukti |
|---|---|---|---|---|---|
| `ProfilePageClient` | Breadcrumb `Dashboard` | `/market` | Selalu aktif saat data user ter-load | TERKONFIRMASI | `ProfilePageClient.tsx:64-66` |
| `AccountInfoCard` | Tombol `Edit profile` | Toggle banner informasi `"Account details are managed by your workspace administrator."` | Tidak membuka form edit atau memanggil API update profil | TERKONFIRMASI | `AccountInfoCard.tsx:101-118` |
| `WatchlistCard` | Baris item suburb (saat `items.length > 0`) | Link ke `/suburbs/[salCode2021]` | Menampilkan harga sesuai `propertyType` aktif dan YoY | TERKONFIRMASI | `WatchlistCard.tsx:71-97` |
| `WatchlistCard` | Tombol `Explore the market` (saat `items.length === 0`) | Link ke `/market` | Hanya tampil saat daftar watchlist kosong | TERKONFIRMASI | `WatchlistCard.tsx:56-68` |
| `AppPreferencesCard` | `StateFilterDropdown` (`Default state`), `PropertyTypeToggle` (`Default property type`), `ThemePreviewSelector` (`Light` / `Dark`) | Mengubah draft state lokal & memicu indicator `You have unsaved changes` | Menjalankan `dismissToast()` jika toast sebelumnya masih tampil | TERKONFIRMASI | `AppPreferencesCard.tsx:177-243` |
| `AppPreferencesCard` | Tombol `Reset` & Tombol `Save changes` | `Reset` mengembalikan draft ke `savedPrefs`. `Save changes` memanggil `PATCH /api/auth/preferences`; jika `401` -> panggil `onUnauthorized()` (tampil `ProfileAuthRedirectCard`); jika `200` -> simpan theme ke DOM + `localStorage`, panggil `router.refresh()`, tampilkan `PreferencesToast` (`saved`) selama 4,2 detik; jika error -> tampilkan `PreferencesToast` (`error`) dengan tombol `Try again`. | Kedua tombol `disabled` bila `!isDirty || isSaving` | TERKONFIRMASI | `AppPreferencesCard.tsx:104-164, 246-277`, `PreferencesToast.tsx:17-62` |
| `SecuritySessionCard` | Tombol `Change password` | Toggle banner informasi `"Password changes are managed by your workspace administrator."` | Tidak ada endpoint ubah password | TERKONFIRMASI | `SecuritySessionCard.tsx:45-61` |
| `SecuritySessionCard` | Tombol `Sign out` & Modal Konfirmasi (`Cancel` / `Sign out`) | Klik `Sign out` membuka modal dialog (`data-node-id="1319:26304"`). `Cancel` menutup modal. Konfirmasi `Sign out` menampilkan spinner `Signing out...`, memanggil `POST /api/auth/logout`, lalu `window.location.assign("/")`. | Tombol `Cancel` & `Sign out` disabled selama `isSigningOut === true` | TERKONFIRMASI | `SecuritySessionCard.tsx:10-24, 78-133` |
| `ProfileStateCards` (`ProfileAuthRedirectCard`) | Tombol `Go to Sign in` & Redirect Otomatis | Link ke `/login` + countdown `3 -> 0` detik lalu `router.replace("/login")` | Muncul di `ProfilePageClient` jika `sessionExpired === true` (mis. `PATCH /api/auth/preferences` merespons `401`) | TERKONFIRMASI | `ProfileStateCards.tsx:9-48`, `ProfilePageClient.tsx:57-59` |
| `ProfileStateCards` (`ProfileLoadErrorCard`) | Tombol `Try again` | Memanggil `onRetry()` atau `router.refresh()` | Muncul jika `src/app/(app)/profile/page.tsx` menangkap error DB atau `src/app/(app)/profile/error.tsx` terpicu | TERKONFIRMASI | `ProfileStateCards.tsx:54-90`, `profile/page.tsx:10-48`, `profile/error.tsx:6-20` |

### Diagram Mermaid — Module Profil Pengguna

```mermaid
flowchart TD
    PRF["Profile & Preferences (/profile)"] -->|Breadcrumb Dashboard| MKT["Market Explorer (/market)"]
    PRF -->|AccountInfoCard: Edit profile| EDITINFO["Banner Info Admin"]
    PRF -->|WatchlistCard: Item ada| SUB["Detail Suburb (/suburbs/[code])"]
    PRF -->|WatchlistCard: Kosong| MKT
    PRF -->|AppPreferencesCard: Save changes| APIP["PATCH /api/auth/preferences"]
    APIP -->|200 OK| TOASTOK["Toast Preferences saved + Sync Theme"]
    APIP -->|Error / Offline| TOASTERR["Toast Error + Tombol Try again"]
    APIP -->|401 Unauthorized| EXPIRED["ProfileAuthRedirectCard (Countdown 3s -> /login)"]
    PRF -->|SecuritySessionCard: Change password| PWDINFO["Banner Info Admin"]
    PRF -->|SecuritySessionCard: Sign out| MODAL["Modal Konfirmasi Sign out"]
    MODAL -->|Cancel| PRF
    MODAL -->|Konfirmasi Sign out| LOGOUT["POST /api/auth/logout -> Redirect /"]
    PRF -->|DB / Session Gagal Dimuat| LOADERR["ProfileLoadErrorCard + Try again"]
```

---

## 6. Module Error Halaman Global (`404` & `500`)

| File | Kondisi Terpicu | Elemen Interaktif & Arah | Status | Bukti |
|---|---|---|---|---|
| `src/app/not-found.tsx` | Rute tidak ditemukan (`404`) | `Back to Home` -> `/`, `Explore Market` -> `/market` | TERKONFIRMASI | `src/app/not-found.tsx:4-14`, `ErrorStatePage.tsx:56-79` |
| `src/app/error.tsx` | Unhandled runtime error di App Router (`500`) | `Try again` -> `reset()`, `Back to Home` -> `/` | TERKONFIRMASI | `src/app/error.tsx:6-27` |
| `src/app/global-error.tsx` | Unhandled error pada root layout (`500`) | `Try again` -> `reset()`, `Back to Home` -> `/` | TERKONFIRMASI | `src/app/global-error.tsx:6-30` |

### Diagram Mermaid — Penanganan Error Global

```mermaid
flowchart LR
    REQ["Request Halaman"] -->|Route tidak ada| E404["not-found.tsx (Error 404)"]
    E404 -->|Back to Home| HOME["Landing (/)"]
    E404 -->|Explore Market| MKT["Market Explorer (/market)"]
    REQ -->|Runtime Error| E500["error.tsx / global-error.tsx (Error 500)"]
    E500 -->|Try again| RETRY["reset()"]
    E500 -->|Back to Home| HOME
```

---

## 7. Folder & File yang Belum Dianalisis (Untuk Tahap 3–4 & `04-database.md`)

- **Detail Handler API & Validasi Backend:** `src/app/api/**/*.ts` (18 route handlers), `src/lib/validators/*.ts`, `src/lib/rate-limit.ts`, `src/lib/auth/password.ts`, `src/lib/auth/session.ts` (detail lengkap pembuatan/verifikasi sesi & cookie).
- **Detail Form Field & Mapping Data:** `src/components/prediction/PropertyDetailsForm.tsx`, `ForecastScopeForm.tsx`, `SuburbAutocompleteField.tsx`, `src/components/filters/FilterQualityRisk.tsx` (untuk pelacakan field per module di Tahap 3).
- **Database Schema, Queries, Migration & Seeding:** `src/lib/db/schema.ts`, `src/lib/db/queries/*.ts`, `src/lib/db/seed.ts`, `src/lib/db/seed-admin.ts`, `drizzle/*.sql`.
- **Script Pipeline & Geospasial:** `scripts/*.ts`, `src/lib/geo/*.ts`, `contracts/`, `docs/`, `tests/`.
