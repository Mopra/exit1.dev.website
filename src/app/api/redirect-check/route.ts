import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/rateLimit";
import { createDeadline, guardedFetch, isBlockedAddressError, resolvePublicAddress } from "@/lib/ssrfGuard";
import { connectErrorText } from "../uptime-check/connectError";

export const maxDuration = 30;
// One budget for the whole chain, however many hops it has.
const TOTAL_BUDGET_MS = 20000;

interface RedirectHop {
  url: string;
  statusCode: number;
  statusText: string;
  location: string | null;
  responseTimeMs: number;
  server?: string;
  headers: Record<string, string>;
}

interface RedirectCheckResult {
  inputUrl: string;
  finalUrl: string;
  totalHops: number;
  totalTimeMs: number;
  isRedirect: boolean;
  finalStatusCode: number;
  finalStatusText: string;
  chain: RedirectHop[];
  error?: string;
}

async function resolveAndValidateHost(hostname: string): Promise<void> {
  // Up-front check for a clear error message. The connection itself is
  // guarded again inside guardedFetch, on the address it really dials.
  try {
    await resolvePublicAddress(hostname);
  } catch (err) {
    if (isBlockedAddressError(err)) throw new Error("Cannot check private/internal addresses");
    throw new Error(`DNS resolution failed for ${hostname}`);
  }
}

function extractAllHeaders(headers: Headers): Record<string, string> {
  const result: Record<string, string> = {};
  headers.forEach((value, key) => {
    result[key] = value;
  });
  return result;
}

export async function POST(request: NextRequest) {
  const limited = rateLimit(request, "redirect-check", { limit: 10 });
  if (limited) return limited;

  try {
    const body = await request.json();
    const { url } = body;

    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    // Normalize URL
    let targetUrl = url.trim();
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//i.test(targetUrl)) {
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

    // SSRF: resolve and block private IPs for the initial URL
    try {
      await resolveAndValidateHost(parsed.hostname);
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "DNS resolution failed" },
        { status: 400 }
      );
    }

    const chain: RedirectHop[] = [];
    const visitedUrls = new Set<string>();
    let currentUrl = targetUrl;
    const maxRedirects = 10;
    const overallStart = performance.now();
    const deadline = createDeadline(TOTAL_BUDGET_MS);

    for (let i = 0; i <= maxRedirects; i++) {
      // SSRF check for each hop (redirects could point to internal IPs)
      if (i > 0) {
        try {
          const hopParsed = new URL(currentUrl);
          if (!["http:", "https:"].includes(hopParsed.protocol)) {
            const totalTimeMs = Math.round(performance.now() - overallStart);
            const result: RedirectCheckResult = {
              inputUrl: targetUrl,
              finalUrl: currentUrl,
              totalHops: chain.length,
              totalTimeMs,
              isRedirect: chain.length > 0,
              finalStatusCode: 0,
              finalStatusText: "Invalid Protocol",
              chain,
              error: `Redirect pointed to non-HTTP(S) URL: ${currentUrl}`,
            };
            return NextResponse.json(result);
          }
          await resolveAndValidateHost(hopParsed.hostname);
        } catch (err) {
          const totalTimeMs = Math.round(performance.now() - overallStart);
          const result: RedirectCheckResult = {
            inputUrl: targetUrl,
            finalUrl: currentUrl,
            totalHops: chain.length,
            totalTimeMs,
            isRedirect: chain.length > 0,
            finalStatusCode: 0,
            finalStatusText: "Blocked",
            chain,
            error: err instanceof Error ? err.message : "Redirect target blocked",
          };
          return NextResponse.json(result);
        }
      }

      const hopStart = performance.now();

      try {
        const res = await guardedFetch(currentUrl, {
          method: "GET",
          timeoutMs: 10000,
          deadline,
          maxBodyBytes: 16 * 1024,
          headers: {
            "User-Agent": "exit1.dev Redirect Checker/1.0",
            Accept: "*/*",
          },
        });

        const hopTimeMs = Math.round(performance.now() - hopStart);
        const responseHeaders = extractAllHeaders(res.headers);
        const location = res.headers.get("location");
        const server = res.headers.get("server") || undefined;

        const hop: RedirectHop = {
          url: currentUrl,
          statusCode: res.status,
          statusText: res.statusText,
          location,
          responseTimeMs: hopTimeMs,
          server,
          headers: responseHeaders,
        };

        // If it's a redirect with a location header, continue following
        if (res.status >= 300 && res.status < 400 && location) {
          chain.push(hop);
          const nextUrl = new URL(location, currentUrl).href;

          // Detect redirect loops, a page that points at itself included
          visitedUrls.add(currentUrl);
          if (visitedUrls.has(nextUrl)) {
            const totalTimeMs = Math.round(performance.now() - overallStart);
            return NextResponse.json({
              inputUrl: targetUrl,
              finalUrl: nextUrl,
              totalHops: chain.length,
              totalTimeMs,
              isRedirect: true,
              finalStatusCode: res.status,
              finalStatusText: res.statusText,
              chain,
              error: `Redirect loop detected: ${nextUrl} was already visited`,
            } satisfies RedirectCheckResult);
          }

          currentUrl = nextUrl;
          continue;
        }

        // Final response (non-redirect or no location header)
        chain.push(hop);
        const totalTimeMs = Math.round(performance.now() - overallStart);

        const result: RedirectCheckResult = {
          inputUrl: targetUrl,
          finalUrl: currentUrl,
          totalHops: chain.length - 1, // Don't count the final response
          totalTimeMs,
          isRedirect: chain.length > 1,
          finalStatusCode: res.status,
          finalStatusText: res.statusText,
          chain,
        };

        return NextResponse.json(result);
      } catch (err) {
        const totalTimeMs = Math.round(performance.now() - overallStart);

        const isTimeout = err instanceof Error && err.name === "AbortError";
        const result: RedirectCheckResult = {
          inputUrl: targetUrl,
          finalUrl: currentUrl,
          totalHops: chain.length,
          totalTimeMs,
          isRedirect: chain.length > 0,
          finalStatusCode: 0,
          finalStatusText: isTimeout ? "Timeout" : "Connection Failed",
          chain,
          error: isTimeout
            ? "Request timed out"
            : isBlockedAddressError(err)
              ? "Cannot check private/internal addresses"
              : connectErrorText(err),
        };

        return NextResponse.json(result);
      }
    }

    // Too many redirects
    const totalTimeMs = Math.round(performance.now() - overallStart);
    const result: RedirectCheckResult = {
      inputUrl: targetUrl,
      finalUrl: currentUrl,
      totalHops: chain.length,
      totalTimeMs,
      isRedirect: true,
      finalStatusCode: 0,
      finalStatusText: "Too Many Redirects",
      chain,
      error: "Too many redirects (exceeded 10)",
    };

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: `Check failed: ${error instanceof Error ? error.message : "Unknown error"}` },
      { status: 500 }
    );
  }
}
