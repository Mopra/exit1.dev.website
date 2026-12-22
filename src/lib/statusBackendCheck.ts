/**
 * Can the backend render the pages a push is about to expire? Expiring throws
 * the good copy away, so during a backend failure it would trade a slightly old
 * page for an error. The push route asks here first and answers 503 when the
 * answer is no: the runner retries and the old pages stay up.
 */

const TIMEOUT_MS = 5000; // the runner gives up on us after 10 s

/** Takes `fetch` as an argument so the rule can be tested without a network. */
export async function canRender(apiBase: string, slug: string, hub: boolean, get: typeof fetch = fetch): Promise<boolean> {
  const read = (path: string) => get(`${apiBase}${path}`, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });

  async function monitorReadable(): Promise<boolean> {
    const res = await read(`/v1/public/monitor?slug=${encodeURIComponent(slug)}&fresh=${Date.now()}`);
    if (res.status === 404 || res.status === 400) return true; // removed: its page should become a 404
    return res.ok && Boolean(((await res.json()) as { monitor?: unknown } | null)?.monitor);
  }

  async function listReadable(): Promise<boolean> {
    const res = await read("/v1/public/monitors");
    if (!res.ok) return false;
    const monitors = ((await res.json()) as { monitors?: unknown } | null)?.monitors;
    return Array.isArray(monitors) && monitors.length > 0;
  }

  try {
    const answers = await Promise.all([monitorReadable(), hub ? listReadable() : true]);
    return answers.every(Boolean);
  } catch {
    return false;
  }
}
