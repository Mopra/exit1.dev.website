import { NextResponse } from "next/server";
import { clientIp, rateLimit, takeToken } from "@/lib/rateLimit";
import { rateLimitKeyForIp } from "@/lib/rateLimitKey";
import { takeFromCaps } from "@/lib/usageCap";

// Client site checker: who may start a run, and how often.

interface Limits {
  perVisitor: { limit: number; windowSeconds: number };
  visitorPerDay: number;
  perHour: number;
  perDay: number;
}

const MAX_BODY = 20_000;

function refuse(error: string, status: number, retryAfterSeconds?: number): NextResponse {
  return NextResponse.json(
    { error },
    { status, headers: retryAfterSeconds ? { "Retry-After": String(retryAfterSeconds) } : undefined },
  );
}

/**
 * Only our own page may call. Without this any website could make its visitors
 * start checks, each from an address of their own.
 */
function isFromOurPage(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (site !== null && site !== "same-origin") return false;
  const origin = request.headers.get("origin");
  if (origin === null) return site === "same-origin";
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

/**
 * Read what the visitor asks for, then count the request. `read` gives null for
 * input that is no use, which costs nobody a turn. A response means: stop here.
 */
export async function admit<T>(
  request: Request,
  route: string,
  limits: Limits,
  { read, unusable }: { read: (body: unknown) => T | null; unusable: string },
): Promise<{ input: T } | NextResponse> {
  if (!isFromOurPage(request)) return refuse("Use the form on https://exit1.dev/tools/client-site-checker.", 403);

  const text = await request.text();
  if (text.length > MAX_BODY) return refuse("That is too much text for one check.", 413);
  let input: T | null = null;
  try {
    input = read(JSON.parse(text));
  } catch {
    // Not JSON: as unusable as an empty form.
  }
  if (input === null) return refuse(unusable, 400);

  const { perVisitor } = limits;
  const limited = rateLimit(request, route, { limit: perVisitor.limit, windowMs: perVisitor.windowSeconds * 1000 });
  if (limited) return limited;

  const busy = "Many people are using this right now. Please try again later.";
  // This copy's share of the total, for when the shared counters cannot be reached.
  if (!takeToken(`${route}:all`, { limit: limits.perHour, windowMs: 3600_000 }).allowed) return refuse(busy, 429, 1800);
  const visitor = rateLimitKeyForIp(clientIp(request));
  const full = await takeFromCaps([
    { name: `${route}:visitor`, limit: perVisitor.limit, windowSeconds: perVisitor.windowSeconds, visitor },
    { name: `${route}:visitor-day`, limit: limits.visitorPerDay, windowSeconds: 86_400, visitor },
    { name: `${route}:hour`, limit: limits.perHour, windowSeconds: 3600 },
    { name: `${route}:day`, limit: limits.perDay, windowSeconds: 86_400 },
  ]);
  if (full?.visitor && full.windowSeconds === 86_400) return refuse("That was many checks for one day. Please come back tomorrow.", 429, 21_600);
  if (full?.visitor) return refuse("That was many checks in a short time. Please wait ten minutes.", 429, perVisitor.windowSeconds);
  if (full) return refuse(busy, 429, full.windowSeconds === 3600 ? 3600 : 21_600);
  return { input };
}
