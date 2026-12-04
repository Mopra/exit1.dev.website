import net from "net";
import dns from "dns";
import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/rateLimit";
import { blockedPeerError, isBlockedAddressError, resolvePublicAddress } from "@/lib/ssrfGuard";

export const maxDuration = 30;
// One budget for the whole run: the port probe plus every ping.
const TOTAL_BUDGET_MS = 20000;

interface PingEntry {
  seq: number;
  timeMs: number | null;
  error?: string;
}

interface PingStats {
  sent: number;
  received: number;
  lost: number;
  lossPercent: number;
  minMs: number;
  avgMs: number;
  maxMs: number;
  jitterMs: number;
  stdDevMs: number;
}

interface PingResult {
  host: string;
  ip: string;
  reverseDns: string | null;
  port: number;
  dnsTimeMs: number;
  pings: PingEntry[];
  stats: PingStats;
  grade: string;
  error?: string;
}

function tcpPing(ip: string, port: number, timeoutMs: number): Promise<PingEntry & { seq: 0 }> {
  return new Promise((resolve) => {
    const start = performance.now();

    // ip is an address resolvePublicAddress already cleared, so no name is
    // resolved here. The peer check is a second look at where it landed.
    const socket = net.createConnection({ host: ip, port, timeout: timeoutMs }, () => {
      if (blockedPeerError(ip, socket.remoteAddress)) {
        socket.destroy();
        resolve({ seq: 0, timeMs: null, error: "Blocked address" });
        return;
      }
      const timeMs = Math.round((performance.now() - start) * 100) / 100;
      socket.destroy();
      resolve({ seq: 0, timeMs });
    });

    socket.on("error", (err) => {
      socket.destroy();
      resolve({ seq: 0, timeMs: null, error: err.message });
    });

    socket.on("timeout", () => {
      socket.destroy();
      resolve({ seq: 0, timeMs: null, error: "Timeout" });
    });
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function computeGrade(avgMs: number, lossPercent: number, jitterMs: number): string {
  if (lossPercent === 100) return "F";
  let score = 100;
  // Latency penalty
  if (avgMs <= 30) score -= 0;
  else if (avgMs <= 60) score -= 5;
  else if (avgMs <= 100) score -= 15;
  else if (avgMs <= 200) score -= 30;
  else if (avgMs <= 500) score -= 50;
  else score -= 70;
  // Packet loss penalty
  score -= lossPercent * 2;
  // Jitter penalty
  if (jitterMs > 30) score -= 20;
  else if (jitterMs > 15) score -= 10;
  else if (jitterMs > 5) score -= 5;

  if (score >= 90) return "A+";
  if (score >= 80) return "A";
  if (score >= 70) return "B";
  if (score >= 60) return "C";
  if (score >= 40) return "D";
  return "F";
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

    // Clean host: strip protocol, path, port, whitespace
    let host = rawHost.trim();
    host = host.replace(/^https?:\/\//, "");
    host = host.split("/")[0];
    host = host.split(":")[0];
    host = host.toLowerCase();

    if (!host || host.length < 1) {
      return NextResponse.json({ error: "Invalid host" }, { status: 400 });
    }

    const count = Math.min(Math.max(parseInt(String(rawCount)) || 4, 1), 10);
    const customPort = rawPort ? Math.min(Math.max(parseInt(String(rawPort)), 1), 65535) : null;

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
        error: `DNS resolution failed: ${err instanceof Error ? err.message : "Unknown host"}`,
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
      if (probe.timeMs === null) {
        const probe80 = await tcpPing(ip, 80, 3000);
        if (probe80.timeMs !== null) {
          port = 80;
        }
        // If both fail, still use 443, the pings will show the failures
      }
    }

    // Run pings sequentially
    const pings: PingEntry[] = [];
    for (let i = 0; i < count; i++) {
      if (i > 0) await sleep(200);
      const left = budgetEnd - Date.now();
      if (left <= 0) {
        pings.push({ seq: i + 1, timeMs: null, error: "Timeout" });
        continue;
      }
      const result = await tcpPing(ip, port, Math.min(5000, left));
      pings.push({ seq: i + 1, timeMs: result.timeMs, error: result.error });
    }

    // Wait for reverse DNS
    const reverseDns = await reverseDnsPromise;

    // Compute statistics
    const successful = pings.filter((p) => p.timeMs !== null);
    const times = successful.map((p) => p.timeMs as number);

    const sent = pings.length;
    const received = successful.length;
    const lost = sent - received;
    const lossPercent = sent > 0 ? Math.round((lost / sent) * 100) : 100;

    const minMs = times.length > 0 ? Math.round(Math.min(...times) * 100) / 100 : 0;
    const maxMs = times.length > 0 ? Math.round(Math.max(...times) * 100) / 100 : 0;
    const avgMs = times.length > 0 ? Math.round((times.reduce((a, b) => a + b, 0) / times.length) * 100) / 100 : 0;

    // Standard deviation
    let stdDevMs = 0;
    if (times.length > 1) {
      const variance = times.reduce((sum, t) => sum + Math.pow(t - avgMs, 2), 0) / times.length;
      stdDevMs = Math.round(Math.sqrt(variance) * 100) / 100;
    }

    // Jitter: average difference between consecutive successful pings
    let jitterMs = 0;
    if (times.length > 1) {
      let totalDiff = 0;
      for (let i = 1; i < times.length; i++) {
        totalDiff += Math.abs(times[i] - times[i - 1]);
      }
      jitterMs = Math.round((totalDiff / (times.length - 1)) * 100) / 100;
    }

    const grade = computeGrade(avgMs, lossPercent, jitterMs);

    const result: PingResult = {
      host,
      ip,
      reverseDns,
      port,
      dnsTimeMs,
      pings,
      stats: { sent, received, lost, lossPercent, minMs, avgMs, maxMs, jitterMs, stdDevMs },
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
