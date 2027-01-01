import net from "net";
import dns from "dns";
import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/rateLimit";
import { blockedPeerError, isBlockedAddressError, resolvePublicAddress } from "@/lib/ssrfGuard";
import { computeStats, gradePing, isNoRouteFromHere, isRefused, parsePingTarget, type PingStats } from "./rules";
import { connectErrorText } from "../uptime-check/connectError";

export const maxDuration = 30;
// One budget for the whole run: the port probe plus every ping.
const TOTAL_BUDGET_MS = 20000;
// A ping that is not answered within this time counts as lost.
const PING_TIMEOUT_MS = 5000;

interface PingEntry {
  seq: number;
  timeMs: number | null;
  /** The host replied that the port is closed. That is an answer, with a time. */
  refused?: boolean;
  error?: string;
}

interface PingResult {
  host: string;
  ip: string;
  reverseDns: string | null;
  port: number;
  /** The host answers, but nothing listens on this port. */
  portClosed: boolean;
  dnsTimeMs: number;
  pings: PingEntry[];
  stats: PingStats;
  grade: string;
  error?: string;
}

function tcpPing(ip: string, port: number, timeoutMs: number): Promise<Omit<PingEntry, "seq"> & { errorCode?: string }> {
  return new Promise((resolve) => {
    const start = performance.now();

    // ip is an address resolvePublicAddress already cleared, so no name is
    // resolved here. The peer check is a second look at where it landed.
    const socket = net.createConnection({ host: ip, port, timeout: timeoutMs }, () => {
      if (blockedPeerError(ip, socket.remoteAddress)) {
        socket.destroy();
        resolve({ timeMs: null, error: "Blocked address" });
        return;
      }
      const timeMs = Math.round((performance.now() - start) * 100) / 100;
      socket.destroy();
      resolve({ timeMs });
    });

    socket.on("error", (err: NodeJS.ErrnoException) => {
      socket.destroy();
      if (isRefused(err.code)) {
        resolve({ timeMs: Math.round((performance.now() - start) * 100) / 100, refused: true });
        return;
      }
      resolve({ timeMs: null, error: connectErrorText(err), errorCode: err.code });
    });

    socket.on("timeout", () => {
      socket.destroy();
      resolve({ timeMs: null, error: "Timeout" });
    });
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function reverseDnsLookup(ip: string): Promise<string | null> {
  try {
    const hostnames = await dns.promises.reverse(ip);
    return hostnames.length > 0 ? hostnames[0] : null;
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  // Tighter than the other tools: this one takes any TCP port, so the limit
  // is what keeps it from being useful as a port scanner.
  const limited = rateLimit(request, "ping-test", { limit: 6 });
  if (limited) return limited;

  try {
    const body = await request.json();
    const { host: rawHost, count: rawCount, port: rawPort } = body;

    if (!rawHost || typeof rawHost !== "string") {
      return NextResponse.json({ error: "Host is required" }, { status: 400 });
    }

    const target = parsePingTarget(rawHost);
    if (!target) {
      return NextResponse.json({ error: "Invalid host" }, { status: 400 });
    }
    const { host } = target;

    const count = Math.min(Math.max(parseInt(String(rawCount)) || 4, 1), 10);
    // The port field wins over a port typed after the host.
    const typedPort = rawPort ? parseInt(String(rawPort)) : target.port;
    const customPort = typedPort ? Math.min(Math.max(typedPort, 1), 65535) : null;

    // DNS resolution with timing
    let ip: string;
    let dnsTimeMs: number;

    // Resolve once through the SSRF guard and ping that address. Fails closed:
    // a private answer, a failed lookup, and odd IP spellings such as
    // 0177.0.0.1 (judged by what they resolve to) all stop here.
    const dnsStart = performance.now();
    try {
      // IPv4 first, as before; hosts with only AAAA records fall back to IPv6.
      const resolved = await resolvePublicAddress(host, 4).catch((err) => {
        if (isBlockedAddressError(err)) throw err;
        return resolvePublicAddress(host);
      });
      ip = resolved.address;
      dnsTimeMs = net.isIP(host) ? 0 : Math.round((performance.now() - dnsStart) * 100) / 100;
    } catch (err) {
      if (isBlockedAddressError(err)) {
        return NextResponse.json({ error: "Cannot ping private/internal addresses" }, { status: 400 });
      }
      return NextResponse.json({
        error: `DNS resolution failed: ${connectErrorText(err)}`,
      }, { status: 400 });
    }

    const budgetEnd = Date.now() + TOTAL_BUDGET_MS;

    // Reverse DNS lookup (run in parallel with port probing)
    const reverseDnsPromise = reverseDnsLookup(ip);

    // Determine port: custom port, or auto-detect (443 then 80)
    let port: number;
    if (customPort) {
      port = customPort;
    } else {
      port = 443;
      const probe = await tcpPing(ip, 443, 3000);
      if (probe.timeMs === null || probe.refused) {
        const probe80 = await tcpPing(ip, 80, 3000);
        // An open port beats a closed one, and a closed one beats silence. If
        // neither answers, stay on 443: the pings will show it.
        if (probe80.timeMs !== null && (!probe80.refused || probe.timeMs === null)) {
          port = 80;
        }
      }
    }

    // Run pings sequentially
    const pings: PingEntry[] = [];
    for (let i = 0; i < count; i++) {
      if (i > 0) await sleep(200);
      const left = budgetEnd - Date.now();
      // Out of time: report the pings that were sent, not ones that never left.
      if (i > 0 && left < PING_TIMEOUT_MS) break;
      const { errorCode, ...entry } = await tcpPing(ip, port, PING_TIMEOUT_MS);
      if (isNoRouteFromHere(errorCode)) {
        return NextResponse.json({
          error: net.isIPv6(ip)
            ? `Our server has no IPv6 route to ${ip}, so this says nothing about the host. Try its name or IPv4 address instead.`
            : `Our server has no route to ${ip} right now, so this says nothing about the host. Try again in a minute.`,
        }, { status: 502 });
      }
      pings.push({ seq: i + 1, ...entry });
    }

    // Wait for reverse DNS
    const reverseDns = await reverseDnsPromise;

    const stats = computeStats(pings.map((p) => p.timeMs));
    const grade = gradePing(stats.avgMs, stats.lossPercent, stats.jitterMs);

    const result: PingResult = {
      host,
      ip,
      reverseDns,
      port,
      portClosed: pings.some((p) => p.refused) && !pings.some((p) => p.timeMs !== null && !p.refused),
      dnsTimeMs,
      pings,
      stats,
      grade,
    };

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: `Ping failed: ${error instanceof Error ? error.message : "Unknown error"}` },
      { status: 500 }
    );
  }
}
