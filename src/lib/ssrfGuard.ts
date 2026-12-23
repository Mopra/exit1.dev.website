import dns from "dns";
import http from "http";
import https from "https";
import net from "net";
import os from "os";
import tls from "tls";
import zlib from "zlib";

/**
 * SSRF guard for the free tools.
 *
 * Every tool takes a host or URL from an anonymous visitor and connects to it
 * from our server. Without this guard a visitor could aim a tool (or a
 * redirect, or a DNS record they control) at loopback, a private network or
 * the cloud metadata address and read the answer back in the tool result.
 *
 * Ported from the app's functions/src/ssrf-guard.ts. The guard runs on the
 * addresses a DNS lookup returns, inside the lookup function the socket itself
 * uses. The socket connects to exactly what that lookup handed back, with no
 * second resolve, so a DNS rebinding answer cannot swap in a private address
 * after validation. Node skips the lookup for IP-literal hosts, so those are
 * checked up front with assertPublicHost.
 *
 * Rule for new tools: never call fetch, net.connect or tls.connect with a
 * visitor-supplied host. Use guardedFetch, guardedLookup or
 * resolvePublicAddress from this file.
 */

export const BLOCKED_ADDRESS_CODE = "EBLOCKEDADDR";

const IPV4_BLOCKS: ReadonlyArray<readonly [string, number, string]> = [
  ["0.0.0.0", 8, "unspecified"],
  ["10.0.0.0", 8, "private network"],
  ["100.64.0.0", 10, "carrier-grade NAT"],
  ["127.0.0.0", 8, "loopback"],
  ["169.254.0.0", 16, "link-local"],
  ["172.16.0.0", 12, "private network"],
  ["192.0.0.0", 24, "reserved"],
  ["192.0.2.0", 24, "documentation"],
  ["192.168.0.0", 16, "private network"],
  ["198.18.0.0", 15, "benchmarking"],
  ["198.51.100.0", 24, "documentation"],
  ["203.0.113.0", 24, "documentation"],
  ["224.0.0.0", 4, "multicast"],
  ["240.0.0.0", 4, "reserved"],
];

function ipv4ToInt(ip: string): number {
  const p = ip.split(".").map(Number);
  return ((p[0] << 24) | (p[1] << 16) | (p[2] << 8) | p[3]) >>> 0;
}

const IPV4_BLOCK_TABLE = IPV4_BLOCKS.map(([base, bits, label]) => {
  const mask = bits === 0 ? 0 : (0xffffffff << (32 - bits)) >>> 0;
  return { base: (ipv4ToInt(base) & mask) >>> 0, mask, label };
});

function reservedIpv4Reason(ip: string): string | undefined {
  const value = ipv4ToInt(ip);
  return IPV4_BLOCK_TABLE.find((b) => ((value & b.mask) >>> 0) === b.base)?.label;
}

/** Parse a valid IPv6 string (net.isIP === 6, no zone) into 16 bytes. */
function ipv6ToBytes(ip: string): number[] | undefined {
  let text = ip;
  // Dotted IPv4 tail (::ffff:1.2.3.4) becomes two hex groups.
  const lastColon = text.lastIndexOf(":");
  const tail = text.slice(lastColon + 1);
  if (tail.includes(".")) {
    if (net.isIP(tail) !== 4) return undefined;
    const v4 = ipv4ToInt(tail);
    text = `${text.slice(0, lastColon + 1)}${(v4 >>> 16).toString(16)}:${(v4 & 0xffff).toString(16)}`;
  }
  const halves = text.split("::");
  if (halves.length > 2) return undefined;
  const head = halves[0] ? halves[0].split(":") : [];
  const rest = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - head.length - rest.length;
  if (halves.length === 1 ? missing !== 0 : missing < 0) return undefined;
  const groups = [...head, ...Array<string>(halves.length === 2 ? missing : 0).fill("0"), ...rest];
  const bytes: number[] = [];
  for (const group of groups) {
    const n = parseInt(group, 16);
    if (!Number.isFinite(n) || n < 0 || n > 0xffff) return undefined;
    bytes.push(n >> 8, n & 0xff);
  }
  return bytes.length === 16 ? bytes : undefined;
}

function reservedIpv6Reason(ip: string): string | undefined {
  const b = ipv6ToBytes(ip);
  if (!b) return "unrecognised";

  // Only global unicast (2000::/3) is ever a public target. That rules out
  // ::, ::1, IPv4-mapped (::ffff:a.b.c.d), NAT64 (64:ff9b::/96), ULA and
  // link-local in one test. Name the common cases for the error message.
  if ((b[0] & 0xe0) !== 0x20) {
    if (b.every((x) => x === 0)) return "unspecified";
    if (b.slice(0, 15).every((x) => x === 0) && b[15] === 1) return "loopback";
    if (b.slice(0, 10).every((x) => x === 0) && b[10] === 0xff && b[11] === 0xff) return "IPv4-mapped";
    if ((b[0] & 0xfe) === 0xfc) return "unique local";
    if (b[0] === 0xfe && (b[1] & 0xc0) === 0x80) return "link-local";
    if (b[0] === 0xff) return "multicast";
    return "reserved";
  }

  if (b[0] === 0x20 && b[1] === 0x01) {
    if (b[2] === 0x00 && b[3] === 0x00) return "Teredo tunnel";
    if (b[2] === 0x0d && b[3] === 0xb8) return "documentation";
  }
  // 6to4 carries an IPv4 address in bytes 2 to 5. Judge it by that address.
  if (b[0] === 0x20 && b[1] === 0x02) {
    const inner = reservedIpv4Reason(`${b[2]}.${b[3]}.${b[4]}.${b[5]}`);
    if (inner) return `6to4 ${inner}`;
  }
  return undefined;
}

/** Lowercase, and drop URL brackets and any IPv6 zone id. */
export function normalizeIpLiteral(host: string): string {
  let text = host.trim().toLowerCase();
  if (text.startsWith("[") && text.endsWith("]")) text = text.slice(1, -1);
  const zone = text.indexOf("%");
  if (zone !== -1) text = text.slice(0, zone);
  return text;
}

/**
 * Why an address is not a public internet address, or undefined when it is.
 * Pure: looks at the address ranges only. A string that is not an IP at all
 * counts as blocked, since this is only ever asked about resolved addresses.
 */
export function reservedAddressReason(ip: string): string | undefined {
  const text = normalizeIpLiteral(ip);
  const family = net.isIP(text);
  if (family === 4) return reservedIpv4Reason(text);
  if (family === 6) return reservedIpv6Reason(text);
  return "unrecognised";
}

// The machine's own interface addresses: a request aimed at them reaches the
// same local services as 127.0.0.1 would.
const OWN_ADDRESS_TTL_MS = 5 * 60 * 1000;
let ownAddresses: Set<string> | undefined;
let ownAddressesAt = 0;

function canonical(ip: string): string {
  const text = normalizeIpLiteral(ip);
  if (net.isIP(text) !== 6) return text;
  const bytes = ipv6ToBytes(text);
  return bytes ? bytes.map((x) => x.toString(16).padStart(2, "0")).join("") : text;
}

function getOwnAddresses(): Set<string> {
  const now = Date.now();
  if (ownAddresses && now - ownAddressesAt < OWN_ADDRESS_TTL_MS) return ownAddresses;
  const set = new Set<string>();
  try {
    for (const list of Object.values(os.networkInterfaces())) {
      for (const info of list ?? []) set.add(canonical(info.address));
    }
  } catch {
    // No interface list: the range checks still apply.
  }
  ownAddresses = set;
  ownAddressesAt = now;
  return set;
}

// Tests talk to servers on 127.0.0.1. Nothing outside tests calls this.
let testExemption: ((ip: string) => boolean) | undefined;
export function setSsrfGuardExemptionForTests(exempt: ((ip: string) => boolean) | undefined): void {
  testExemption = exempt;
}

/** Why a tool must not connect to this address, or undefined when it may. */
export function blockedAddressReason(ip: string): string | undefined {
  const text = normalizeIpLiteral(ip);
  if (testExemption?.(text)) return undefined;
  const reserved = reservedAddressReason(text);
  if (reserved) return reserved;
  if (getOwnAddresses().has(canonical(text))) return "this server";
  return undefined;
}

export class BlockedAddressError extends Error {
  readonly code = BLOCKED_ADDRESS_CODE;
  constructor(host: string, ip: string, reason: string) {
    const target = normalizeIpLiteral(host) === normalizeIpLiteral(ip) ? ip : `${host} resolves to ${ip}`;
    super(`Cannot check private or internal addresses: ${target} is not a public address (${reason}).`);
    this.name = "BlockedAddressError";
  }
}

export function isBlockedAddressError(error: unknown): error is BlockedAddressError {
  return Boolean(error) && (error as { code?: unknown }).code === BLOCKED_ADDRESS_CODE;
}

/**
 * Throw if the host is an IP literal a tool must not reach. Hostnames pass:
 * they are judged by what they resolve to, inside the guarded lookup.
 */
export function assertPublicHost(host: string): void {
  const text = normalizeIpLiteral(host);
  if (!net.isIP(text)) return;
  const reason = blockedAddressReason(text);
  if (reason) throw new BlockedAddressError(text, text, reason);
}

/**
 * The address a socket ended up connected to, checked once more. A dual-stack
 * socket reports an IPv4 peer as ::ffff:a.b.c.d, so that form is unwrapped.
 */
export function blockedPeerError(host: string, remoteAddress: string | undefined): BlockedAddressError | undefined {
  if (!remoteAddress) return undefined;
  let text = normalizeIpLiteral(remoteAddress);
  if (text.startsWith("::ffff:") && net.isIP(text.slice(7)) === 4) text = text.slice(7);
  const reason = blockedAddressReason(text);
  return reason ? new BlockedAddressError(host, text, reason) : undefined;
}

type LookupAddress = { address: string; family: number };
type LookupCallback = (
  err: NodeJS.ErrnoException | null,
  address: string | LookupAddress[],
  family?: number,
) => void;
export type LookupFn = (hostname: string, options: dns.LookupOptions, callback: LookupCallback) => void;

/**
 * Wrap a dns.lookup-compatible function so it never hands a socket a private
 * or local address. With several answers the public ones are kept. With none
 * left the lookup fails with a BlockedAddressError.
 */
export function withSsrfGuard(lookup: LookupFn): LookupFn {
  return (hostname, options, callback) => {
    lookup(hostname, options, (err, address, family) => {
      if (err) return callback(err, address, family);

      if (Array.isArray(address)) {
        if (address.length === 0) return callback(null, address);
        const allowed = address.filter((entry) => !blockedAddressReason(entry.address));
        if (allowed.length > 0) return callback(null, allowed);
        const first = address[0].address;
        return callback(new BlockedAddressError(hostname, first, blockedAddressReason(first) ?? "private"), []);
      }

      const reason = blockedAddressReason(address);
      if (reason) return callback(new BlockedAddressError(hostname, address, reason), "", family);
      return callback(null, address, family);
    });
  };
}

/** The system resolver (what net, tls and http use by default), guarded. */
export const guardedSystemLookup: LookupFn = withSsrfGuard(dns.lookup as unknown as LookupFn);

/** For socket options, which want the dns.lookup signature. */
export const guardedLookup = guardedSystemLookup as unknown as typeof dns.lookup;

/**
 * Resolve a host to one address a tool may reach, failing closed: a lookup
 * error or a private answer rejects. For tools that connect by IP (TCP ping):
 * resolve here, then hand the socket the IP so it cannot resolve the name a
 * second time. Odd IPv4 spellings (0177.0.0.1, 0x7f.1, 2130706433) are not IP
 * literals to Node, so they go through the resolver and are judged by the
 * address it returns.
 */
export function resolvePublicAddress(
  host: string,
  family: 0 | 4 | 6 = 0,
  lookup: LookupFn = guardedSystemLookup,
): Promise<{ address: string; family: 4 | 6 }> {
  const name = normalizeIpLiteral(host);
  return new Promise((resolve, reject) => {
    try {
      assertPublicHost(name);
    } catch (err) {
      return reject(err);
    }
    lookup(name, { family, all: true }, (err, address) => {
      if (err) return reject(err);
      const first = Array.isArray(address) ? address[0] : { address, family: net.isIP(address) };
      if (!first?.address) {
        const notFound = new Error(`getaddrinfo ENOTFOUND ${name}`) as NodeJS.ErrnoException;
        notFound.code = "ENOTFOUND";
        return reject(notFound);
      }
      resolve({ address: first.address, family: (first.family || net.isIP(first.address)) === 6 ? 6 : 4 });
    });
  });
}

/* ------------------------------------------------------------------ */
/*  Time budget                                                        */
/* ------------------------------------------------------------------ */

/**
 * One deadline for a whole tool run, shared by every hop and side probe, so a
 * slow target cannot hold a function open for (hops x per-hop timeout).
 */
export interface Deadline {
  /** Milliseconds left, never below zero. */
  remaining(): number;
  /** The smaller of the wanted timeout and what is left (at least 1 ms). */
  cap(timeoutMs: number): number;
  expired(): boolean;
}

export function createDeadline(budgetMs: number): Deadline {
  const end = Date.now() + budgetMs;
  const remaining = () => Math.max(0, end - Date.now());
  return {
    remaining,
    cap: (timeoutMs) => Math.max(1, Math.min(timeoutMs, remaining())),
    expired: () => remaining() <= 0,
  };
}

/* ------------------------------------------------------------------ */
/*  Guarded HTTP                                                       */
/* ------------------------------------------------------------------ */

export class GuardedFetchTimeoutError extends Error {
  constructor(timeoutMs: number) {
    super(`Request timed out after ${Math.round(timeoutMs / 1000)} seconds`);
    // Same name fetch uses for an aborted request, which the tools test for.
    this.name = "AbortError";
  }
}

export interface GuardedFetchOptions {
  method?: string;
  headers?: Record<string, string>;
  /** Total time for this call, connect through body. Default 15 s. */
  timeoutMs?: number;
  /** Shared budget across calls. The effective timeout never exceeds it. */
  deadline?: Deadline;
  /** Redirects to follow, each hop validated. Default 0: return the 3xx. */
  maxRedirects?: number;
  /** Cap on body bytes read off the wire, and again after decompression. */
  maxBodyBytes?: number;
  /**
   * Accept an expired, self-signed or mismatched certificate. Off by default,
   * as with fetch: a bad certificate fails the request. Only for a tool whose
   * job is to report on broken certificates.
   */
  allowInvalidCertificate?: boolean;
}

export interface GuardedResponse {
  url: string;
  status: number;
  statusText: string;
  ok: boolean;
  headers: Headers;
  httpVersion: string;
  /** The address the socket was connected to. */
  remoteAddress?: string;
  /** https only: when the server's certificate starts and ends (ISO dates). */
  certificate?: { validFrom: string; validTo: string };
  /** Milliseconds from sending the request to the response headers. */
  ttfbMs: number;
  /** Milliseconds from sending the request to the end of the body read. */
  totalMs: number;
  /** True when the body was cut short, by the size cap or by the deadline. */
  bodyTruncated: boolean;
  text(): Promise<string>;
  json(): Promise<unknown>;
}

const DEFAULT_MAX_BODY_BYTES = 1024 * 1024;

const CERTIFICATE_ERROR_CODES = new Set([
  "DEPTH_ZERO_SELF_SIGNED_CERT",
  "SELF_SIGNED_CERT_IN_CHAIN",
  "UNABLE_TO_VERIFY_LEAF_SIGNATURE",
  "UNABLE_TO_GET_ISSUER_CERT",
  "UNABLE_TO_GET_ISSUER_CERT_LOCALLY",
  "ERR_TLS_CERT_ALTNAME_INVALID",
]);

/** A certificate failure reworded so the visitor can tell what went wrong. */
function describeRequestError(err: unknown): unknown {
  const code = (err as { code?: unknown } | null)?.code;
  if (typeof code !== "string") return err;
  if (!code.startsWith("CERT_") && !CERTIFICATE_ERROR_CODES.has(code)) return err;
  const detail = err instanceof Error ? err.message : code;
  const wrapped = new Error(`TLS certificate is not valid: ${detail}`) as Error & { code?: string };
  wrapped.code = code;
  return wrapped;
}

/**
 * Decompress up to maxBytes of output. The input is often cut short (size cap
 * or deadline) and the output can be far larger than the cap, so this streams
 * and keeps whatever decoded before the cap or the first error.
 */
function decodeBody(raw: Buffer, encoding: string | null, maxBytes: number): Promise<Buffer> {
  let stream: zlib.Gunzip | zlib.Inflate | zlib.BrotliDecompress;
  switch ((encoding ?? "").trim().toLowerCase()) {
    case "gzip":
    case "x-gzip":
      stream = zlib.createGunzip();
      break;
    case "deflate":
      stream = zlib.createInflate();
      break;
    case "br":
      stream = zlib.createBrotliDecompress();
      break;
    default:
      return Promise.resolve(raw.length > maxBytes ? raw.subarray(0, maxBytes) : raw);
  }

  return new Promise((resolve) => {
    const out: Buffer[] = [];
    let size = 0;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      stream.destroy();
      resolve(Buffer.concat(out));
    };
    stream.on("data", (chunk: Buffer) => {
      if (done) return;
      const room = maxBytes - size;
      out.push(chunk.length > room ? chunk.subarray(0, room) : chunk);
      size += Math.min(chunk.length, room);
      if (size >= maxBytes) finish();
    });
    // Truncated or corrupt input ends in an error: keep what decoded so far.
    stream.on("error", finish);
    stream.on("end", finish);
    stream.on("close", finish);
    stream.end(raw);
  });
}

/** The dates of the certificate this socket was served, if it is a TLS socket. */
function certificateDates(socket: net.Socket | null | undefined): GuardedResponse["certificate"] {
  if (!(socket instanceof tls.TLSSocket)) return undefined;
  const cert = socket.getPeerCertificate();
  const from = new Date(cert?.valid_from ?? "");
  const to = new Date(cert?.valid_to ?? "");
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) return undefined;
  return { validFrom: from.toISOString(), validTo: to.toISOString() };
}

function requestOnce(
  target: URL,
  options: GuardedFetchOptions,
  method: string,
  timeoutMs: number,
): Promise<GuardedResponse> {
  const maxBodyBytes = options.maxBodyBytes ?? DEFAULT_MAX_BODY_BYTES;
  const isHttps = target.protocol === "https:";

  return new Promise((resolve, reject) => {
    let settled = false;
    const started = performance.now();
    // Set once the response headers are in. From then on the deadline ends
    // the body read and returns what arrived; it no longer fails the request.
    let finishWithBody: ((truncated: boolean) => void) | undefined;
    const fail = (err: unknown) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      req.destroy();
      reject(describeRequestError(err));
    };

    const requestOptions: https.RequestOptions & Pick<net.TcpNetConnectOpts, "autoSelectFamilyAttemptTimeout"> = {
      protocol: target.protocol,
      hostname: normalizeIpLiteral(target.hostname),
      port: target.port || (isHttps ? 443 : 80),
      path: `${target.pathname}${target.search}`,
      method,
      headers: { "Accept-Encoding": "gzip, deflate, br", ...options.headers },
      // The guard: the socket connects to what this lookup returns.
      lookup: guardedLookup,
      // Node's default gives an address 250 ms before it moves to the next one.
      // That is less than a round trip from the US to Australia.
      autoSelectFamilyAttemptTimeout: 1500,
      // One socket per request, so a pooled connection to an address checked
      // under other circumstances is never reused.
      agent: false,
      // Certificates are validated unless the caller opts out.
      rejectUnauthorized: options.allowInvalidCertificate !== true,
    };

    const req = (isHttps ? https : http).request(requestOptions, (res) => {
      // Second line of defence: judge the address actually connected to.
      const peer = res.socket?.remoteAddress;
      const blocked = blockedPeerError(target.hostname, peer);
      if (blocked) return fail(blocked);

      const certificate = certificateDates(res.socket);

      const headers = new Headers();
      for (let i = 0; i + 1 < res.rawHeaders.length; i += 2) {
        try {
          headers.append(res.rawHeaders[i], res.rawHeaders[i + 1]);
        } catch {
          // A header the Headers class refuses (bad characters): skip it.
        }
      }

      const ttfbMs = Math.round(performance.now() - started);
      const chunks: Buffer[] = [];
      let size = 0;
      const finish = (truncated: boolean) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        req.destroy();
        const raw = Buffer.concat(chunks);
        const status = res.statusCode ?? 0;
        let decoded: Promise<Buffer> | undefined;
        const body = () => (decoded ??= decodeBody(raw, headers.get("content-encoding"), maxBodyBytes));
        resolve({
          url: target.href,
          status,
          statusText: res.statusMessage ?? "",
          ok: status >= 200 && status < 300,
          headers,
          httpVersion: res.httpVersion,
          remoteAddress: peer,
          certificate,
          ttfbMs,
          totalMs: Math.round(performance.now() - started),
          bodyTruncated: truncated,
          text: async () => (await body()).toString("utf-8"),
          json: async () => JSON.parse((await body()).toString("utf-8")) as unknown,
        });
      };
      finishWithBody = finish;

      res.on("data", (chunk: Buffer) => {
        const room = maxBodyBytes - size;
        if (room <= 0) return finish(true);
        chunks.push(chunk.length > room ? chunk.subarray(0, room) : chunk);
        size += Math.min(chunk.length, room);
        if (size >= maxBodyBytes) finish(true);
      });
      res.on("end", () => finish(false));
      res.on("error", () => finish(true));
      res.on("close", () => finish(!res.complete));
    });

    // One timer for the whole exchange: a body dripped a byte at a time does
    // not reset it the way a socket idle timeout would. Before the headers it
    // is a timeout. After them the server has answered (a stream that never
    // ends, say), so the response is returned with the body read so far.
    const timer = setTimeout(() => {
      if (finishWithBody) finishWithBody(true);
      else fail(new GuardedFetchTimeoutError(timeoutMs));
    }, timeoutMs);
    req.on("error", fail);
    req.end();
  });
}

/**
 * fetch for visitor-supplied URLs. http and https only, never a private or
 * local address, on the first request or on any redirect hop. Returns the 3xx
 * itself unless maxRedirects is set.
 */
export async function guardedFetch(url: string | URL, options: GuardedFetchOptions = {}): Promise<GuardedResponse> {
  const maxRedirects = options.maxRedirects ?? 0;
  let current = new URL(url);
  let method = (options.method ?? "GET").toUpperCase();

  for (let hop = 0; ; hop++) {
    if (current.protocol !== "http:" && current.protocol !== "https:") {
      throw new Error(`Only HTTP and HTTPS URLs are supported, got ${current.protocol}//`);
    }
    if (current.username || current.password) {
      current.username = "";
      current.password = "";
    }
    // Node does no lookup for an IP literal, so judge it here.
    assertPublicHost(current.hostname);

    const wanted = options.timeoutMs ?? 15000;
    if (options.deadline?.expired()) throw new GuardedFetchTimeoutError(wanted);
    const timeoutMs = options.deadline ? options.deadline.cap(wanted) : wanted;

    const res = await requestOnce(current, options, method, timeoutMs);
    const location = res.headers.get("location");
    if (hop >= maxRedirects || res.status < 300 || res.status >= 400 || !location) return res;

    current = new URL(location, current);
    if (res.status === 303 || ((res.status === 301 || res.status === 302) && method === "POST")) method = "GET";
  }
}

/* ------------------------------------------------------------------ */
/*  Guarded sockets                                                    */
/* ------------------------------------------------------------------ */

/**
 * tls.connect to a visitor-supplied host. The name is resolved through the
 * guard and the socket is destroyed if it still lands on a blocked address.
 */
export function guardedTlsConnect(
  options: tls.ConnectionOptions & { host: string },
  onSecureConnect?: () => void,
): tls.TLSSocket {
  const host = normalizeIpLiteral(options.host);
  let literalError: unknown;
  try {
    assertPublicHost(host);
  } catch (err) {
    literalError = err;
  }

  const socket = tls.connect({ ...options, host, lookup: guardedLookup }, () => {
    const blocked = blockedPeerError(host, socket.remoteAddress);
    if (blocked) {
      socket.destroy(blocked);
      return;
    }
    onSecureConnect?.();
  });
  if (literalError) socket.destroy(literalError as Error);
  return socket;
}

/** net.createConnection to a visitor-supplied or looked-up host, guarded. */
export function guardedTcpConnect(options: net.TcpNetConnectOpts & { host: string }): net.Socket {
  const host = normalizeIpLiteral(options.host);
  let literalError: unknown;
  try {
    assertPublicHost(host);
  } catch (err) {
    literalError = err;
  }
  const socket = net.createConnection({ ...options, host, lookup: guardedLookup });
  socket.once("connect", () => {
    const blocked = blockedPeerError(host, socket.remoteAddress);
    if (blocked) socket.destroy(blocked);
  });
  if (literalError) socket.destroy(literalError as Error);
  return socket;
}
