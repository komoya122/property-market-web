import { env } from "@/lib/env";

/**
 * Klien internal menuju FastAPI `model-api` (jaringan privat).
 * Jangan pernah membocorkan URL internal atau token ke browser.
 */
export async function fetchFromModelApi(
  path: string,
  init?: RequestInit,
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    env.MODEL_API_TIMEOUT_MS,
  );

  try {
    const headers = new Headers(init?.headers);
    if (env.MODEL_API_INTERNAL_KEY) {
      headers.set("X-Internal-Key", env.MODEL_API_INTERNAL_KEY);
    }

    return await fetch(`${env.MODEL_API_URL}${path}`, {
      ...init,
      headers,
      signal: controller.signal,
      cache: "no-store",
    });
  } finally {
    clearTimeout(timeout);
  }
}
