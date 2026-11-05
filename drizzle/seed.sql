-- =============================================================================
-- Database Seeder: Australian Property Market Analytics
-- Digunakan untuk inisialisasi data pengujian lokal (Docker / Development)
-- =============================================================================

-- 1. Dimensi Suburb (Master Suburb)
INSERT INTO "dim_suburb" (
  "sal_code_2021", "suburb_name", "state_code", "state_name", "postcode", "area_sqkm", "centroid_lat", "centroid_lon"
) VALUES
  ('13156', 'Parramatta', 'NSW', 'New South Wales', '2150', 5.30, -33.815000, 151.001100),
  ('13364', 'Richmond', 'NSW', 'New South Wales', '2753', 12.40, -33.598000, 150.758000),
  ('22195', 'Richmond', 'VIC', 'Victoria', '3121', 3.80, -37.823000, 144.998000),
  ('60542', 'Sandy Bay', 'TAS', 'Tasmania', '7005', 6.20, -42.905000, 147.325000),
  ('51422', 'Subiaco', 'WA', 'Western Australia', '6008', 3.10, -31.947000, 115.825000)
ON CONFLICT ("sal_code_2021") DO NOTHING;

-- 2. Geometri Poligon Suburb
INSERT INTO "geo_suburb_polygon" (
  "sal_code_2021", "geojson_geometry", "bounding_box"
) VALUES
  ('13156', '{"type":"Polygon","coordinates":[[[150.98,-33.81],[151.02,-33.81],[151.02,-33.83],[150.98,-33.83],[150.98,-33.81]]]}', '150.98,-33.83,151.02,-33.81'),
  ('22195', '{"type":"Polygon","coordinates":[[[144.98,-37.81],[145.01,-37.81],[145.01,-37.83],[144.98,-37.83],[144.98,-37.81]]]}', '144.98,-37.83,145.01,-37.81')
ON CONFLICT ("sal_code_2021") DO NOTHING;

-- 3. Suku Bunga Makro RBA
INSERT INTO "fact_macro_cash_rate" (
  "year_month", "cash_rate_target", "mortgage_owner_variable_new", "mortgage_owner_fixed_new", "mortgage_investor_variable_new", "bank_lending_spread"
) VALUES
  ('2026-08', 4.10, 6.24, 5.89, 6.52, 2.14),
  ('2026-09', 4.10, 6.25, 5.85, 6.50, 2.15),
  ('2026-10', 4.10, 6.22, 5.80, 6.48, 2.12)
ON CONFLICT ("year_month") DO NOTHING;

-- 4. Penjualan Properti (Property Sales)
INSERT INTO "fact_property_sales" (
  "sal_code_2021", "property_type", "period_year", "gross_yield", "median_price", "median_rent", "sales_volume", "price_change_12m_pct", "vacancy_rate", "data_source", "data_status"
) VALUES
  ('13156', 'Houses', 2026, 3.45, 1185000.00, 750.00, 642, 5.40, 1.30, 'NSW_PSI', 'published'),
  ('13364', 'Houses', 2026, 3.85, 915000.00, 620.00, 178, 3.80, 1.10, 'NSW_PSI', 'published'),
  ('22195', 'Houses', 2026, 3.10, 1340000.00, 820.00, 489, 2.10, 1.50, 'VIC_VGV', 'published')
ON CONFLICT DO NOTHING;

-- 5. Demografi Sensus ABS
INSERT INTO "fact_census_demographics" (
  "sal_code_2021", "usual_resident_pop", "median_age", "median_tot_hhd_inc_weekly", "median_mortgage_repay_monthly", "median_rent_weekly", "avg_household_size", "pct_separate_house", "pct_townhouse", "pct_apartment", "pct_owned_outright", "pct_mortgaged", "pct_rented", "pct_families_with_children"
) VALUES
  ('13156', 28540, 32, 1980.00, 2350.00, 550.00, 2.4, 12.50, 15.20, 71.80, 18.50, 28.10, 51.40, 42.10),
  ('22195', 29120, 34, 2250.00, 2600.00, 620.00, 2.1, 24.10, 22.50, 52.80, 22.00, 31.20, 45.10, 32.40)
ON CONFLICT ("sal_code_2021") DO NOTHING;

-- 6. Indeks SEIFA ABS
INSERT INTO "fact_seifa_indexes" (
  "sal_code_2021", "irsad_score", "irsad_decile", "irsd_score", "irsd_decile", "ier_score", "ier_decile", "ieo_score", "ieo_decile"
) VALUES
  ('13156', 1045, 7, 1012, 6, 1025, 7, 1060, 8),
  ('22195', 1092, 9, 1070, 9, 1065, 9, 1115, 10)
ON CONFLICT ("sal_code_2021") DO NOTHING;

-- 7. Direktori Sekolah ACARA
INSERT INTO "fact_schools_acara" (
  "school_id", "sal_code_2021", "school_name", "school_sector", "school_type", "icsea_score", "icsea_percentile", "total_enrolments", "latitude", "longitude"
) VALUES
  ('ACARA-41201', '13156', 'Parramatta Public School', 'Government', 'Primary', 1048, 72, 680, -33.818500, 151.002200),
  ('ACARA-50122', '22195', 'Richmond Primary School', 'Government', 'Primary', 1089, 85, 420, -37.821100, 144.996500)
ON CONFLICT ("school_id") DO NOTHING;

-- 8. Statistik Kriminalitas
INSERT INTO "fact_crime_stats" (
  "sal_code_2021", "financial_year", "offence_group", "incident_count", "rate_per_1k_pop", "police_agency"
) VALUES
  ('13156', '2025-26', 'Property and deception offences', 1540, 54.10, 'BOCSAR'),
  ('22195', '2025-26', 'Property and deception offences', 1820, 62.80, 'CSA_VIC')
ON CONFLICT DO NOTHING;

