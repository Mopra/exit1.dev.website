import dns from "dns";
import { isIP } from "net";
import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/rateLimit";
import {
  createDeadline,
  guardedFetch,
  guardedTlsConnect,
  isBlockedAddressError,
  resolvePublicAddress,
  type Deadline,
  type GuardedResponse,
} from "@/lib/ssrfGuard";
import { inspectCertificate, judgeKey } from "../ssl-check/certificate";
import {
  categoryGrade,
  computeOverallGrade,
  gradeContent,
  gradePerformance,
  gradeRedirects,
  gradeResponse,
  gradeSecurityHeaders,
  gradeSsl,
  type CategoryGrade,
  type ContentResult,
  type DnsResult,
  type PerformanceResult,
  type RedirectHop,
  type RedirectResult,
  type ResponseResult,
  type SecurityHeadersResult,
  type SslResult,
} from "./grading";
import { connectErrorText } from "./connectError";

export const maxDuration = 30;
// One budget for every redirect hop of the main request.
const TOTAL_BUDGET_MS = 20000;

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface UptimeCheckResult {
  url: string;
  checkedAt: string;
  overallGrade: string;
  overallScore: number;
  isUp: boolean;

  dns: DnsResult;
  dnsGrade: CategoryGrade;

  ssl: SslResult | null;
  sslGrade: CategoryGrade | null;

  redirects: RedirectResult;
  redirectGrade: CategoryGrade;

  response: ResponseResult;
  responseGrade: CategoryGrade;

  performance: PerformanceResult;
  performanceGrade: CategoryGrade;

  securityHeaders: SecurityHeadersResult;
  securityGrade: CategoryGrade;

  content: ContentResult;
  contentGrade: CategoryGrade;

  error?: string;
}

/* ------------------------------------------------------------------ */
/*  DNS check                                                          */
/* ------------------------------------------------------------------ */

async function checkDns(hostname: string): Promise<{ result: DnsResult; grade: CategoryGrade }> {
  const reasons: string[] = [];
  let score = 100;

  const start = performance.now();
  try {
    // Through the SSRF guard: a private or local answer throws and is turned
    // into a 400 by the handler.
    const { address } = await resolvePublicAddress(hostname);
    const resolutionTimeMs = Math.round(performance.now() - start);

    // Check IPv6
    let hasIPv6 = false;
    try {
      await dns.promises.resolve6(hostname);
      hasIPv6 = true;
    } catch { /* no IPv6 */ }

    if (resolutionTimeMs <= 50) {
      reasons.push(`DNS resolved in ${resolutionTimeMs}ms, excellent`);
    } else if (resolutionTimeMs <= 100) {
      reasons.push(`DNS resolved in ${resolutionTimeMs}ms, good`);
    } else if (resolutionTimeMs <= 300) {
      score -= 10;
      reasons.push(`DNS resolved in ${resolutionTimeMs}ms, slow`);
    } else {
      score -= 25;
      reasons.push(`DNS resolved in ${resolutionTimeMs}ms, very slow`);
    }

    if (hasIPv6) {
      reasons.push("IPv6 (AAAA) record found, dual-stack ready");
    } else {
      score -= 5;
      reasons.push("No IPv6 (AAAA) record, IPv4 only");
    }

    return {
      result: { resolved: true, ip: address, resolutionTimeMs, hasIPv6 },
      grade: categoryGrade(score, reasons),
    };
  } catch (err) {
    if (isBlockedAddressError(err)) throw err;
    const resolutionTimeMs = Math.round(performance.now() - start);
    return {
      result: { resolved: false, resolutionTimeMs, error: connectErrorText(err) },
      grade: { grade: "F", score: 0, reasons: ["DNS resolution failed, domain may not exist or nameservers are unreachable"] },
    };
  }
}

/* ------------------------------------------------------------------ */
/*  SSL check                                                          */
/* ------------------------------------------------------------------ */

function checkSsl(hostname: string, port: number): Promise<{ result: SslResult | null; grade: CategoryGrade | null }> {
  return new Promise((resolve) => {
    const timeout = setTimeout(() => {
      resolve({ result: null, grade: null });
    }, 8000);

    const socket = guardedTlsConnect(
      { host: hostname, port, servername: isIP(hostname) ? undefined : hostname, rejectUnauthorized: false, timeout: 8000 },
      () => {
        clearTimeout(timeout);
        try {
          const protocol = socket.getProtocol() || undefined;
          const cipher = socket.getCipher();
          const cert = socket.getPeerCertificate(true);
          const authError = socket.authorizationError ? String(socket.authorizationError) : undefined;
          socket.destroy();

          if (!cert || Object.keys(cert).length === 0) {
            resolve({ result: null, grade: null });
            return;
          }

          const report = inspectCertificate(cert, { hostname, authError, now: Date.now() });
          resolve({
            result: {
              valid: report.valid,
              issuer: cert.issuer?.O || cert.issuer?.CN,
              subject: cert.subject?.CN || hostname,
              protocol,
              cipherSuite: cipher?.name,
              keySize: report.key.bits,
              keyStrong: judgeKey(report.key)?.level === "strong",
              expiresAt: new Date(cert.valid_to).toISOString(),
              daysUntilExpiry: report.daysUntilExpiry,
              selfSigned: report.selfSigned,
              error: report.problems.map((p) => p.message).join(". ") || undefined,
            },
            grade: gradeSsl(report, protocol),
          });
        } catch {
          socket.destroy();
          resolve({ result: null, grade: null });
        }
      }
    );
    socket.on("error", () => { clearTimeout(timeout); socket.destroy(); resolve({ result: null, grade: null }); });
    socket.on("timeout", () => { clearTimeout(timeout); socket.destroy(); resolve({ result: null, grade: null }); });
  });
}

/* ------------------------------------------------------------------ */
/*  HTTP request with redirect tracking                                */
/* ------------------------------------------------------------------ */

async function checkHttp(targetUrl: string, deadline: Deadline): Promise<{
  response: GuardedResponse | null;
  redirectChain: RedirectHop[];
  finalUrl: string;
  ttfbMs: number;
  totalTimeMs: number;
  error?: string;
}> {
  const redirectChain: RedirectHop[] = [];
  let currentUrl = targetUrl;
  const maxRedirects = 10;

  const totalStart = performance.now();
  let ttfbMs = 0;

  for (let i = 0; i <= maxRedirects; i++) {
    try {
      // guardedFetch validates this hop's address and never follows a
      // redirect itself, so each hop comes back through here.
      const res = await guardedFetch(currentUrl, {
        method: "GET",
        timeoutMs: 15000,
        deadline,
        headers: {
          "User-Agent": "exit1.dev Uptime Checker/1.0",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        },
      });

      // Time to the response headers, not to the end of the body. Each hop
      // replaces the last, so this ends up as the final page's own time.
      ttfbMs = res.ttfbMs;

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get("location");
        if (location) {
          redirectChain.push({ url: currentUrl, statusCode: res.status });
          currentUrl = new URL(location, currentUrl).href;
          continue;
        }
      }

      return {
        response: res,
        redirectChain,
        finalUrl: currentUrl,
        ttfbMs,
        totalTimeMs: Math.round(performance.now() - totalStart),
      };
    } catch (err) {
      return {
        response: null,
        redirectChain,
        finalUrl: currentUrl,
        ttfbMs: Math.round(performance.now() - totalStart),
        totalTimeMs: Math.round(performance.now() - totalStart),
        error: err instanceof Error
          ? err.name === "AbortError"
            ? "Request timed out"
            : isBlockedAddressError(err)
              ? "Cannot check private/internal addresses"
              : connectErrorText(err)
          : "Connection failed",
      };
    }
  }

  return {
    response: null,
    redirectChain,
    finalUrl: currentUrl,
    ttfbMs,
    totalTimeMs: Math.round(performance.now() - totalStart),
    error: "Too many redirects (exceeded 10)",
  };
}

/* ------------------------------------------------------------------ */
/*  Content analysis                                                   */
/* ------------------------------------------------------------------ */

function analyzeContent(body: string): ContentResult {
  const titleMatch = body.match(/<title[^>]*>([^<]*)<\/title>/i);
  const hasTitle = !!titleMatch && titleMatch[1].trim().length > 0;
  const title = titleMatch ? titleMatch[1].trim() : undefined;

  const metaDescMatch = body.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["'][^>]*>/i)
    || body.match(/<meta[^>]*content=["']([^"']*)["'][^>]*name=["']description["'][^>]*>/i);
  const hasMetaDescription = !!metaDescMatch && metaDescMatch[1].trim().length > 0;
  const metaDescription = metaDescMatch ? metaDescMatch[1].trim() : undefined;

  const hasFavicon = /(<link[^>]*rel=["'](icon|shortcut icon|apple-touch-icon)["'][^>]*>)/i.test(body)
    || body.includes("favicon");

  // Error page detection: check for common error patterns
  const errorPatterns = [
    /4\d{2}\s*(error|not found|forbidden|unauthorized)/i,
    /5\d{2}\s*(error|internal server|bad gateway|service unavailable)/i,
    /page\s*(not|couldn.t)\s*(be\s*)?found/i,
    /server\s*error/i,
    /access\s*denied/i,
  ];
  const isErrorPage = errorPatterns.some((p) => p.test(body)) && body.length < 5000;

  return {
    hasTitle,
    title,
    hasMetaDescription,
    metaDescription,
    hasFavicon,
    contentLength: body.length,
    isErrorPage,
  };
}

/* ------------------------------------------------------------------ */
/*  POST handler                                                       */
/* ------------------------------------------------------------------ */

export async function POST(request: NextRequest) {
  const limited = rateLimit(request, "uptime-check", { limit: 10 });
  if (limited) return limited;

  try {
    const body = await request.json();
    const { url } = body;

    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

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

    // SSRF protection: checkDns resolves through the guard and throws on a
    // private or local address. Every connection below is guarded again.
    let dnsCheck: Awaited<ReturnType<typeof checkDns>>;
    try {
      dnsCheck = await checkDns(parsed.hostname);
    } catch (err) {
      if (isBlockedAddressError(err)) {
        return NextResponse.json({ error: "Cannot check private/internal addresses" }, { status: 400 });
      }
      throw err;
    }
    const { result: dnsResult, grade: dnsGrade } = dnsCheck;

    if (!dnsResult.resolved) {
      const result: UptimeCheckResult = {
        url: targetUrl,
        checkedAt: new Date().toISOString(),
        overallGrade: "F",
        overallScore: 0,
        isUp: false,
        dns: dnsResult,
        dnsGrade,
        ssl: null,
        sslGrade: null,
        redirects: { chain: [], finalUrl: targetUrl, httpToHttps: false, count: 0 },
        redirectGrade: { grade: "F", score: 0, reasons: ["Cannot check redirects, DNS failed"] },
        response: { statusCode: 0, statusText: "DNS Failed", responseTimeMs: 0, ttfbMs: 0, isUp: false, error: "DNS resolution failed" },
        responseGrade: { grade: "F", score: 0, reasons: ["Website unreachable, DNS resolution failed"] },
        performance: { totalTimeMs: 0, compressed: false },
        performanceGrade: { grade: "F", score: 0, reasons: ["Cannot measure performance, site unreachable"] },
        securityHeaders: {},
        securityGrade: { grade: "F", score: 0, reasons: ["Cannot check security, site unreachable"] },
        content: { hasTitle: false, hasMetaDescription: false, hasFavicon: false, contentLength: 0, isErrorPage: false },
        contentGrade: { grade: "F", score: 0, reasons: ["Cannot check content, site unreachable"] },
        error: "DNS resolution failed",
      };
      return NextResponse.json(result);
    }

    // Run SSL check in parallel with HTTP request
    const isHttps = parsed.protocol === "https:";
    const sslPromise = isHttps ? checkSsl(parsed.hostname.replace(/^\[|\]$/g, ""), Number(parsed.port) || 443) : Promise.resolve({ result: null, grade: null });

    // Also check HTTP→HTTPS redirect
    const httpRedirectPromise = isHttps
      ? (async () => {
          try {
            const httpUrl = targetUrl.replace(/^https:/, "http:");
            const res = await guardedFetch(httpUrl, { method: "HEAD", timeoutMs: 5000, headers: { "User-Agent": "exit1.dev Uptime Checker/1.0" } });
            if (res.status >= 300 && res.status < 400) {
              const loc = res.headers.get("location") || "";
              return loc.startsWith("https://");
            }
            return false;
          } catch {
            return false;
          }
        })()
      : Promise.resolve(false);

    // Main HTTP check
    const httpResult = await checkHttp(targetUrl, createDeadline(TOTAL_BUDGET_MS));
    const [{ result: sslResult, grade: sslGrade }, httpToHttps] = await Promise.all([sslPromise, httpRedirectPromise]);

    // Build redirect result
    const redirects: RedirectResult = {
      chain: httpResult.redirectChain,
      finalUrl: httpResult.finalUrl,
      httpToHttps,
      count: httpResult.redirectChain.length,
    };
    const redirectGrade = gradeRedirects(redirects);

    // If no response at all
    if (!httpResult.response) {
      const responseResult: ResponseResult = {
        statusCode: 0,
        statusText: "Unreachable",
        responseTimeMs: httpResult.totalTimeMs,
        ttfbMs: httpResult.ttfbMs,
        isUp: false,
        error: httpResult.error,
      };
      const responseGr = gradeResponse(responseResult);
      const performanceGrade = categoryGrade(0, ["Cannot measure performance, connection failed"]);
      const securityGrade = categoryGrade(0, ["Cannot check security, connection failed"]);
      const contentGrade = categoryGrade(0, ["Cannot check content, connection failed"]);
      const allGrades = [dnsGrade, redirectGrade, responseGr, performanceGrade, securityGrade, contentGrade];
      if (sslGrade) allGrades.push(sslGrade);
      const { grade: overallGrade, score: overallScore } = computeOverallGrade(allGrades, false);

      const result: UptimeCheckResult = {
        url: targetUrl,
        checkedAt: new Date().toISOString(),
        overallGrade,
        overallScore,
        isUp: false,
        dns: dnsResult,
        dnsGrade,
        ssl: sslResult,
        sslGrade,
        redirects,
        redirectGrade,
        response: responseResult,
        responseGrade: responseGr,
        performance: { totalTimeMs: httpResult.totalTimeMs, compressed: false },
        performanceGrade,
        securityHeaders: {},
        securityGrade,
        content: { hasTitle: false, hasMetaDescription: false, hasFavicon: false, contentLength: 0, isErrorPage: false },
        contentGrade,
        error: httpResult.error,
      };
      return NextResponse.json(result);
    }

    const res = httpResult.response;
    const headers = res.headers;
    const finalIsHttps = httpResult.finalUrl.startsWith("https://");

    // Response result
    const responseResult: ResponseResult = {
      statusCode: res.status,
      statusText: res.statusText,
      responseTimeMs: httpResult.totalTimeMs,
      ttfbMs: httpResult.ttfbMs,
      serverHeader: headers.get("server") || undefined,
      poweredBy: headers.get("x-powered-by") || undefined,
      contentType: headers.get("content-type") || undefined,
      isUp: res.status >= 200 && res.status < 400,
    };
    const responseGr = gradeResponse(responseResult);

    // Security headers
    const securityHeaders: SecurityHeadersResult = {
      strictTransportSecurity: headers.get("strict-transport-security") || undefined,
      contentSecurityPolicy: headers.get("content-security-policy") || undefined,
      xFrameOptions: headers.get("x-frame-options") || undefined,
      xContentTypeOptions: headers.get("x-content-type-options") || undefined,
      referrerPolicy: headers.get("referrer-policy") || undefined,
      permissionsPolicy: headers.get("permissions-policy") || undefined,
    };
    const securityGr = gradeSecurityHeaders(securityHeaders, finalIsHttps);

    // Read body for content analysis
    let bodyText = "";
    try {
      bodyText = await res.text();
    } catch { /* empty */ }

    // Content analysis
    const contentResult = analyzeContent(bodyText);
    const contentGr = gradeContent(contentResult);

    // Performance
    const contentLengthHeader = headers.get("content-length");
    const contentSize = contentLengthHeader ? parseInt(contentLengthHeader, 10) : bodyText.length;
    const contentEncoding = headers.get("content-encoding") || undefined;
    const performanceResult: PerformanceResult = {
      totalTimeMs: httpResult.totalTimeMs,
      contentSize,
      contentEncoding,
      compressed: !!contentEncoding && ["gzip", "br", "deflate", "zstd"].includes(contentEncoding),
      httpVersion: undefined, // Not available from fetch API
    };
    const performanceGr = gradePerformance(performanceResult);

    // Overall grade
    const allGrades = [dnsGrade, redirectGrade, responseGr, performanceGr, securityGr, contentGr];
    if (sslGrade) allGrades.push(sslGrade);
    const { grade: overallGrade, score: overallScore } = computeOverallGrade(allGrades, responseResult.isUp);

    const result: UptimeCheckResult = {
      url: targetUrl,
      checkedAt: new Date().toISOString(),
      overallGrade,
      overallScore,
      isUp: responseResult.isUp,
      dns: dnsResult,
      dnsGrade,
      ssl: sslResult,
      sslGrade,
      redirects,
      redirectGrade,
      response: responseResult,
      responseGrade: responseGr,
      performance: performanceResult,
      performanceGrade: performanceGr,
      securityHeaders,
      securityGrade: securityGr,
      content: contentResult,
      contentGrade: contentGr,
    };

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: `Check failed: ${error instanceof Error ? error.message : "Unknown error"}` },
      { status: 500 }
    );
  }
}
