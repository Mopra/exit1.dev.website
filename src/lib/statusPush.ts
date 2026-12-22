/**
 * Rules for the runners' authenticated push to /api/status-refresh. Pure: the
 * route does the expiring.
 */

import { createHash, timingSafeEqual } from "node:crypto";

export const SLUG_RE = /^[a-z0-9.-]{1,200}$/;
export const MAX_CHANGES = 50;

export type PushAuth = "ok" | "denied" | "not_configured";

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Compares digests, so neither the length nor the content of the secret shows in the timing. */
export function checkPushAuth(authorization: string, secret: string | undefined): PushAuth {
  // A pasted secret often brings a newline along.
  const expected = secret?.trim();
  if (!expected) return "not_configured";
  return timingSafeEqual(digest(authorization.trim()), digest(`Bearer ${expected}`)) ? "ok" : "denied";
}

export type RefreshPlan = { slugs: string[]; hub: boolean; ignored: number };

/**
 * What one push asks for, or null when the body is not a push. The sender
 * retries until it gets a 2xx, so one bad slug is skipped and counted: refusing
 * the batch would hold the valid changes in it back forever.
 */
export function planRefresh(body: unknown): RefreshPlan | null {
  const changes = (body as { changes?: unknown } | null)?.changes;
  if (!Array.isArray(changes) || changes.length === 0 || changes.length > MAX_CHANGES) return null;
  const slugs = new Set<string>();
  let hub = false;
  let ignored = 0;
  for (const change of changes as ({ slug?: unknown; hub?: unknown } | null)[]) {
    const slug = change?.slug;
    if (typeof slug !== "string" || !SLUG_RE.test(slug)) {
      ignored++;
      continue;
    }
    slugs.add(slug);
    if (change?.hub === true) hub = true;
  }
  return slugs.size > 0 ? { slugs: [...slugs], hub, ignored } : null;
}
