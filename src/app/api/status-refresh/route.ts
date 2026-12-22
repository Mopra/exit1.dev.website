import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { API_BASE, getPublicMonitor, statusTag } from "@/lib/publicMonitors";
import { rateLimit } from "@/lib/rateLimit";
import { canRender } from "@/lib/statusBackendCheck";
import { checkPushAuth, planRefresh, SLUG_RE } from "@/lib/statusPush";

// Called by the check runners the moment a public monitor changes state, so
// /status/<slug> does not say "up" into an outage. Two forms:
//
// 1. Authenticated: "Authorization: Bearer <STATUS_REFRESH_SECRET>" and
//    {"changes":[{"slug","hub"}]}, up to 50, retried until a 2xx. The sender is
//    trusted, so the pages are always expired, whatever they showed. The one
//    read is to see that the backend can render the replacements.
// 2. The older form, {"slug"} without a header. Remove it when no runner sends
//    it any more.

export async function POST(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  return authorization === null ? refreshUnauthenticated(request) : refreshAuthenticated(request, authorization);
}

async function refreshAuthenticated(request: NextRequest, authorization: string) {
  const auth = checkPushAuth(authorization, process.env.STATUS_REFRESH_SECRET);
  if (auth === "not_configured") {
    return NextResponse.json({ ok: false, error: "not_configured" }, { status: 503 });
  }
  if (auth === "denied") {
    // Only wrong secrets are counted, so a wide outage never throttles the runners.
    return (
      rateLimit(request, "status-refresh-denied", { limit: 30 }) ??
      NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 })
    );
  }

  const plan = planRefresh(await request.json().catch(() => null));
  if (!plan) {
    return NextResponse.json({ ok: false, error: "invalid_body" }, { status: 400 });
  }

  if (!(await canRender(API_BASE, plan.slugs[0], plan.hub))) {
    return NextResponse.json({ ok: false, error: "backend_unavailable" }, { status: 503, headers: { "Retry-After": "10" } });
  }

  // The tag sits on the monitor's own fetch, so it expires that data, the
  // status page and its outage pages, and nothing else.
  for (const slug of plan.slugs) revalidateTag(statusTag(slug), { expire: 0 });
  // By path: a tag on the shared list fetch would expire every slug page and
  // the sitemap with it.
  if (plan.hub) revalidatePath("/status");

  return NextResponse.json({ ok: true, refreshed: plan.slugs.length, hub: plan.hub, ignored: plan.ignored });
}

// No secret: this form re-reads the live status itself and only re-renders when
// it differs from what the page cached, so a stranger calling it can't force
// more re-renders than a real transition would. Each call does cost one
// uncached read on the backend, so it is rate limited per IP. The only real
// caller is the backend on two VPS addresses, with no retry on 429, and a wide
// outage can flip hundreds of public monitors inside a minute. So the limit is
// 600 a minute: above anything the backend sends for the ~600 public monitors,
// still a bound on a stranger's loop.
async function refreshUnauthenticated(request: NextRequest) {
  const limited = rateLimit(request, "status-refresh", { limit: 600 });
  if (limited) return limited;

  let slug: unknown;
  try {
    slug = (await request.json())?.slug;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_body" }, { status: 400 });
  }
  if (typeof slug !== "string" || !SLUG_RE.test(slug)) {
    return NextResponse.json({ ok: false, error: "invalid_slug" }, { status: 400 });
  }

  const [cached, live] = await Promise.all([
    getPublicMonitor(slug),
    fetch(`${API_BASE}/v1/public/monitor?slug=${encodeURIComponent(slug)}&fresh=${Date.now()}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? (res.json() as Promise<{ monitor?: { status?: string } }>) : null))
      .catch(() => null),
  ]);

  const liveStatus = live?.monitor?.status;
  if (!cached || !liveStatus) {
    return NextResponse.json({ ok: false, error: "not_found" }, { status: 404 });
  }
  if (cached.status === liveStatus) {
    return NextResponse.json({ ok: true, refreshed: false });
  }

  revalidateTag(statusTag(slug), { expire: 0 });
  revalidatePath(`/status/${slug}`);
  return NextResponse.json({ ok: true, refreshed: true, status: liveStatus });
}
