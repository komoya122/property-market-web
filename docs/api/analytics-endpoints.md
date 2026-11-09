# Dokumentasi API Endpoints — Analytics Engine (Task BE 04)

Dokumentasi ini mencakup rincian REST API endpoints untuk melayani antarmuka **Leaderboard**, **Quick-Inspect Drawer**, dan **Pencarian Autocomplete** pada aplikasi `property-market-web`.

---

## 1. Endpoint Leaderboard Suburb

Mengambil daftar peringkat suburb terurut berdasarkan metrik harga median, pertumbuhan YoY %, volume penjualan, atau desil SEIFA.

- **URL**: `/api/suburbs/leaderboard`
- **Metode**: `GET`
- **Cache-Control**: `public, s-maxage=60, stale-while-revalidate=300`

### Parameter Query:
| Parameter | Tipe | Default | Keterangan |
| :--- | :--- | :--- | :--- |
| `state` | string | `all` | Kode negara bagian Australia (contoh: `NSW`, `VIC`, `QLD`, `WA`, `SA`, `TAS`, `ACT`, `NT`). |
| `property_type`| string | `houses` | Tipe properti: `houses` atau `units`. |
| `sort_by` | string | `median_price`| Metrik pengurutan: `median_price`, `yoy_change`, `sales_volume`, `seifa_decile`, `gross_yield`. |
| `sort_order` | string | `desc` | Arah pengurutan: `desc` (tertinggi) atau `asc` (terendah). |
| `page` | integer | `1` | Nomor halaman (mulai dari 1). |
| `limit` | integer | `50` | Jumlah baris per halaman (maksimal 100). |

### Contoh Permintaan:
```http
GET /api/suburbs/leaderboard?state=NSW&property_type=houses&sort_by=median_price&limit=20
```

### Contoh Respons:
```json
{
  "data": [
    {
      "rank": 1,
      "salCode2021": "13156",
      "suburb": "Parramatta",
      "state": "NSW",
      "propertyType": "Houses",
      "medianPrice": 1185000,
      "medianRent": 750,
      "grossYield": 3.45,
      "yoyChange": 5.4,
      "salesVolume": 642,
      "seifaDecile": 8,
      "dataStatus": "published",
      "colorHex": "#FDBA74",
      "coordinates": {
        "lat": -33.815,
        "lon": 151.0011
      }
    }
  ],
  "pagination": {
    "currentPage": 1,
    "limit": 20,
    "totalItems": 1207,
    "totalPages": 61,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

---

## 2. Endpoint Quick-Inspect Suburb

Mengambil profil terpadu untuk satu suburb mencakup profil transaksi, sensus demografi ABS, skor SEIFA, sekolah sekitar ACARA, dan konteks kriminalitas.

- **URL**: `/api/suburbs/:code/quick-inspect`
- **Metode**: `GET`
- **Cache-Control**: `public, s-maxage=120, stale-while-revalidate=600`

### Parameter Path:
- `:code` *(wajib)*: Kode 5-digit ABS ASGS 2021 (`sal_code_2021`), misalnya `13156`.

### Penanganan Missing Data (AC-4):
Jika suburb berstatus `'not_published'`, nilai metrik finansial dikembalikan sebagai `null` secara konsisten tanpa menimbulkan *null reference error*.

### Contoh Respons:
```json
{
  "data": {
    "identity": {
      "salCode2021": "13156",
      "suburbName": "Parramatta",
      "stateCode": "NSW",
      "stateName": "New South Wales",
      "postcode": "2150",
      "areaSqkm": 5.3,
      "coordinates": {
        "lat": -33.815,
        "lon": 151.0011
      },
      "boundingBox": "150.98,-33.83,151.02,-33.81"
    },
    "marketProfile": {
      "propertyType": "Houses",
      "medianPrice": 1185000,
      "medianRent": 750,
      "grossYield": 3.45,
      "salesVolume": 642,
      "priceChange12mPct": 5.4,
      "vacancyRate": 1.3,
      "dataSource": "NSW_PSI",
      "dataStatus": "published"
    },
    "seifa": {
      "irsadScore": 1024,
      "irsadDecile": 8,
      "irsdScore": 995,
      "irsdDecile": 7,
      "ierScore": 1012,
      "ierDecile": 7,
      "ieoScore": 1045,
      "ieoDecile": 8
    },
    "demographics": {
      "usualResidentPop": 28540,
      "medianAge": 32,
      "medianTotHhdIncWeekly": 1980,
      "medianMortgageRepayMonthly": 2350,
      "medianRentWeekly": 550,
      "avgHouseholdSize": 2.4,
      "composition": {
        "pctSeparateHouse": 12.5,
        "pctTownhouse": 15.2,
        "pctApartment": 71.8
      },
      "tenure": {
        "pctOwnedOutright": 18.5,
        "pctMortgaged": 28.1,
        "pctRented": 51.4
      }
    },
    "schools": {
      "totalSchools": 4,
      "averageIcseaScore": 1085,
      "items": [
        {
          "schoolId": "SCH-13156-01",
          "schoolName": "Parramatta High School",
          "schoolSector": "Government",
          "schoolType": "Secondary",
          "icseaScore": 1085,
          "totalEnrolments": 940
        }
      ]
    },
    "crime": {
      "financialYear": "2025-26",
      "incidentCount": 420,
      "ratePer1kPop": 14.7,
      "policeAgency": "NSW Police",
      "offenceGroup": "Theft and Property"
    },
    "disclaimer": "Informasi analitik pasar properti ini disajikan untuk tujuan riset umum dan tidak dapat dianggap sebagai rekomendasi finansial, hukum, atau investasi properti individual."
  }
}
```

---

## 3. Endpoint Autocomplete Search

Pencarian instan berkinerja tinggi (*latensi < 100ms*) berdasarkan nama suburb, kode pos (*postcode*), atau kode SAL.

- **URL**: `/api/suburbs/autocomplete`
- **Metode**: `GET`
- **Header**: `Server-Timing: search;dur=...`

### Parameter Query:
| Parameter | Tipe | Default | Keterangan |
| :--- | :--- | :--- | :--- |
| `q` | string | `""` | Kata kunci pencarian (misal: `Parra`, `Richmond`, `2150`). |
| `limit` | integer | `10` | Batas maksimum hasil (maksimal 20). |

### Contoh Permintaan:
```http
GET /api/suburbs/autocomplete?q=Rich&limit=5
```

### Contoh Respons:
```json
{
  "data": [
    {
      "salCode2021": "13364",
      "suburbName": "Richmond",
      "stateCode": "NSW",
      "stateName": "New South Wales",
      "postcode": "2753",
      "centroidLat": -33.598,
      "centroidLon": 150.758
    },
    {
      "salCode2021": "22195",
      "suburbName": "Richmond",
      "stateCode": "VIC",
      "stateName": "Victoria",
      "postcode": "3121",
      "centroidLat": -37.823,
      "centroidLon": 144.998
    }
  ],
  "meta": {
    "query": "Rich",
    "count": 2,
    "durationMs": 4
  }
}
```

