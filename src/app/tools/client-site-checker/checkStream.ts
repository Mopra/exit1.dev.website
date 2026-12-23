import type { SiteResult } from "@/lib/clientSites/verdict";

// The two calls the tool makes to our own server.

export interface FoundSites {
  page: string;
  own: string;
  sites: string[];
  otherPages: string[];
}

const OFFLINE = "We could not reach our server. Please try again.";

async function post(path: string, body: object, signal: AbortSignal): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal });
  } catch (err) {
    if (signal.aborted) throw err;
    throw new Error(OFFLINE);
  }
  if (!res.ok) {
    const answer = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(answer?.error ?? OFFLINE);
  }
  return res;
}

export async function findSites(url: string, signal: AbortSignal): Promise<FoundSites> {
  const res = await post("/api/client-sites/links", { url }, signal);
  return (await res.json()) as FoundSites;
}

/** Check the sites and hand over each result as it arrives. */
export async function checkSites(
  sites: string[],
  signal: AbortSignal,
  on: { start: (hosts: string[]) => void; result: (result: SiteResult) => void },
): Promise<void> {
  const res = await post("/api/client-sites/check", { sites }, signal);
  if (!res.body) throw new Error(OFFLINE);

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let rest = "";
  let finished = false;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    const lines = (rest + value).split("\n");
    rest = lines.pop() ?? "";
    for (const line of lines) {
      if (!line) continue;
      const message = JSON.parse(line) as { type: "start"; hosts: string[] } | { type: "site"; result: SiteResult } | { type: "done" };
      if (message.type === "start") on.start(message.hosts);
      else if (message.type === "site") on.result(message.result);
      else finished = true;
    }
  }
  if (!finished) throw new Error("The check stopped before the end. The sites above are done, the rest are not.");
}
