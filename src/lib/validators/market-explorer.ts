import { z } from "zod";

export const VALID_STATE_CODES = [
  "NSW",
  "VIC",
  "QLD",
  "WA",
  "SA",
  "TAS",
  "ACT",
  "NT",
] as const;

export type ValidStateCode = (typeof VALID_STATE_CODES)[number];

export const VALID_PROPERTY_TYPES = ["houses", "units"] as const;
export type ValidPropertyType = (typeof VALID_PROPERTY_TYPES)[number];

export const VALID_SORT_FIELDS = [
  "median_price",
  "yoy_change",
  "sales_volume",
  "seifa_decile",
  "gross_yield",
  "composite_score",
] as const;
export type ValidSortField = (typeof VALID_SORT_FIELDS)[number];

export const VALID_SORT_ORDERS = ["asc", "desc"] as const;
export type ValidSortOrder = (typeof VALID_SORT_ORDERS)[number];

export const MIN_SUPPORTED_YEAR = 2021;
export const MAX_SUPPORTED_YEAR = 2026;
export const MAX_LEADERBOARD_LIMIT = 10_000;

function emptyToUndefined(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  return trimmed.length === 0 ? undefined : trimmed;
}

const optionalStateSchema = z.preprocess(
  (value) => {
    const cleaned = emptyToUndefined(value);
    if (cleaned === undefined) return undefined;
    if (typeof cleaned !== "string") return cleaned;
    const upper = cleaned.toUpperCase();
    if (upper === "ALL" || upper === "ALL AUSTRALIA") return undefined;
    return upper;
  },
  z
    .enum(VALID_STATE_CODES, {
      errorMap: () => ({
        message: `State must be 'all' or one of: ${VALID_STATE_CODES.join(", ")}.`,
      }),
    })
    .optional(),
);

const optionalPropertyTypeSchema = z.preprocess(
  (value) => {
    const cleaned = emptyToUndefined(value);
    if (cleaned === undefined) return "houses";
    return typeof cleaned === "string" ? cleaned.toLowerCase() : cleaned;
  },
  z.enum(VALID_PROPERTY_TYPES, {
    errorMap: () => ({
      message: "property_type must be 'houses' or 'units'.",
    }),
  }),
);

function parseStrictInt(value: unknown): unknown {
  const cleaned = emptyToUndefined(value);
  if (cleaned === undefined) return undefined;
  if (typeof cleaned === "number") return cleaned;
  if (typeof cleaned === "string" && /^-?\d+$/.test(cleaned)) {
    return Number(cleaned);
  }
  return Number.NaN;
}

function parseStrictNumber(value: unknown): unknown {
  const cleaned = emptyToUndefined(value);
  if (cleaned === undefined) return undefined;
  if (typeof cleaned === "number") return cleaned;
  if (typeof cleaned === "string" && /^-?\d+(\.\d+)?$/.test(cleaned)) {
    return Number(cleaned);
  }
  return Number.NaN;
}

const optionalYearSchema = z.preprocess(
  parseStrictInt,
  z
    .number({ invalid_type_error: "year must be an integer." })
    .int("year must be an integer.")
    .min(MIN_SUPPORTED_YEAR, `year must be between ${MIN_SUPPORTED_YEAR} and ${MAX_SUPPORTED_YEAR}.`)
    .max(MAX_SUPPORTED_YEAR, `year must be between ${MIN_SUPPORTED_YEAR} and ${MAX_SUPPORTED_YEAR}.`)
    .optional(),
);

const optionalBooleanFlagSchema = z.preprocess(
  (value) => {
    const cleaned = emptyToUndefined(value);
    if (cleaned === undefined) return undefined;
    if (typeof cleaned === "boolean") return cleaned;
    if (typeof cleaned === "string") {
      const lower = cleaned.toLowerCase();
      if (lower === "true" || lower === "1") return true;
      if (lower === "false" || lower === "0") return false;
    }
    return value;
  },
  z
    .boolean({
      invalid_type_error: "Boolean flag must be 'true', 'false', '1', or '0'.",
    })
    .optional(),
);

const optionalSearchTermSchema = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .max(100, "Search query must be at most 100 characters.")
    .optional(),
);

const optionalSuburbsListSchema = z.preprocess(
  (value) => {
    if (Array.isArray(value)) {
      const items = value
        .flatMap((v) => String(v).split(","))
        .map((v) => v.trim())
        .filter((v) => v.length > 0);
      return items.length > 0 ? items : undefined;
    }
    const cleaned = emptyToUndefined(value);
    if (cleaned === undefined) return undefined;
    if (typeof cleaned !== "string") return value;
    const items = cleaned
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
    return items.length > 0 ? items : undefined;
  },
  z
    .array(z.string().max(100, "Each suburb filter must be at most 100 characters."))
    .max(50, "At most 50 suburbs may be filtered at once.")
    .optional(),
);

export const leaderboardQuerySchema = z
  .object({
    state: optionalStateSchema,
    property_type: optionalPropertyTypeSchema,
    year: optionalYearSchema,
    sort_by: z.preprocess(
      (value) => {
        const cleaned = emptyToUndefined(value);
        if (cleaned === undefined) return "median_price";
        return typeof cleaned === "string" ? cleaned.toLowerCase() : cleaned;
      },
      z.enum(VALID_SORT_FIELDS, {
        errorMap: () => ({
          message: `sort_by must be one of: ${VALID_SORT_FIELDS.join(", ")}.`,
        }),
      }),
    ),
    sort_order: z.preprocess(
      (value) => {
        const cleaned = emptyToUndefined(value);
        if (cleaned === undefined) return "desc";
        return typeof cleaned === "string" ? cleaned.toLowerCase() : cleaned;
      },
      z.enum(VALID_SORT_ORDERS, {
        errorMap: () => ({
          message: "sort_order must be 'asc' or 'desc'.",
        }),
      }),
    ),
    page: z.preprocess(
      (value) => {
        const parsed = parseStrictInt(value);
        return parsed === undefined ? 1 : parsed;
      },
      z
        .number({ invalid_type_error: "page must be a positive integer." })
        .int("page must be a positive integer.")
        .min(1, "page must be at least 1."),
    ),
    limit: z.preprocess(
      (value) => {
        const parsed = parseStrictInt(value);
        return parsed === undefined ? 50 : parsed;
      },
      z
        .number({ invalid_type_error: "limit must be an integer." })
        .int("limit must be an integer.")
        .min(1, "limit must be at least 1.")
        .max(MAX_LEADERBOARD_LIMIT, `limit must not exceed ${MAX_LEADERBOARD_LIMIT}.`),
    ),
    q: optionalSearchTermSchema,
    suburb: optionalSearchTermSchema,
    suburbs: optionalSuburbsListSchema,
    max_price: z.preprocess(
      parseStrictNumber,
      z
        .number({ invalid_type_error: "max_price must be a positive number." })
        .positive("max_price must be greater than 0.")
        .max(100_000_000, "max_price is out of supported range.")
        .optional()
        .transform((val) => {
          if (val === undefined) return undefined;
          // Values <= 50 follow the UI slider scale in millions AUD (e.g., 5.0 -> 5,000,000)
          return val <= 50 ? Math.round(val * 1_000_000) : Math.round(val);
        }),
    ),
    min_seifa: z.preprocess(
      parseStrictInt,
      z
        .number({ invalid_type_error: "min_seifa must be an integer between 1 and 10." })
        .int("min_seifa must be an integer between 1 and 10.")
        .min(1, "min_seifa must be between 1 and 10.")
        .max(10, "min_seifa must be between 1 and 10.")
        .optional(),
    ),
    observed_only: optionalBooleanFlagSchema,
    min_inputs: z.preprocess(
      parseStrictInt,
      z
        .number({ invalid_type_error: "min_inputs must be an integer between 0 and 5." })
        .int("min_inputs must be an integer between 0 and 5.")
        .min(0, "min_inputs must be between 0 and 5.")
        .max(5, "min_inputs must be between 0 and 5.")
        .optional(),
    ),
  })
  .transform((parsed) => ({
    state: parsed.state,
    propertyType: parsed.property_type,
    year: parsed.year,
    sortBy: parsed.sort_by,
    sortOrder: parsed.sort_order,
    page: parsed.page,
    limit: parsed.limit,
    query: parsed.q ?? parsed.suburb,
    suburbs: parsed.suburbs,
    maxMedianPrice: parsed.max_price,
    minSeifaDecile: parsed.min_seifa,
    observedOnly: parsed.observed_only,
    minInputs: parsed.min_inputs,
  }));

export const salCodeParamSchema = z
  .string()
  .trim()
  .regex(/^\d{5}$/, "Suburb code (sal_code_2021) must be a 5-digit numeric code.");

export const quickInspectQuerySchema = z
  .object({
    property_type: optionalPropertyTypeSchema,
    year: optionalYearSchema,
  })
  .transform((parsed) => ({
    propertyType: parsed.property_type,
    year: parsed.year,
  }));

export const autocompleteQuerySchema = z
  .object({
    q: z.preprocess(
      (value) => (typeof value === "string" ? value.trim() : ""),
      z.string().max(100, "Search query must be at most 100 characters."),
    ),
    state: optionalStateSchema,
    limit: z.preprocess(
      (value) => {
        const parsed = parseStrictInt(value);
        return parsed === undefined ? 10 : parsed;
      },
      z
        .number({ invalid_type_error: "limit must be an integer." })
        .int("limit must be an integer.")
        .min(1, "limit must be between 1 and 20.")
        .max(20, "limit must be between 1 and 20."),
    ),
  })
  .transform((parsed) => ({
    query: parsed.q,
    state: parsed.state,
    limit: parsed.limit,
  }));

export const statesMarketQuerySchema = z
  .object({
    property_type: optionalPropertyTypeSchema,
    year: optionalYearSchema,
  })
  .transform((parsed) => ({
    propertyType: parsed.property_type,
    year: parsed.year,
  }));

export function searchParamsToObject(
  searchParams: URLSearchParams,
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of searchParams.entries()) {
    result[key] = value;
  }
  return result;
}

export function formatZodValidationError(error: z.ZodError) {
  return {
    error: "Invalid request parameters.",
    details: error.issues.map((issue) => ({
      field: issue.path.join(".") || "parameter",
      message: issue.message,
    })),
  };
}
