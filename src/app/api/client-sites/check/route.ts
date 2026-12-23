import { NextRequest, NextResponse } from "next/server";
import { MAX_SITES, parseAddresses } from "@/lib/clientSites/addresses";
import { admit } from "@/lib/clientSites/gate";
import { namesOf } from "@/lib/clientSites/links";
import { observeSite, Run } from "@/lib/clientSites/probe";
import { judge, type Observation } from "@/lib/clientSites/verdict";

export const maxDuration = 90;
// Below maxDuration, so the last answers still get out.
const RUN_BUDGET_MS = 75_000;
const AT_ONCE = 10;
/** Names under one domain in one run, so a list cannot be thirty doors to one server. */
const PER_DOMAIN = 3;

// 500 runs a day is the most this can cost: see the commit that added it.
const LIMITS = { perVisitor: { limit: 6, windowSeconds: 600 }, visitorPerDay: 40, perHour: 120, perDay: 500 };

/** At most MAX_SITES clean hosts, and at most PER_DOMAIN of one domain. */
function hostsFrom(body: unknown): string[] | null {
  const sites = (body as { sites?: unknown } | null)?.sites;
  if (!Array.isArray(sites)) return null;
  const { hosts } = parseAddresses(sites.filter((s) => typeof s === "string").join("\n"));
  const perDomain = new Map<string, number>();
  const allowed = hosts
    .filter((host) => {
      const { group } = namesOf(host);
      const count = (perDomain.get(group) ?? 0) + 1;
      perDomain.set(group, count);
      return count <= PER_DOMAIN;
    })
    .slice(0, MAX_SITES);
  return allowed.length > 0 ? allowed : null;
}

/** Checks a list of sites and sends each result, one JSON line, when it is ready. */
export async function POST(request: NextRequest) {
  const admitted = await admit(request, "client-sites-check", LIMITS, {
    read: hostsFrom,
    unusable: "There is no web address in that list.",
  });
  if (admitted instanceof NextResponse) return admitted;
  const hosts = admitted.input;

  const run = new Run(RUN_BUDGET_MS);
  const encoder = new TextEncoder();
  let gone = false;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (line: object) => {
        if (gone) return;
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(line)}\n`));
        } catch {
          gone = true;
        }
      };
      send({ type: "start", hosts });

      const queue = [...hosts];
      const worker = async () => {
        for (let host = queue.shift(); host && !gone && !request.signal.aborted; host = queue.shift()) {
          const seen = await observeSite(host, run).catch((err): Observation => {
            console.error("client site check failed", err);
            return { host, main: { kind: "fail", reason: "limit", url: `https://${host}/`, certificates: [] } };
          });
          send({ type: "site", result: judge(seen, Date.now()) });
        }
      };
      await Promise.all(Array.from({ length: Math.min(AT_ONCE, hosts.length) }, worker));

      send({ type: "done" });
      if (!gone) controller.close();
    },
    cancel() {
      gone = true;
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store, no-transform" },
  });
}
