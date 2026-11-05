import {
  bigint,
  decimal,
  integer,
  pgSchema,
  pgTable,
  text,
  varchar,
} from "drizzle-orm/pg-core";

/**
 * -----------------------------------------------------------------------------
 * 1. Schema Aplikasi (app)
 * Digunakan untuk manajemen pengguna, preferensi, dan watchlist aplikasi web.
 * -----------------------------------------------------------------------------
 */
export const appSchema = pgSchema("app");

/**
 * -----------------------------------------------------------------------------
 * 2. Dimensi & Data Spasial (public)
 * -----------------------------------------------------------------------------
 */
export const dimSuburb = pgTable("dim_suburb", {
  salCode2021: varchar("sal_code_2021", { length: 5 }).primaryKey(),
  suburbName: varchar("suburb_name", { length: 100 }).notNull(),
  stateCode: varchar("state_code", { length: 3 }).notNull(),
  stateName: varchar("state_name", { length: 50 }).notNull(),
  postcode: varchar("postcode", { length: 4 }),
  areaSqkm: decimal("area_sqkm", { precision: 10, scale: 2 }),
  centroidLat: decimal("centroid_lat", { precision: 9, scale: 6 }),
  centroidLon: decimal("centroid_lon", { precision: 9, scale: 6 }),
});

export const geoSuburbPolygon = pgTable("geo_suburb_polygon", {
  salCode2021: varchar("sal_code_2021", { length: 5 })
    .primaryKey()
    .references(() => dimSuburb.salCode2021),
  geojsonGeometry: text("geojson_geometry"),
  boundingBox: varchar("bounding_box", { length: 100 }),
});

/**
 * -----------------------------------------------------------------------------
 * 3. Tabel Fakta (Fact Tables)
 * -----------------------------------------------------------------------------
 */
export const factPropertySales = pgTable("fact_property_sales", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  salCode2021: varchar("sal_code_2021", { length: 5 })
    .notNull()
    .references(() => dimSuburb.salCode2021),
  propertyType: varchar("property_type", { length: 10 }).notNull(),
  periodYear: integer("period_year").notNull(),
  grossYield: decimal("gross_yield", { precision: 5, scale: 2 }),
  medianPrice: decimal("median_price", { precision: 12, scale: 2 }),
  medianRent: decimal("median_rent", { precision: 12, scale: 2 }),
  salesVolume: integer("sales_volume"),
  priceChange12mPct: decimal("price_change_12m_pct", { precision: 5, scale: 2 }),
  vacancyRate: decimal("vacancy_rate", { precision: 5, scale: 2 }),
  dataSource: varchar("data_source", { length: 50 }),
  dataStatus: varchar("data_status", { length: 20 }).notNull(),
});

export const factCensusDemographics = pgTable("fact_census_demographics", {
  salCode2021: varchar("sal_code_2021", { length: 5 })
    .primaryKey()
    .references(() => dimSuburb.salCode2021),
  usualResidentPop: integer("usual_resident_pop"),
  medianAge: integer("median_age"),
  medianTotHhdIncWeekly: decimal("median_tot_hhd_inc_weekly", { precision: 10, scale: 2 }),
  medianMortgageRepayMonthly: decimal("median_mortgage_repay_monthly", { precision: 10, scale: 2 }),
  medianRentWeekly: decimal("median_rent_weekly", { precision: 10, scale: 2 }),
  avgHouseholdSize: decimal("avg_household_size", { precision: 3, scale: 1 }),
  pctSeparateHouse: decimal("pct_separate_house", { precision: 5, scale: 2 }),
  pctTownhouse: decimal("pct_townhouse", { precision: 5, scale: 2 }),
  pctApartment: decimal("pct_apartment", { precision: 5, scale: 2 }),
  pctOwnedOutright: decimal("pct_owned_outright", { precision: 5, scale: 2 }),
  pctMortgaged: decimal("pct_mortgaged", { precision: 5, scale: 2 }),
  pctRented: decimal("pct_rented", { precision: 5, scale: 2 }),
  pctFamiliesWithChildren: decimal("pct_families_with_children", { precision: 5, scale: 2 }),
});

export const factSeifaIndexes = pgTable("fact_seifa_indexes", {
  salCode2021: varchar("sal_code_2021", { length: 5 })
    .primaryKey()
    .references(() => dimSuburb.salCode2021),
  irsadScore: integer("irsad_score"),
  irsadDecile: integer("irsad_decile"),
  irsdScore: integer("irsd_score"),
  irsdDecile: integer("irsd_decile"),
  ierScore: integer("ier_score"),
  ierDecile: integer("ier_decile"),
  ieoScore: integer("ieo_score"),
  ieoDecile: integer("ieo_decile"),
});

export const factSchoolsAcara = pgTable("fact_schools_acara", {
  schoolId: varchar("school_id", { length: 20 }).primaryKey(),
  salCode2021: varchar("sal_code_2021", { length: 5 })
    .notNull()
    .references(() => dimSuburb.salCode2021),
  schoolName: varchar("school_name", { length: 150 }).notNull(),
  schoolSector: varchar("school_sector", { length: 30 }),
  schoolType: varchar("school_type", { length: 30 }),
  icseaScore: integer("icsea_score"),
  icseaPercentile: integer("icsea_percentile"),
  totalEnrolments: integer("total_enrolments"),
  latitude: decimal("latitude", { precision: 9, scale: 6 }),
  longitude: decimal("longitude", { precision: 9, scale: 6 }),
});

export const factCrimeStats = pgTable("fact_crime_stats", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  salCode2021: varchar("sal_code_2021", { length: 5 })
    .notNull()
    .references(() => dimSuburb.salCode2021),
  financialYear: varchar("financial_year", { length: 10 }),
  offenceGroup: varchar("offence_group", { length: 100 }),
  incidentCount: integer("incident_count"),
  ratePer1kPop: decimal("rate_per_1k_pop", { precision: 6, scale: 2 }),
  policeAgency: varchar("police_agency", { length: 20 }),
});

export const factMacroCashRate = pgTable("fact_macro_cash_rate", {
  yearMonth: varchar("year_month", { length: 7 }).primaryKey(),
  cashRateTarget: decimal("cash_rate_target", { precision: 5, scale: 2 }),
  mortgageOwnerVariableNew: decimal("mortgage_owner_variable_new", { precision: 5, scale: 2 }),
  mortgageOwnerFixedNew: decimal("mortgage_owner_fixed_new", { precision: 5, scale: 2 }),
  mortgageInvestorVariableNew: decimal("mortgage_investor_variable_new", { precision: 5, scale: 2 }),
  bankLendingSpread: decimal("bank_lending_spread", { precision: 5, scale: 2 }),
});
