# Data Ingestion, Harmonization & Invariant Population Filter Pipeline [BE 02]

Dokumentasi arsitektur dan funnelling pipeline data ingestion untuk **Property Market App (Milestone 1)**. Pipeline ini bertanggung jawab membaca raw dataset resmi (ABS Census, SEIFA, Property Sales, ACARA Schools, State Crime, dan RBA Macro Cash Rates), menerapkan *Invariant Population Filter*, mengharmonisasikan join key geospasial 5-digit SAL (`sal_code_2021`), serta memuatnya ke PostgreSQL via Drizzle ORM secara idempoten.

---

## 1. Funnel Filter Suburb: Dari 15.340 Menjadi 10.381 Core Residential Suburbs

Dataset master geospasial ABS SAL 2021 mendefinisikan seluruh localities di Australia, termasuk kawasan non-hunian (taman nasional, cagar alam, bandara, kawasan industri, danau/perairan pedalaman). Agar analisis pasar properti, yield investasi, dan indeks komposit sosio-ekonomi tidak bias, pipeline menerapkan **Invariant Population Filter** sebagai fondasi kebenaran (*single source of truth*).

```mermaid
flowchart TD
    A["Raw ABS Suburbs (15.340 Total SAL)"] --> B["Master Featurized Localities (11.591 SAL)"]
    B --> C{"Invariant Population Filter<br/>1. Usual_Resident_Pop >= 50<br/>2. Median_tot_hhd_inc_weekly > 0<br/>3. Median_mortgage_repay_monthly > 0<br/>4. Median_rent_weekly > 0"}
    C -- "Lolos Filter" --> D["dim_suburb: Tepat 10.381 Core Residential Suburbs"]
    C -- "Gagal Filter" --> E["Dieliminasi (Non-hunian / Zero Market Liquidity)"]
    D --> F["Harmonisasi 5-Digit numeric sal_code_2021 Join Key"]
    F --> G["Tabel Fakta Relasional (1:1 & 1:N)"]
```

### Kriteria Invariant Filter:
1. **`Usual_Resident_Pop >= 50`**: Mengeliminasi kawasan tak berpenghuni atau populasi temporer (misal pos mercusuar, tambang terpencil, pulau tidak berpenghuni).
2. **`Median_tot_hhd_inc_weekly > 0`**: Memastikan adanya sirkulasi ekonomi rumah tangga riil.
3. **`Median_mortgage_repay_monthly > 0`**: Memastikan adanya transaksi dan pembiayaan pasar perumahan aktif.
4. **`Median_rent_weekly > 0`**: Memastikan adanya aktivitas pasar sewa/tenancy.

Hasil eksekusi: **Tepat 10.381 core residential suburbs**.

---

## 2. Dataset yang Diharmonisasikan

| No | Dataset Sumber | Lokasi File | Target Tabel Database | Hubungan Relasional |
|----|----------------|-------------|-----------------------|---------------------|
| 1 | **ABS Census 2021 Demographics** | `data/abs/master/master_abs_sal_features.csv` | `fact_census_demographics` | 1:1 ke `dim_suburb.sal_code_2021` |
| 2 | **ABS SEIFA 2021 Indexes** | `data/abs/master/master_abs_sal_features.csv` | `fact_seifa_indexes` | 1:1 ke `dim_suburb.sal_code_2021` |
| 3 | **Property Sales & Rental Transactions** | `data/sales/combined_sales_output.csv` | `fact_property_sales` | 1:N ke `dim_suburb.sal_code_2021` |
| 4 | **ACARA School Profiles & ICSEA** | `data/schools/acara_schools_national.csv` | `fact_schools_acara` | N:1 ke `dim_suburb.sal_code_2021` |
| 5 | **State Police Crime Statistics** | `data/crime/crime_suburb_financial_year_summary.csv` | `fact_crime_stats` | N:1 ke `dim_suburb.sal_code_2021` |
| 6 | **RBA Macro Interest Rates** | `data/rba/macro_interest_rates_monthly.csv` | `fact_macro_cash_rate` | Tabel Time-Series Makro Global |

---

## 3. Penanganan Missing Data ('not_published' Policy) - AC-3

Sesuai spesifikasi arsitektur dan **Acceptance Criteria 3**:
- Jika sebuah core suburb dalam `dim_suburb` (10.381 entitas) **tidak memiliki catatan transaksi penjualan** pada dataset transaksi pasar, pipeline **dilarang melakukan interpolasi sintetis** (synthetic fabrication/imputation).
- Sebaliknya, sistem secara otomatis menerbitkan entitas dengan status `data_status = 'not_published'`.
- Kolom metrik finansial (`median_price`, `gross_yield`, `median_rent`, `sales_volume`) dibiarkan `NULL`.
- Sumber data ditandai sebagai `ABS_CORE_UNPUBLISHED`.

---

## 4. Cara Menjalankan Pipeline & Pengujian

### Menjalankan Ingestion Data:
```bash
pnpm db:ingest
# atau
node --experimental-strip-types scripts/ingest-pipeline.ts
```

### Menjalankan Unit Tests QC & Integrasi:
```bash
pnpm test
# atau
./node_modules/.bin/vitest run tests/unit/ingestion-pipeline.test.ts
```

Pipeline mengeksekusi operasi `TRUNCATE CASCADE` di awal sehingga dijamin bersifat **idempoten** dan aman dijalankan berulang kali tanpa risiko duplikasi atau race condition.

