import { NextResponse } from "next/server";

/**
 * Sliding-window in-memory rate limiter for public analytics endpoints
 * and internal model-api calls.
 */
export interface RateLimitOptions {
  limit?: number;
  windowMs?: number;
}

export interface RateLimitCheck {
  allowed: boolean;
  remaining: number;
  limit: number;
  resetAt: number;
}

interface RateLimitBucket {
  timestamps: number[];
  resetAt: number;
}

const DEFAULT_LIMIT = 120;
const DEFAULT_WINDOW_MS = 60_000;
const MAX_TRACKED_CLIENTS = 10_000;

const rateLimitStore = new Map<string, RateLimitBucket>();

function pruneExpiredBuckets(now: number): void {
  if (rateLimitStore.size < MAX_TRACKED_CLIENTS) return;
  for (const [key, bucket] of rateLimitStore.entries()) {
    if (bucket.resetAt <= now) {
      rateLimitStore.delete(key);
    }
  }
}

export function checkRateLimit(
  identifier: string,
  options?: RateLimitOptions,
): RateLimitCheck {
  const limit = Math.max(1, options?.limit ?? DEFAULT_LIMIT);
  const windowMs = Math.max(1000, options?.windowMs ?? DEFAULT_WINDOW_MS);
  const now = Date.now();
  const windowStart = now - windowMs;

  pruneExpiredBuckets(now);

  const key = identifier.trim() || "anonymous";
  const existing = rateLimitStore.get(key);
  const activeTimestamps = existing
    ? existing.timestamps.filter((ts) => ts > windowStart)
    : [];

  if (activeTimestamps.length >= limit) {
    const oldest = activeTimestamps[0] ?? now;
    const resetAt = oldest + windowMs;
    rateLimitStore.set(key, {
      timestamps: activeTimestamps,
      resetAt,
    });
    return {
      allowed: false,
      remaining: 0,
      limit,
      resetAt,
    };
  }

  activeTimestamps.push(now);
  const oldest = activeTimestamps[0] ?? now;
  const resetAt = oldest + windowMs;
  rateLimitStore.set(key, {
    timestamps: activeTimestamps,
    resetAt,
  });

  return {
    allowed: true,
    remaining: Math.max(0, limit - activeTimestamps.length),
    limit,
    resetAt,
  };
}

export function getClientIdentifier(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "anonymous-local";
}

export function getRateLimitHeaders(
  check: RateLimitCheck,
): Record<string, string> {
  return {
    "X-RateLimit-Limit": String(check.limit),
    "X-RateLimit-Remaining": String(check.remaining),
    "X-RateLimit-Reset": String(Math.ceil(check.resetAt / 1000)),
  };
}

export function enforceKeyRateLimit(
  key: string,
  options?: RateLimitOptions,
): { headers: Record<string, string>; blockedResponse: NextResponse | null } {
  const check = checkRateLimit(key, options);
  const headers = getRateLimitHeaders(check);

  if (!check.allowed) {
    return {
      headers,
      blockedResponse: NextResponse.json(
        { error: "Too many requests. Please try again shortly." },
        {
          status: 429,
          headers: {
            ...headers,
            "Retry-After": String(
              Math.max(1, Math.ceil((check.resetAt - Date.now()) / 1000)),
            ),
          },
        },
      ),
    };
  }

  return { headers, blockedResponse: null };
}

export function enforceRateLimit(
  request: Request,
  options?: RateLimitOptions,
): { headers: Record<string, string>; blockedResponse: NextResponse | null } {
  return enforceKeyRateLimit(getClientIdentifier(request), options);
}

export function resetRateLimitStore(): void {
  rateLimitStore.clear();
}
