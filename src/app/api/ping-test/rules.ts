// Pure rules for the ping test. No network.
import { isIP } from "net";

/** What the visitor typed: a name, an IPv4 or IPv6 address, with or without scheme, path and port. */
export function parsePingTarget(raw: string): { host: string; port?: number } | undefined {
  let text = raw.trim().toLowerCase().replace(/^[a-z][a-z0-9+.-]*:\/\//, "").split(/[/?#]/)[0];
  text = text.slice(text.lastIndexOf("@") + 1);

  // A bare IPv6 address is full of colons, none of which starts a port.
  if (isIP(text) === 6) return { host: text };

  const match = /^\[([^\]]+)\](?::(\d+))?$/.exec(text) ?? /^([^:]+)(?::(\d*))?$/.exec(text);
  if (!match) return undefined;
  const host = match[1];
  if (text.startsWith("[") && isIP(host) !== 6) return undefined;
  const port = match[2] ? Number(match[2]) : undefined;
  return port !== undefined && port >= 1 && port <= 65535 ? { host, port } : { host };
}

/**
 * A refused connection is an answer: something at that address sent a reply
 * saying the port is closed. Only silence counts as lost.
 */
export function isRefused(errorCode: string | undefined): boolean {
  return errorCode === "ECONNREFUSED";
}

/** Our own server has no route to the address, so the result says nothing about the host. */
export function isNoRouteFromHere(errorCode: string | undefined): boolean {
  return errorCode === "ENETUNREACH" || errorCode === "EADDRNOTAVAIL" || errorCode === "EAFNOSUPPORT";
}

export interface PingStats {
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

const round = (n: number) => Math.round(n * 100) / 100;

/** times: one entry per ping sent, null for a ping that got no answer. */
export function computeStats(times: (number | null)[]): PingStats {
  const answered = times.filter((t): t is number => t !== null);
  const sent = times.length;
  const received = answered.length;
  const lost = sent - received;
  const avg = received > 0 ? answered.reduce((a, b) => a + b, 0) / received : 0;
  const variance = received > 1 ? answered.reduce((sum, t) => sum + (t - avg) ** 2, 0) / received : 0;
  // Average difference between one answered ping and the next.
  let jitter = 0;
  for (let i = 1; i < received; i++) jitter += Math.abs(answered[i] - answered[i - 1]);
  if (received > 1) jitter /= received - 1;

  return {
    sent,
    received,
    lost,
    lossPercent: sent > 0 ? Math.round((lost / sent) * 100) : 100,
    minMs: received > 0 ? round(Math.min(...answered)) : 0,
    avgMs: round(avg),
    maxMs: received > 0 ? round(Math.max(...answered)) : 0,
    jitterMs: round(jitter),
    stdDevMs: round(Math.sqrt(variance)),
  };
}

export function gradePing(avgMs: number, lossPercent: number, jitterMs: number): string {
  if (lossPercent === 100) return "F";
  let score = 100;
  // Latency penalty
  if (avgMs <= 30) score -= 0;
  else if (avgMs <= 60) score -= 5;
  else if (avgMs <= 100) score -= 15;
  else if (avgMs <= 200) score -= 30;
  else if (avgMs <= 500) score -= 50;
  else score -= 70;
  // Penalty for pings without an answer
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
