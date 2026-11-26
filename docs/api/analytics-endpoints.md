# Analytics Engine API Endpoints Documentation (BE 04 & BE 05)

This document details the REST API endpoints that power the **Market Explorer** (`Leaderboard`, `State Summaries + RBA Macro`, `Quick-Inspect Drawer`, `Autocomplete Search`, and `Available Years`) in `property-market-web`.

---

## Global Validation & Rate Limiting

All `/api/suburbs/*` endpoints apply:
1. **Zod Parameter Validation (`src/lib/validators/market-explorer.ts`)**: Invalid query or path parameters return `400 Bad Request`:
   ```json
   {
     "error": "Invalid request parameters.",
     "details": [
       { "field": "year", "message": "year must be between 2021 and 2026." }
     ]
   }
   ```
2. **Sliding-Window Rate Limiting (`src/lib/rate-limit.ts`)**: Default quota is **120 requests / 60 seconds** per client IP (`x-forwarded-for` / `x-real-ip`).
   - All responses include: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset`.
   - Exceeding the quota returns `429 Too Many Requests` with a `Retry-After` header.

---

## 1. Suburb Leaderboard Endpoint

Retrieves a sorted and quality-filtered leaderboard list of suburbs based on median price, YoY % change, sales volume, gross yield, SEIFA decile, or composite feasibility score.

- **URL**: `/api/suburbs/leaderboard`
- **Method**: `GET`
- **Cache-Control**: `public, s-maxage=60, stale-while-revalidate=300`

### Query Parameters:
| Parameter | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `state` | string | `all` | Australian state/territory code (`NSW`, `VIC`, `QLD`, `WA`, `SA`, `TAS`, `ACT`, `NT`) or `all` / `All Australia`. |
| `property_type` | string | `houses` | Property type: `houses` or `units`. |
| `year` | integer | latest | Transaction year (`2021`–`2026`). |
| `sort_by` | string | `median_price` | Sort metric: `median_price`, `yoy_change`, `sales_volume`, `seifa_decile`, `gross_yield`, or `composite_score`. |
| `sort_order` | string | `desc` | Sort direction: `desc` or `asc`. |
| `page` | integer | `1` | Page number ($\ge 1$). |
| `limit` | integer | `50` | Number of rows per page ($1$–`10000`, supporting full-map choropleth hydration). |
| `q` / `suburb` | string | — | Search filter by suburb name, postcode, or 5-digit `sal_code_2021`. |
| `suburbs` | string | — | Comma-separated list of suburb names or SAL codes (up to 50). |
| `max_price` | number | — | Maximum median price filter (`<= 50` interpreted as millions AUD, e.g. `3.5` = `$3,500,000`; `> 50` as AUD). |
| `min_seifa` | integer | — | Minimum SEIFA IRSAD decile (`1`–`10`). |
| `observed_only` | boolean | `false` | When `true` or `1`, returns only suburbs with `data_status = 'published'`. |
| `min_inputs` | integer | `0` | Minimum count of available core inputs (`0`–`5`). |

### Example Request:
```http
GET /api/suburbs/leaderboard?state=NSW&property_type=houses&sort_by=composite_score&observed_only=true&limit=20
```

### Example Response:
```json
{
  "data": [
    {
      "rank": 1,
      "salCode2021": "13156",
      "suburb": "Parramatta",
      "state": "NSW",
      "postcode": "2150",
      "propertyType": "Houses",
      "medianPrice": 1185000,
      "medianRent": 750,
      "grossYield": 3.45,
      "yoyChange": 5.4,
      "salesVolume": 642,
      "seifaDecile": 8,
      "compositeScore": 84.5,
      "dataStatus": "published",
      "dataQuality": {
        "level": "complete",
        "label": "Lengkap",
        "availableInputs": 5,
        "totalInputs": 5
      },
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

## 2. State Market Summaries & RBA Macro Endpoint

Retrieves aggregated market summaries across all 8 Australian states and territories—including composite ranking, coverage quality, top featured suburb, and the latest RBA macro cash rate & mortgage lending rates (`fact_macro_cash_rate`).

- **URL**: `/api/suburbs/states`
- **Method**: `GET`
- **Cache-Control**: `public, s-maxage=120, stale-while-revalidate=600`

### Query Parameters:
| Parameter | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `property_type` | string | `houses` | Property type: `houses` or `units`. |
| `year` | integer | latest | Transaction year (`2021`–`2026`). |

### Example Request:
```http
GET /api/suburbs/states?property_type=houses&year=2026
```

### Example Response:
```json
{
  "data": [
    {
      "code": "NSW",
      "name": "New South Wales",
      "rank": 1,
      "compositeScore": 82.4,
      "medianPrice": 1185000,
      "yoyChange": 5.4,
      "irsadDecile": 8,
      "suburbCount": 2100,
      "totalSuburbs": 2400,
      "notPublishedCount": 300,
      "dataQuality": "complete",
      "featuredSuburb": {
        "salCode2021": "13156",
        "suburb": "Parramatta",
        "medianPrice": 1185000,
        "yoyChange": 5.4,
        "seifaDecile": 8,
        "rank": 1
      }
    }
  ],
  "macro": {
    "yearMonth": "2026-10",
    "cashRateTarget": 4.1,
    "mortgageOwnerVariableNew": 6.22,
    "mortgageOwnerFixedNew": 5.8,
    "mortgageInvestorVariableNew": 6.48,
    "bankLendingSpread": 2.12
  },
  "meta": {
    "propertyType": "houses",
    "year": 2026
  }
}
```

---

## 3. Suburb Quick-Inspect Endpoint

Retrieves an integrated profile for a single suburb, covering transaction metrics, ABS demographic census, SEIFA index scores, nearby ACARA schools (`nearestEliteSchool`), normalized crime context (`ratePer1kPop` and `ratePer100kPop`), and `dataQuality`.

- **URL**: `/api/suburbs/:code/quick-inspect`
- **Method**: `GET`
- **Cache-Control**: `public, s-maxage=120, stale-while-revalidate=600`

### Path Parameters:
- `:code` *(required)*: 5-digit ABS ASGS 2021 code (`sal_code_2021`), e.g., `13156`. Non-5-digit values return `400 Bad Request`.

### Query Parameters:
- `property_type` *(optional)*: `houses` or `units` (defaults to `houses`).
- `year` *(optional)*: Specific transaction year (`2021`–`2026`).

### Missing Data Handling (AC-4):
If a suburb has data status `'not_published'`, financial metrics are returned as `null` and `dataQuality.level` is marked `'limited'` (`'Terbatas'`) without synthetic imputation or runtime errors.

### Example Response:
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
      "secondaryMedianPrice": 620000,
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
      "nearestEliteSchool": "Parramatta High School",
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
      "ratePer100kPop": 1470,
      "policeAgency": "NSW Police",
      "offenceGroup": "Theft and Property"
    },
    "dataQuality": {
      "level": "complete",
      "label": "Lengkap",
      "availableInputs": 5,
      "totalInputs": 5
    },
    "disclaimer": "Transaction data: State Valuer-General & ABS 2021. This data serves as a market indicator and does not constitute an official property valuation (non-statutory valuation). The figures in this prototype are synthetic sample data."
  }
}
```

---

## 4. Autocomplete Search Endpoint

High-performance instant search (latency < 100ms) by suburb name, postcode, or SAL code, ranked by exact/prefix relevance.

- **URL**: `/api/suburbs/autocomplete`
- **Method**: `GET`
- **Header**: `Server-Timing: search;dur=...`

### Query Parameters:
| Parameter | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `q` | string | `""` | Search query term (e.g., `Parra`, `Richmond`, `2150`). Max 100 chars. |
| `state` | string | `all` | Optional state code filter (`NSW`–`NT` or `all`). |
| `limit` | integer | `10` | Maximum number of results returned (`1`–`20`). |

### Example Request:
```http
GET /api/suburbs/autocomplete?q=Rich&limit=5
```

### Example Response:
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

---

## 5. Available Years & Health Endpoints

- **`GET /api/suburbs/years`**: Returns `{ "data": [2026, 2025, 2024, 2023, 2022, 2021] }` (queried dynamically from `fact_property_sales` within `2021`–`2026`, with static fallback on DB failure).
- **`GET /api/health`**: Returns `{ "status": "ok" }`.
