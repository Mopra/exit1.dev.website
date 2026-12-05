// First-touch and last-touch source capture.
//
// GA4 loses the real source of many signups (deferred tag load, a hop to
// app.exit1.dev), so we keep our own record in two first-party cookies on
// .exit1.dev. The app reads them at signup and stores them on the user.
//
//   exit1_ft  first touch: written once, never overwritten
//   exit1_lt  last touch: replaced when a later visit arrives from a new
//             external source (a utm tag or an outside referrer)
//
// Value: URI-encoded JSON { s, m, c, r, l, t } = utm_source, utm_medium,
// utm_campaign, referrer host, landing path, timestamp (ms). The channel is
// worked out on read, in the app. Keep the format in sync with
// src/lib/acquisition.ts in the exit1.dev repo, which reads and writes the
// same cookies.

const FIRST = "exit1_ft";
const LAST = "exit1_lt";
const MAX_AGE = 400 * 24 * 60 * 60; // browsers cap cookie lifetime near 400 days

interface Touch {
  s: string;
  m: string;
  c: string;
  r: string;
  l: string;
  t: number;
}

const isOwnHost = (host: string) => host === "exit1.dev" || host.endsWith(".exit1.dev");

function readCookie(name: string): Touch | null {
  const hit = document.cookie.split("; ").find((p) => p.startsWith(`${name}=`));
  if (!hit) return null;
  try {
    return JSON.parse(decodeURIComponent(hit.slice(name.length + 1))) as Touch;
  } catch {
    return null;
  }
}

function writeCookie(name: string, touch: Touch): void {
  const domain = isOwnHost(location.hostname) ? "; domain=.exit1.dev" : "";
  const secure = location.protocol === "https:" ? "; secure" : "";
  document.cookie =
    `${name}=${encodeURIComponent(JSON.stringify(touch))}` +
    `; path=/; max-age=${MAX_AGE}; samesite=lax${domain}${secure}`;
}

function referrerHost(): string {
  try {
    if (!document.referrer) return "";
    const host = new URL(document.referrer).hostname.toLowerCase().replace(/^www\./, "");
    return isOwnHost(host) || host === location.hostname ? "" : host.slice(0, 100);
  } catch {
    return "";
  }
}

/** Record this page load. Safe to call on every load; it only writes when needed. */
export function captureTouch(): void {
  try {
    const q = new URLSearchParams(location.search);
    const get = (k: string) => (q.get(k) || "").trim().toLowerCase().slice(0, 100);
    let s = get("utm_source");
    let m = get("utm_medium");
    // Ad clicks carry a click id even when nobody added utm tags.
    if (!s && (q.has("gclid") || q.has("gbraid") || q.has("wbraid"))) {
      s = "google";
      m = m || "cpc";
    }
    const touch: Touch = {
      s,
      m,
      c: get("utm_campaign"),
      r: referrerHost(),
      l: location.pathname.slice(0, 200),
      t: Date.now(),
    };

    if (!readCookie(FIRST)) writeCookie(FIRST, touch);

    const last = readCookie(LAST);
    const external = Boolean(touch.s || touch.r);
    const changed = !last || last.s !== touch.s || last.m !== touch.m || last.c !== touch.c || last.r !== touch.r;
    if (!last || (external && changed)) writeCookie(LAST, touch);
  } catch {
    // Cookies blocked or a malformed URL: attribution is best effort.
  }
}
