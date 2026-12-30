import { z } from "zod";
import {
  VALID_PROPERTY_TYPES,
  VALID_STATE_CODES,
} from "@/lib/validators/market-explorer";

export const signupSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Username must be at least 3 characters.")
    .max(50, "Username must be at most 50 characters.")
    .regex(
      /^[a-z0-9_.]+$/,
      "Username may only contain lowercase letters, numbers, underscores, and dots.",
    ),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address.")
    .max(255, "Email must be at most 255 characters."),
  name: z
    .string()
    .trim()
    .min(1, "Name is required.")
    .max(100, "Name must be at most 100 characters."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password must be at most 128 characters."),
});

export const loginSchema = z.preprocess(
  (raw) => {
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      const obj = raw as Record<string, unknown>;
      if (obj.identifier === undefined) {
        const fallback = obj.email ?? obj.username;
        if (fallback !== undefined) {
          return { ...obj, identifier: fallback };
        }
      }
    }
    return raw;
  },
  z.object({
    identifier: z
      .string()
      .trim()
      .toLowerCase()
      .transform((val) =>
        val.startsWith("@") && !val.slice(1).includes("@") ? val.slice(1) : val,
      )
      .pipe(
        z
          .string()
          .min(1, "Email or username is required.")
          .max(255, "Identifier must be at most 255 characters."),
      ),
    password: z
      .string()
      .min(1, "Password is required.")
      .max(128, "Password must be at most 128 characters."),
  }),
);

export const watchlistCreateSchema = z.object({
  salCode2021: z
    .string()
    .trim()
    .regex(/^\d{5}$/, "salCode2021 must be a 5-digit numeric code."),
  notes: z
    .string()
    .trim()
    .max(1000, "Notes must be at most 1000 characters.")
    .optional()
    .nullable(),
});

export const watchlistUpdateSchema = z.object({
  notes: z
    .string()
    .trim()
    .max(1000, "Notes must be at most 1000 characters.")
    .nullable(),
});

export const watchlistIdParamSchema = z.coerce
  .number({ error: "Watchlist item ID must be a positive integer." })
  .int("Watchlist item ID must be a positive integer.")
  .positive("Watchlist item ID must be a positive integer.");

export const preferencesUpdateSchema = z.object({
  defaultState: z
    .union([
      z.enum(VALID_STATE_CODES),
      z.literal("").transform(() => null),
      z.null(),
    ])
    .optional(),
  defaultPropertyType: z.enum(VALID_PROPERTY_TYPES).optional(),
  theme: z.enum(["light", "dark"]).optional(),
});

export const adminUsersQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
  role: z.enum(["user", "admin"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

export const adminUserIdParamSchema = z
  .string()
  .trim()
  .uuid("User ID must be a valid UUID.");

export const adminUserPatchSchema = z
  .object({
    role: z.enum(["user", "admin"]).optional(),
    isActive: z.boolean().optional(),
  })
  .refine(
    (data) => data.role !== undefined || data.isActive !== undefined,
    { message: "At least one field (role or isActive) must be provided." },
  );

export async function parseJsonBody(
  request: Request,
): Promise<{ ok: true; data: unknown } | { ok: false }> {
  try {
    const data: unknown = await request.json();
    return { ok: true, data };
  } catch {
    return { ok: false };
  }
}
