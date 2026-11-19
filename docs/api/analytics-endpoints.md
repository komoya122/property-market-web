# Analytics Engine API Endpoints Documentation (Task BE 04)

This document details the REST API endpoints that serve the **Leaderboard**, **Quick-Inspect Drawer**, and **Autocomplete Search** interfaces in `property-market-web`.

---

## 1. Suburb Leaderboard Endpoint

Retrieves a sorted leaderboard list of suburbs based on median price, YoY % change, sales volume, gross yield, or SEIFA decile.

- **URL**: `/api/suburbs/leaderboard`
- **Method**: `GET`
- **Cache-Control**: `public, s-maxage=60, stale-while-revalidate=300`

### Query Parameters:
| Parameter | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `state` | string | `all` | Australian state/territory code (e.g., `NSW`, `VIC`, `QLD`, `WA`, `SA`, `TAS`, `ACT`, `NT`). |
| `property_type`| string | `houses` | Property type: `houses` or `units`. |
| `sort_by` | string | `median_price`| Sort metric: `median_price`, `yoy_change`, `sales_volume`, `seifa_decile`, `gross_yield`. |
| `sort_order` | string | `desc` | Sort direction: `desc` (highest first) or `asc` (lowest first). |
| `page` | integer | `1` | Page number (starting from 1). |
| `limit` | integer | `50` | Number of rows per page (maximum 100). |

### Example Request:
```http
GET /api/suburbs/leaderboard?state=NSW&property_type=houses&sort_by=median_price&limit=20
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

## 2. Suburb Quick-Inspect Endpoint

Retrieves an integrated profile for a single suburb, covering transaction metrics, ABS demographic census, SEIFA index scores, nearby ACARA schools, and crime context.

- **URL**: `/api/suburbs/:code/quick-inspect`
- **Method**: `GET`
- **Cache-Control**: `public, s-maxage=120, stale-while-revalidate=600`

### Path Parameters:
- `:code` *(required)*: 5-digit ABS ASGS 2021 code (`sal_code_2021`), e.g., `13156`.

### Query Parameters:
- `property_type` *(optional)*: `houses` or `units` (defaults to `houses`).
- `year` *(optional)*: Specific transaction year (e.g., `2026`).

### Missing Data Handling (AC-4):
If a suburb has data status `'not_published'`, financial metrics are returned as `null` without causing runtime errors.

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
    "disclaimer": "Transaction data: State Valuer-General & ABS 2021. This data serves as a market indicator and does not constitute an official property valuation (non-statutory valuation). The figures in this prototype are synthetic sample data."
  }
}
```

---

## 3. Autocomplete Search Endpoint

High-performance instant search (latency < 100ms) by suburb name, postcode, or SAL code.

- **URL**: `/api/suburbs/autocomplete`
- **Method**: `GET`
- **Header**: `Server-Timing: search;dur=...`

### Query Parameters:
| Parameter | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `q` | string | `""` | Search query term (e.g., `Parra`, `Richmond`, `2150`). |
| `limit` | integer | `10` | Maximum number of results returned (maximum 20). |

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
