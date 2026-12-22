import { z } from "zod";

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
    DATABASE_URL: z.string().min(1).optional(),
    DATABASE_MIGRATOR_URL: z.string().min(1).optional(),
    MODEL_API_URL: z.string().url().default("http://localhost:8000"),
    MODEL_API_INTERNAL_KEY: z.string().min(1).optional(),
    MODEL_API_TIMEOUT_MS: z.coerce.number().int().positive().default(5000),
    AUTH_SECRET: z.string().min(16).optional(),
  })
  .superRefine((val, ctx) => {
    const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";
    if (val.NODE_ENV === "production" && !isBuildPhase && !val.AUTH_SECRET) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["AUTH_SECRET"],
        message: "AUTH_SECRET (min 16 characters) is required in production.",
      });
    }
  });

export const env = envSchema.parse(process.env);
