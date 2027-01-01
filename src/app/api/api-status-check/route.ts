import { isIP } from "net";
import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/rateLimit";
import {
  createDeadline,
  guardedFetch,
  guardedTlsConnect,
  isBlockedAddressError,
  resolvePublicAddress,
  type GuardedResponse,
} from "@/lib/ssrfGuard";
import { classifyStatus, methodAfterRedirect, requestHeaders, type ApiStatus } from "./rules";
import { connectErrorText } from "../uptime-check/connectError";

export const maxDuration = 30;
// One budget for the whole check: every redirect hop and the TLS probe.
const TOTAL_BUDGET_MS = 20000;

interface RedirectHop {
  url: string;
  statusCode: number;
}

interface CorsInfo {
  allowOrigin?: string;
  allowMethods?: string;
  allowHeaders?: string;
  allowCredentials?: string;
  exposeHeaders?: string;
  maxAge?: string;
}

interface SecurityHeaders {
  strictTransportSecurity?: string;
  contentSecurityPolicy?: string;
  xFrameOptions?: string;
  xContentTypeOptions?: string;
  referrerPolicy?: string;
  permissionsPolicy?: string;
}

interface CachingInfo {
  cacheControl?: string;
  etag?: string;
  lastModified?: string;
  expires?: string;
  age?: string;
  vary?: string;
}

interface TlsInfo {
  protocol?: string;
  cipherSuite?: string;
  keySize?: number;
}

interface ApiStatusResult {
  url: string;
  finalUrl: string;
  status: ApiStatus;
  statusCode: number;
  statusText: string;
  responseTimeMs: number;
  isHttps: boolean;
  httpVersion?: string;
  method: string;
  /** The method of the last request, when a redirect changed it. */
  finalMethod?: string;
  contentType?: string;
  contentLength?: number;
  serverHeader?: string;
  poweredBy?: string;
  contentEncoding?: string;
  serverIp?: string;
  cors: CorsInfo | null;
  security: SecurityHeaders;
  securityGrade: string;
  securityReasons: string[];
  caching: CachingInfo | null;
  redirectChain: RedirectHop[];
  tlsInfo?: TlsInfo;
  responseBody?: string;
  responseBodyTruncated?: boolean;
  allHeaders: Record<string, string>;
  error?: string;
}

const ALLOWED_METHODS = ["GET", "HEAD", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"];
const MAX_BODY_SIZE = 2000;

function checkTLS(hostname: string, port: number): Promise<TlsInfo | undefined> {
  return new Promise((resolve) => {
    const timeout = setTimeout(() => resolve(undefined), 5000);

    const socket = guardedTlsConnect(
      { host: hostname, port, servername: isIP(hostname) ? undefined : hostname, rejectUnauthorized: false, timeout: 5000 },
      () => {
        clearTimeout(timeout);
        const protocol = socket.getProtocol() || undefined;
        const cipher = socket.getCipher();
        const cert = socket.getPeerCertificate();
        socket.destroy();
        resolve({
          protocol,
          cipherSuite: cipher?.name,
          keySize: cert?.bits,
        });
      }
    );
    socket.on("error", () => { clearTimeout(timeout); socket.destroy(); resolve(undefined); });
    socket.on("timeout", () => { clearTimeout(timeout); socket.destroy(); resolve(undefined); });
  });
}

function extractCors(headers: Headers): CorsInfo | null {
  const allowOrigin = headers.get("access-control-allow-origin") || undefined;
  const allowMethods = headers.get("access-control-allow-methods") || undefined;
  const allowHeaders = headers.get("access-control-allow-headers") || undefined;
  const allowCredentials = headers.get("access-control-allow-credentials") || undefined;
  const exposeHeaders = headers.get("access-control-expose-headers") || undefined;
  const maxAge = headers.get("access-control-max-age") || undefined;

  if (!allowOrigin && !allowMethods && !allowHeaders && !allowCredentials) {
    return null;
  }

  return { allowOrigin, allowMethods, allowHeaders, allowCredentials, exposeHeaders, maxAge };
}

function extractSecurity(headers: Headers): SecurityHeaders {
  return {
    strictTransportSecurity: headers.get("strict-transport-security") || undefined,
    contentSecurityPolicy: headers.get("content-security-policy") || undefined,
    xFrameOptions: headers.get("x-frame-options") || undefined,
    xContentTypeOptions: headers.get("x-content-type-options") || undefined,
    referrerPolicy: headers.get("referrer-policy") || undefined,
    permissionsPolicy: headers.get("permissions-policy") || undefined,
  };
}

function extractCaching(headers: Headers): CachingInfo | null {
  const cacheControl = headers.get("cache-control") || undefined;
  const etag = headers.get("etag") || undefined;
  const lastModified = headers.get("last-modified") || undefined;
  const expires = headers.get("expires") || undefined;
  const age = headers.get("age") || undefined;
  const vary = headers.get("vary") || undefined;

  if (!cacheControl && !etag && !lastModified && !expires) {
    return null;
  }

  return { cacheControl, etag, lastModified, expires, age, vary };
}

function extractAllHeaders(headers: Headers): Record<string, string> {
  const result: Record<string, string> = {};
  headers.forEach((value, key) => {
    result[key] = value;
  });
  return result;
}

function computeSecurityGrade(
  security: SecurityHeaders,
  isHttps: boolean
): { grade: string; reasons: string[] } {
  let score = 100;
  const reasons: string[] = [];

  if (!isHttps) {
    score -= 30;
    reasons.push("Not using HTTPS, connection is not encrypted");
  } else {
    reasons.push("HTTPS enabled, connection is encrypted");
  }

  if (security.strictTransportSecurity) {
    if (security.strictTransportSecurity.includes("preload")) {
      score += 5;
      reasons.push("HSTS with preload, excellent transport security");
    } else {
      reasons.push("HSTS enabled, enforces HTTPS connections");
    }
  } else {
    score -= 15;
    reasons.push("Missing Strict-Transport-Security header");
  }

  if (security.contentSecurityPolicy) {
    reasons.push("Content-Security-Policy present, mitigates XSS attacks");
  } else {
    score -= 20;
    reasons.push("Missing Content-Security-Policy header");
  }

  if (security.xFrameOptions) {
    reasons.push("X-Frame-Options present, prevents clickjacking");
  } else {
    score -= 10;
    reasons.push("Missing X-Frame-Options header");
  }

  if (security.xContentTypeOptions) {
    reasons.push("X-Content-Type-Options present, prevents MIME sniffing");
  } else {
    score -= 10;
    reasons.push("Missing X-Content-Type-Options header");
  }

  if (security.referrerPolicy) {
    reasons.push("Referrer-Policy present, controls referrer information");
  } else {
    score -= 10;
    reasons.push("Missing Referrer-Policy header");
  }

  if (security.permissionsPolicy) {
    reasons.push("Permissions-Policy present, restricts browser features");
  } else {
    score -= 5;
    reasons.push("Missing Permissions-Policy header");
  }

  let grade: string;
  if (score >= 100) grade = "A+";
  else if (score >= 90) grade = "A";
  else if (score >= 75) grade = "B";
  else if (score >= 60) grade = "C";
  else if (score >= 40) grade = "D";
  else grade = "F";

  return { grade, reasons };
}

async function readResponseBody(response: GuardedResponse, contentType: string | undefined): Promise<{ body?: string; truncated: boolean }> {
  // Only read text-based responses
  const isText = contentType && (
    contentType.includes("json") ||
    contentType.includes("text") ||
    contentType.includes("xml") ||
    contentType.includes("html") ||
    contentType.includes("javascript") ||
    contentType.includes("css")
  );

  if (!isText) {
    return { truncated: false };
  }

  try {
    const text = await response.text();
    if (text.length > MAX_BODY_SIZE) {
      return { body: text.slice(0, MAX_BODY_SIZE), truncated: true };
    }
    return { body: text, truncated: false };
  } catch {
    return { truncated: false };
  }
}

export async function POST(request: NextRequest) {
  const limited = rateLimit(request, "api-status-check", { limit: 10 });
  if (limited) return limited;

  try {
    const body = await request.json();
    const { url, method: rawMethod } = body;

    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    const method = ALLOWED_METHODS.includes((rawMethod || "").toUpperCase())
      ? (rawMethod as string).toUpperCase()
      : "GET";

    // Normalize URL
    let targetUrl = url.trim();
    if (!/^https?:\/\//i.test(targetUrl)) {
      targetUrl = `https://${targetUrl}`;
    }

    let parsed: URL;
    try {
      parsed = new URL(targetUrl);
    } catch {
      return NextResponse.json({ error: "Invalid URL format" }, { status: 400 });
    }

    if (!["http:", "https:"].includes(parsed.protocol)) {
      return NextResponse.json({ error: "Only HTTP and HTTPS URLs are supported" }, { status: 400 });
    }

    // SSRF: fail closed. A private answer or a failed lookup both stop here,
    // and every connection below resolves through the same guard again.
    let serverIp: string | undefined;
    try {
      serverIp = (await resolvePublicAddress(parsed.hostname)).address;
    } catch (err) {
      return NextResponse.json(
        {
          error: isBlockedAddressError(err)
            ? "Cannot check private/internal addresses"
            : `DNS resolution failed for ${parsed.hostname}`,
        },
        { status: 400 }
      );
    }

    const deadline = createDeadline(TOTAL_BUDGET_MS);

    // Check TLS info in parallel (only for HTTPS)
    const tlsPromise = parsed.protocol === "https:"
      ? checkTLS(parsed.hostname.replace(/^\[|\]$/g, ""), Number(parsed.port) || 443)
      : Promise.resolve(undefined);

    // Follow redirects manually
    const redirectChain: RedirectHop[] = [];
    let currentUrl = targetUrl;
    let currentMethod = method;
    let finalResponse: GuardedResponse | null = null;
    const maxRedirects = 10;

    const startTime = performance.now();

    for (let i = 0; i <= maxRedirects; i++) {
      try {
        // guardedFetch validates this hop's address and never follows a
        // redirect itself, so each hop comes back through here.
        const res = await guardedFetch(currentUrl, {
          method: currentMethod,
          timeoutMs: 15000,
          deadline,
          maxBodyBytes: 64 * 1024,
          headers: requestHeaders(currentMethod),
        });

        if (res.status >= 300 && res.status < 400) {
          const location = res.headers.get("location");
          if (location) {
            redirectChain.push({ url: currentUrl, statusCode: res.status });
            currentUrl = new URL(location, currentUrl).href;
            currentMethod = methodAfterRedirect(res.status, currentMethod);
            continue;
          }
        }

        finalResponse = res;
        break;
      } catch (err) {
        const responseTimeMs = Math.round(performance.now() - startTime);

        const result: ApiStatusResult = {
          url: targetUrl,
          finalUrl: currentUrl,
          status: "error",
          statusCode: 0,
          statusText: err instanceof Error && err.name === "AbortError" ? "Timeout" : "Connection Failed",
          responseTimeMs,
          isHttps: currentUrl.startsWith("https://"),
          method,
          cors: null,
          security: {},
          securityGrade: "F",
          securityReasons: ["Connection failed, unable to assess security"],
          caching: null,
          redirectChain,
          allHeaders: {},
          error: err instanceof Error
            ? err.name === "AbortError"
              ? "Request timed out"
              : isBlockedAddressError(err)
                ? "Cannot check private/internal addresses"
                : connectErrorText(err)
            : "Connection failed",
        };

        return NextResponse.json(result);
      }
    }

    const responseTimeMs = Math.round(performance.now() - startTime);

    if (!finalResponse) {
      return NextResponse.json({
        url: targetUrl,
        finalUrl: currentUrl,
        status: "error",
        statusCode: 0,
        statusText: "Too Many Redirects",
        responseTimeMs,
        isHttps: currentUrl.startsWith("https://"),
        method,
        cors: null,
        security: {},
        securityGrade: "F",
        securityReasons: ["Too many redirects, unable to assess security"],
        caching: null,
        redirectChain,
        allHeaders: {},
        error: "Too many redirects (exceeded 10)",
      } satisfies ApiStatusResult);
    }

    const headers = finalResponse.headers;
    const isHttps = currentUrl.startsWith("https://");

    // Extract response info
    const contentType = headers.get("content-type") || undefined;
    const contentLengthRaw = headers.get("content-length");
    const contentLength = contentLengthRaw ? parseInt(contentLengthRaw, 10) : undefined;
    const serverHeader = headers.get("server") || undefined;
    const poweredBy = headers.get("x-powered-by") || undefined;
    const contentEncoding = headers.get("content-encoding") || undefined;

    // Extract all headers
    const allHeaders = extractAllHeaders(headers);

    // Read response body for text content
    const { body: responseBody, truncated: responseBodyTruncated } = await readResponseBody(finalResponse, contentType);

    // Extract security, CORS, caching
    const security = extractSecurity(headers);
    const cors = extractCors(headers);
    const caching = extractCaching(headers);

    // Compute security grade
    const { grade: securityGrade, reasons: securityReasons } = computeSecurityGrade(security, isHttps);

    // Wait for TLS info
    const tlsInfo = await tlsPromise;

    const status = classifyStatus(finalResponse.status, redirectChain.length > 0);

    const result: ApiStatusResult = {
      url: targetUrl,
      finalUrl: currentUrl,
      status,
      statusCode: finalResponse.status,
      statusText: finalResponse.statusText,
      responseTimeMs,
      isHttps,
      method,
      finalMethod: currentMethod !== method ? currentMethod : undefined,
      contentType,
      contentLength,
      serverHeader,
      poweredBy,
      contentEncoding,
      serverIp,
      cors,
      security,
      securityGrade,
      securityReasons,
      caching,
      redirectChain,
      tlsInfo,
      responseBody,
      responseBodyTruncated,
      allHeaders,
    };

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: `Check failed: ${error instanceof Error ? error.message : "Unknown error"}` },
      { status: 500 }
    );
  }
}
