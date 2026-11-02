/**
 * Kerangka dasar rate limiter untuk endpoint publik dan pemanggilan model-api.
 */
export interface RateLimitCheck {
  allowed: boolean;
  remaining: number;
}

export function checkRateLimit(_identifier: string): RateLimitCheck {
  return { allowed: true, remaining: 60 };
}
