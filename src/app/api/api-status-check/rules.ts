// Pure rules for the API status checker. No network.

/**
 * up, redirect: a good answer, straight away or after a redirect.
 * answered: a 4xx. The server is there and said no to this request.
 * down: a 5xx. error: no answer at all.
 */
export type ApiStatus = "up" | "redirect" | "answered" | "down" | "error";

export function classifyStatus(statusCode: number, redirected: boolean): ApiStatus {
  if (statusCode >= 500) return "down";
  if (statusCode >= 400) return "answered";
  if (statusCode >= 200 && statusCode < 300 && redirected) return "redirect";
  return "up";
}

/**
 * The method for the next hop, as browsers do it: 307 and 308 keep it, 303
 * turns it into GET, 301 and 302 do so for POST only.
 */
export function methodAfterRedirect(statusCode: number, method: string): string {
  if (statusCode === 303) return method === "HEAD" ? "HEAD" : "GET";
  if ((statusCode === 301 || statusCode === 302) && method === "POST") return "GET";
  return method;
}

/**
 * Many servers send CORS headers only when the request has an Origin, so we
 * send one, like a page on our own domain would.
 */
export const CHECK_ORIGIN = "https://exit1.dev";

export function requestHeaders(method: string): Record<string, string> {
  return {
    "User-Agent": "exit1.dev API Status Checker/1.0",
    Accept: "*/*",
    Origin: CHECK_ORIGIN,
    // Without this header an OPTIONS request is not a CORS preflight.
    ...(method === "OPTIONS" ? { "Access-Control-Request-Method": "GET" } : {}),
  };
}
