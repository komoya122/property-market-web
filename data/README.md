# 🏡 Aussie Property — Standardized Clean Datasets (`data/`)

Repositori data ini berisi **dataset bersih (*cleaned, machine-readable, normalized*)** yang siap digunakan langsung untuk pemodelan prediktif nilai properti, analisis pasar (*market intelligence*), pipeline database, dan visualisasi dashboard (Choropleth Map level Suburb Australia).

Semua file mentah multi-gigabyte (seperti paket raw GCP per state, dump SDMX 140MB, dan file multi-sheet Excel yang belum diparsing) telah disortir dan disaring, menyisakan file data terstandarisasi CSV dan ESRI Shapefile resmi.

---

## 📌 Ringkasan Skema Geografis & Primary Key

- **Standar Wilayah:** *Suburbs and Localities* (SAL) di bawah **ASGS Edition 3 (2021)** dari Australian Bureau of Statistics (ABS).
- **Relational Join Key (Primary Key):** `sal_code` (kode numerik 5 digit resmi ABS tanpa prefix `SAL`, contoh: `10001`, `20003`, `31977`).
- **Alternatif Key:** `SAL_CODE_2021` (kode berawalan `SAL`, contoh: `SAL10001`) atau gabungan `sal_name_2021` + `state_name_2021`.

---

## 📂 Struktur & Katalog Folder Terorganisir

```text
data/
├── abs/
│   ├── master/
│   │   └── master_abs_sal_features.csv            # Gold Dataset: 11,591 suburb lengkap (SEIFA + Sensus + Luas)
│   ├── census_2021/
│   │   ├── census_2021_g02_sal_national.csv       # G02 Medians: Usia, Pendapatan, KPR, Sewa, Ukuran RT
│   │   ├── census_2021_g36_sal_national.csv       # G36 Dwelling Structure (Tipe fisik hunian)
│   │   ├── census_2021_g37_sal_national.csv       # G37 Tenure Type (Status KPR, sewa, lunas)
│   │   ├── census_2021_g36_g37_housing_tenure_sal.csv # Fitur persentase: % Detached, % Apt, % KPR, % Sewa
│   │   └── Metadata/                              # Template deskriptor sel G02, G36, G37
│   ├── seifa_2021/
│   │   ├── seifa_2021_sal_indexes.csv             # 14,495 suburb: Skor & desil IRSD, IRSAD, IER, IEO
│   │   ├── seifa_2021_sal_excluded_table6.csv     # 890 suburb populasi kecil / tidak memenuhi ambang
│   │   └── Suburbs_and_Localities_Indexes_SEIFA_2021_Table_1.csv # Ekspor raw Table 1
│   ├── geospatial/
│   │   ├── SAL.csv                                # Master 15,353 suburb boundaries & luasan (sqkm)
│   │   └── SAL_2021_AUST_GDA2020_SHP/             # Polygon ESRI Shapefile resmi untuk peta interaktif
│   └── migration/
│       ├── migration_340101_national_arrivals_clean.csv # Arus kedatangan permanen & jangka panjang
│       ├── migration_3401013_net_migration_by_state.csv # Net Overseas Migration (NOM) per state
│       └── migration_3401015_arrivals_by_visa_all_states.csv # Kedatangan berdasarkan kategori visa
├── sales/
│   └── combined_sales_output.csv                  # 83,704 transaksi tervalidasi (Microburbs)
├── schools/
│   ├── School_Location_2025.csv                   # 11,039 lokasi sekolah nasional (lat/long)
│   ├── School_Profile_2025.csv                    # 9,755 profil sekolah & skor ICSEA
│   ├── acara_schools_national.csv                 # Master gabungan lokasi + profil sekolah
│   ├── suburb_school_icsea_summary.csv            # Rata-rata skor sekolah per suburb (4,805 suburb)
│   └── summaries/                                 # Ringkasan tier & visualisasi data ICSEA
├── rba/
│   ├── macro_interest_rates_monthly.csv           # Time-series suku bunga kas RBA & kredit perbankan
│   ├── rates_annual_trend_bar_chart_data.csv      # Agregasi tren tahunan
│   └── rates_latest_24m_bar_chart_data.csv        # Tren 24 bulan terakhir
├── crime/
│   ├── crime_australia_normalized.csv             # Data normalisasi nasional (1,37 juta baris)
│   ├── crime_suburb_financial_year_summary.csv    # Agregasi kejahatan per suburb per tahun anggaran
│   ├── australia_crime_executive_summary.csv      # Ringkasan eksekutif kriminalitas
│   └── by_state/                                  # Data normalisasi per yurisdiksi (NSW, VIC, QLD, dll.)
└── Documentation/
    ├── Obsidian_Guides/                           # Kamus data, panduan variabel, URS & PRD
    └── PDF_Explanations/                          # Dokumen arsitektur & laporan stakeholder resmi
```

---

## 💡 Quick Start: Cara Muat Data di Python (Pandas)

```python
import pandas as pd

# 1. Muat Gold Master Dataset (11,591 suburb dengan metrik lengkap)
df_master = pd.read_csv("data/abs/master/master_abs_sal_features.csv")
print(f"Master Shape: {df_master.shape}")

# 2. Muat Transaksi Penjualan Properti
df_sales = pd.read_csv("data/sales/combined_sales_output.csv")

# 3. Muat Data Sekolah per Suburb
df_schools = pd.read_csv("data/schools/suburb_school_icsea_summary.csv")

# 4. Muat Agregasi Kriminalitas per Suburb
df_crime = pd.read_csv("data/crime/crime_suburb_financial_year_summary.csv")

# 5. Gabungkan Transaksi dengan Karakteristik Suburb (Join Key: sal_code)
# df_sales_enriched = df_sales.merge(df_master, on="sal_code", how="left")
```
