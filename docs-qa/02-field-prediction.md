# Tahap 3: Alur Data per Field — Module Price Prediction (`02-field-prediction.md`)

**Proyek:** `property-market-web`
**Tanggal Analisis:** 28 Desember 2026
**Catatan Ruang Lingkup:** Modul ini dikecualikan dari daftar uji Black-Box QA eksternal yang diminta sebelumnya, namun didokumentasikan lengkap di sini untuk memetakan celah integrasi backend.

---

## 1. Status Integrasi Backend

- **API Prediksi di Next.js (`src/app/api/`):** **TIDAK DITEMUKAN**. Tidak ada route handler `/api/predict*` atau `/api/forecast*`.
- **Klien Model API (`src/lib/model-client.ts`):** Tersedia fungsi `fetchFromModelApi()` menuju `MODEL_API_URL` (default `http://localhost:8000` di `src/lib/env.ts:10`), namun **tidak pernah dipanggil** di seluruh komponen UI maupun API route (`Select-String` hanya menemukan definisinya di `model-client.ts`).
- **Kalkulasi Saat Ini:** Seluruh estimasi pada tab `Property price` dan `Price forecast` dihitung secara lokal di browser melalui `src/components/prediction/predictionCalculators.ts` setelah timer simulasi loading `650ms` (`PricePredictionClient.tsx:99-123`).

---

## 2. Tab Property Price (`PropertyDetailsForm.tsx`)

| Field | Tipe | Wajib? | Validasi frontend | Validasi backend | Nama di payload | Endpoint API | Tabel.kolom database | Muncul/dipakai di halaman mana | Efek samping | Status | Bukti |
|---|---|---|---|---|---|---|---|---|---|---|---|
| State | Segmented / Button (`ACT`..`WA` \| `""`) | Tidak | Pilihan 8 kode state (`PREDICTION_STATES`) | Tidak ada (tidak dikirim) | *Tidak ada* | — (hanya filter `?state=` ke `/api/suburbs/autocomplete`) | — (read-only `dim_suburb.state_code` saat autocomplete) | `/prediction` (Tab `Property price` & hasil estimasi) | Mengubah state akan mereset `suburb` dan `postcode` menjadi `""` (`PropertyDetailsForm.tsx:78-84`) | TERKONFIRMASI | `PropertyDetailsForm.tsx:73-86`, `types.ts:15-24` |
| Suburb | Text + Autocomplete | Tidak | Bebas; fetch `/api/suburbs/autocomplete?q=...&limit=8` dengan debounce `250ms` | `q` max 100 char, `limit` 1..20 (`market-explorer.ts:270-291`) | Query `q`, `state`, `limit` | `GET /api/suburbs/autocomplete` (hanya untuk saran) | Dibaca dari `dim_suburb` | `/prediction` (Tab `Property price` & `PropertyPriceResult`) | Memilih saran otomatis mengisi `state` dan `postcode` (`PropertyDetailsForm.tsx:104-113`) | TERKONFIRMASI | `SuburbAutocompleteField.tsx:64-117`, `PropertyDetailsForm.tsx:88-115` |
| Postcode | Text + Autocomplete Lokal | Tidak | **Disabled** jika `form.suburb` kosong; saran difilter dari `knownSuburbs` yang sudah di-load (`PropertyDetailsForm.tsx:35-48, 134-156`) | Tidak ada | *Tidak ada* | — | — | `/prediction` | Hanya dipakai di UI form & hasil lokal | TERKONFIRMASI | `PropertyDetailsForm.tsx:35-48, 127-196` |
| Property type (subtype) | Radio Chip (`House`, `Apartment`, `Townhouse`, `Unit`, `Villa`, `Land`, `Rural`, `Other`) | Ya (default `"House"` / `"Unit"` ikut toggle navbar) | Pilihan tetap `PREDICTION_PROPERTY_TYPES` | Tidak ada | *Tidak ada* | — | — | `/prediction` (`PropertyPriceResult`) | Mengubah multiplier estimasi lokal di `predictionCalculators.ts` | TERKONFIRMASI | `PropertyDetailsForm.tsx:206-237`, `types.ts:26-35` |
| Bedrooms | Number Stepper (`0..8`) | Ya (default `0`) | Clamp `0..8` (`Math.max(0, ...)` / `Math.min(8, ...)`) | Tidak ada | *Tidak ada* | — | — | `/prediction` (`PropertyPriceResult`) | Mengubah kalkulasi estimasi harga lokal | TERKONFIRMASI | `PropertyDetailsForm.tsx:241-267`, `types.ts:69` |
| Bathrooms | Number Stepper (`0..6`) | Ya (default `0`) | Clamp `0..6` | Tidak ada | *Tidak ada* | — | — | `/prediction` (`PropertyPriceResult`) | Mengubah kalkulasi estimasi harga lokal | TERKONFIRMASI | `PropertyDetailsForm.tsx:271-297`, `types.ts:70` |
| Land size (m²) | Number (`<input type="number">`) | Tidak | `min={0}` | Tidak ada | *Tidak ada* | — | — | `/prediction` (`PropertyPriceResult`) | Mengubah kalkulasi estimasi harga lokal jika diisi | TERKONFIRMASI | `PropertyDetailsForm.tsx:302-329` |

---

## 3. Tab Price Forecast (`ForecastScopeForm.tsx`)

| Field | Tipe | Wajib? | Validasi frontend | Validasi backend | Nama di payload | Endpoint API | Tabel.kolom database | Muncul/dipakai di halaman mana | Efek samping | Status | Bukti |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Forecast state | Segmented / Button (`ACT`..`WA` \| `""`) | Tidak | Pilihan 8 kode state | Tidak ada | *Tidak ada* | — | — | `/prediction` (Tab `Price forecast`) | Mereset `suburb` saat diganti (`ForecastScopeForm.tsx:62-68`) | TERKONFIRMASI | `ForecastScopeForm.tsx:58-70` |
| Suburb | Text + Autocomplete | Tidak | Sama seperti `SuburbAutocompleteField` (helper: *"Leave empty to forecast the whole state"*) | `autocompleteQuerySchema` hanya untuk daftar saran | Query `q`, `state`, `limit` | `GET /api/suburbs/autocomplete` | Dibaca dari `dim_suburb` | `/prediction` (`PriceForecastResult`) | Mengisi `state` otomatis saat saran dipilih | TERKONFIRMASI | `ForecastScopeForm.tsx:72-90` |
| Property type | Select (`House`..`Other`) | Ya (default `"House"`) | Pilihan tetap `PREDICTION_PROPERTY_TYPES` | Tidak ada | *Tidak ada* | — | — | `/prediction` (`PriceForecastResult`) | Mengubah proyeksi kurva lokal | TERKONFIRMASI | `ForecastScopeForm.tsx:92-127` |
| Forecast horizon | Range Slider (`1..5` tahun) | Ya (default `3`) | `min={1}`, `max={5}`, `step={1}` | Tidak ada | *Tidak ada* | — | — | `/prediction` (`ForecastLineChart` & tabel proyeksi) | Mengubah jumlah tahun proyeksi lokal | TERKONFIRMASI | `ForecastScopeForm.tsx:130-185`, `types.ts:78` |
