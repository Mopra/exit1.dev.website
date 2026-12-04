import { NextResponse } from "next/server";
import { rateLimitKeyForIp } from "./rateLimitKey";

/**
 * Per-IP rate limit for the public API routes.
 *
 * Counters live in this instance's memory. Vercel reuses instances between
 * requests, so this stops a simple loop, but a burst spread over many
 * instances gets (limit x instances). The hard ceiling belongs in a Vercel
 * Firewall rate-limit rule on /api/*; this is the in-code floor under it.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 20000;

/**
 * The visitor's IP. On Vercel both headers are set by the platform, which
 * overwrites any X-Forwarded-For the client sent, so they cannot be forged
 * (https://vercel.com/docs/headers/request-headers#x-forwarded-for).
 */
export function clientIp(request: Request): string {
  const real = request.headers.get("x-real-ip")?.trim();
  if (real) return real;
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "unknown";
}

function prune(now: number): void {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
  // Still full of live buckets: drop the oldest entries.
  if (buckets.size > MAX_BUCKETS) {
    let excess = buckets.size - MAX_BUCKETS;
    for (const key of buckets.keys()) {
      if (excess-- <= 0) break;
      buckets.delete(key);
    }
  }
}

export interface RateLimitOptions {
  /** Requests allowed per window. */
  limit: number;
  windowMs?: number;
}

/** True when this key may proceed. Pure counter, exported for tests. */
export function takeToken(key: string, { limit, windowMs = 60_000 }: RateLimitOptions, now = Date.now()): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  if (buckets.size >= MAX_BUCKETS) prune(now);
  let bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(key, bucket);
  }
  bucket.count++;
  return {
    allowed: bucket.count <= limit,
    retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
  };
}

export function resetRateLimitsForTests(): void {
  buckets.clear();
}

/**
 * A 429 response when this IP is over the limit for this route, else null.
 * Use at the top of a handler: `const limited = rateLimit(request, "ping-test", { limit: 10 }); if (limited) return limited;`
 */
export function rateLimit(request: Request, route: string, options: RateLimitOptions): NextResponse | null {
  const { allowed, retryAfterSeconds } = takeToken(`${route}:${rateLimitKeyForIp(clientIp(request))}`, options);
  if (allowed) return null;
  return NextResponse.json(
    { error: "Too many requests. Please wait a moment and try again." },
    { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } },
  );
}
