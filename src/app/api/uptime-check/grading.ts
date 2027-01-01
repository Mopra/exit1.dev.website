// How the uptime checker turns what it measured into grades. Pure: no network.
import { judgeKey, type CertificateReport } from "../ssl-check/certificate.ts";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export interface RedirectHop {
  url: string;
  statusCode: number;
}

export interface DnsResult {
  resolved: boolean;
  ip?: string;
  resolutionTimeMs: number;
  hasIPv6?: boolean;
  error?: string;
}

export interface SslResult {
  valid: boolean;
  issuer?: string;
  subject?: string;
  protocol?: string;
  cipherSuite?: string;
  keySize?: number;
  /** Strong enough for its type: 256 bits is strong for ECDSA and far too little for RSA. */
  keyStrong?: boolean;
  expiresAt?: string;
  daysUntilExpiry?: number;
  selfSigned?: boolean;
  error?: string;
}

export interface RedirectResult {
  chain: RedirectHop[];
  finalUrl: string;
  httpToHttps: boolean;
  count: number;
}

export interface ResponseResult {
  statusCode: number;
  statusText: string;
  responseTimeMs: number;
  ttfbMs: number;
  serverHeader?: string;
  poweredBy?: string;
  contentType?: string;
  isUp: boolean;
  error?: string;
}

export interface PerformanceResult {
  totalTimeMs: number;
  contentSize?: number;
  contentEncoding?: string;
  compressed: boolean;
  httpVersion?: string;
}

export interface SecurityHeadersResult {
  strictTransportSecurity?: string;
  contentSecurityPolicy?: string;
  xFrameOptions?: string;
  xContentTypeOptions?: string;
  referrerPolicy?: string;
  permissionsPolicy?: string;
}

export interface ContentResult {
  hasTitle: boolean;
  title?: string;
  hasMetaDescription: boolean;
  metaDescription?: string;
  hasFavicon: boolean;
  contentLength: number;
  isErrorPage: boolean;
}

export interface CategoryGrade {
  grade: string;
  score: number;
  reasons: string[];
}

/* ------------------------------------------------------------------ */
/*  Grade helpers                                                      */
/* ------------------------------------------------------------------ */

function scoreToGrade(score: number): string {
  if (score >= 95) return "A+";
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

/** Every category score stays within 0 to 100, whatever the bonuses add up to. */
export function categoryGrade(score: number, reasons: string[]): CategoryGrade {
  const clamped = Math.min(100, Math.max(0, score));
  return { grade: scoreToGrade(clamped), score: clamped, reasons };
}

// The highest score that is still an F.
const HIGHEST_F = 59;

/**
 * The average of all categories. A site that is down is always an F: good DNS
 * and a good certificate do not help a visitor who gets no page.
 */
export function computeOverallGrade(grades: CategoryGrade[], isUp: boolean): { grade: string; score: number } {
  const total = grades.reduce((sum, g) => sum + g.score, 0);
  const average = grades.length > 0 ? Math.round(total / grades.length) : 0;
  const score = isUp ? average : Math.min(average, HIGHEST_F);
  return { grade: scoreToGrade(score), score };
}

function downReason(statusCode: number): string {
  if (statusCode === 401 || statusCode === 403) {
    return `HTTP ${statusCode}, the site refused our request. It may need a login or block automated requests`;
  }
  if (statusCode === 429) return "HTTP 429, the site asked our server to slow down";
  if (statusCode >= 500) return `HTTP ${statusCode}, server error`;
  if (statusCode >= 400) return `HTTP ${statusCode}, client error`;
  return "No usable answer from the site";
}

/* ------------------------------------------------------------------ */
/*  SSL grading                                                        */
/* ------------------------------------------------------------------ */

export function gradeSsl(
  report: Pick<CertificateReport, "valid" | "problems" | "daysUntilExpiry" | "key">,
  protocol: string | undefined,
): CategoryGrade {
  // Browsers block the site, so nothing else about the connection can save it.
  if (!report.valid) {
    return categoryGrade(0, [
      "Certificate is NOT trusted, browsers show a warning",
      ...report.problems.map((p) => p.message),
    ]);
  }

  let score = 100;
  const reasons: string[] = ["Certificate chain is trusted and the name matches"];

  if (protocol === "TLSv1.3") {
    reasons.push("TLS 1.3, latest protocol, excellent");
  } else if (protocol === "TLSv1.2") {
    score -= 5;
    reasons.push("TLS 1.2, secure but not the latest");
  } else {
    score -= 30;
    reasons.push(`${protocol || "Unknown protocol"}, outdated, should upgrade`);
  }

  const left = `${report.daysUntilExpiry} day${report.daysUntilExpiry === 1 ? "" : "s"}`;
  if (report.daysUntilExpiry <= 7) {
    score -= 25;
    reasons.push(`Certificate expires in ${left}, critical`);
  } else if (report.daysUntilExpiry <= 30) {
    score -= 10;
    reasons.push(`Certificate expires in ${left}, renew soon`);
  } else {
    reasons.push(`Certificate expires in ${left}`);
  }

  const key = judgeKey(report.key);
  if (key) {
    if (key.level !== "strong") score -= 15;
    reasons.push(key.text);
  }

  return categoryGrade(score, reasons);
}

/* ------------------------------------------------------------------ */
/*  Security headers grading                                           */
/* ------------------------------------------------------------------ */

export function gradeSecurityHeaders(headers: SecurityHeadersResult, isHttps: boolean): CategoryGrade {
  let score = 100;
  const reasons: string[] = [];

  if (!isHttps) {
    score -= 30;
    reasons.push("Not using HTTPS, connection is not encrypted");
  } else {
    reasons.push("HTTPS enabled, connection is encrypted");
  }

  if (headers.strictTransportSecurity) {
    if (headers.strictTransportSecurity.includes("preload")) {
      score += 5;
      reasons.push("HSTS with preload, excellent transport security");
    } else {
      reasons.push("HSTS enabled, enforces HTTPS connections");
    }
  } else {
    score -= 15;
    reasons.push("Missing Strict-Transport-Security header");
  }

  if (headers.contentSecurityPolicy) {
    reasons.push("Content-Security-Policy present, mitigates XSS attacks");
  } else {
    score -= 20;
    reasons.push("Missing Content-Security-Policy header");
  }

  if (headers.xFrameOptions) {
    reasons.push("X-Frame-Options present, prevents clickjacking");
  } else {
    score -= 10;
    reasons.push("Missing X-Frame-Options header");
  }

  if (headers.xContentTypeOptions) {
    reasons.push("X-Content-Type-Options present, prevents MIME sniffing");
  } else {
    score -= 10;
    reasons.push("Missing X-Content-Type-Options header");
  }

  if (headers.referrerPolicy) {
    reasons.push("Referrer-Policy present, controls referrer information");
  } else {
    score -= 10;
    reasons.push("Missing Referrer-Policy header");
  }

  if (headers.permissionsPolicy) {
    reasons.push("Permissions-Policy present, restricts browser features");
  } else {
    score -= 5;
    reasons.push("Missing Permissions-Policy header");
  }

  return categoryGrade(score, reasons);
}


export function gradeContent(content: ContentResult): CategoryGrade {
  let score = 100;
  const reasons: string[] = [];

  if (content.isErrorPage) {
    score -= 40;
    reasons.push("Page appears to be an error page");
  } else {
    reasons.push("Page returns valid content");
  }

  if (content.hasTitle) {
    reasons.push(`Page has <title> tag: "${content.title!.slice(0, 60)}${content.title!.length > 60 ? "..." : ""}"`);
  } else {
    score -= 20;
    reasons.push("Missing <title> tag, bad for SEO");
  }

  if (content.hasMetaDescription) {
    reasons.push("Meta description present, good for SEO");
  } else {
    score -= 10;
    reasons.push("Missing meta description, bad for SEO");
  }

  if (content.hasFavicon) {
    reasons.push("Favicon detected");
  } else {
    score -= 5;
    reasons.push("No favicon detected");
  }

  if (content.contentLength < 500 && !content.isErrorPage) {
    score -= 10;
    reasons.push("Very small page content, may indicate issues");
  } else if (content.contentLength >= 500) {
    reasons.push(`Page content: ${(content.contentLength / 1024).toFixed(1)} KB`);
  }

  return categoryGrade(score, reasons);
}

/* ------------------------------------------------------------------ */
/*  Redirect grading                                                   */
/* ------------------------------------------------------------------ */

export function gradeRedirects(redirects: RedirectResult): CategoryGrade {
  let score = 100;
  const reasons: string[] = [];

  if (redirects.httpToHttps) {
    reasons.push("HTTP → HTTPS redirect in place, good");
  }

  if (redirects.count === 0) {
    reasons.push("Direct access without redirects");
  } else if (redirects.count === 1) {
    score -= 5;
    reasons.push(`1 redirect, minimal overhead`);
  } else if (redirects.count <= 3) {
    score -= 15;
    reasons.push(`${redirects.count} redirects, consider reducing the chain`);
  } else {
    score -= 30;
    reasons.push(`${redirects.count} redirects, excessive, will slow down page load`);
  }

  return categoryGrade(score, reasons);
}

/* ------------------------------------------------------------------ */
/*  Response grading                                                   */
/* ------------------------------------------------------------------ */

export function gradeResponse(res: ResponseResult): CategoryGrade {
  let score = 100;
  const reasons: string[] = [];

  if (!res.isUp) {
    return { grade: "F", score: 0, reasons: [res.error || downReason(res.statusCode)] };
  }

  if (res.statusCode >= 200 && res.statusCode < 300) {
    reasons.push(`HTTP ${res.statusCode}, healthy response`);
  } else if (res.statusCode >= 300 && res.statusCode < 400) {
    score -= 10;
    reasons.push(`HTTP ${res.statusCode}, redirect`);
  }

  if (res.ttfbMs <= 200) {
    reasons.push(`TTFB: ${res.ttfbMs}ms, excellent`);
  } else if (res.ttfbMs <= 500) {
    score -= 5;
    reasons.push(`TTFB: ${res.ttfbMs}ms, good`);
  } else if (res.ttfbMs <= 1000) {
    score -= 15;
    reasons.push(`TTFB: ${res.ttfbMs}ms, slow`);
  } else {
    score -= 30;
    reasons.push(`TTFB: ${res.ttfbMs}ms, very slow`);
  }

  if (res.responseTimeMs <= 500) {
    reasons.push(`Total response: ${res.responseTimeMs}ms, fast`);
  } else if (res.responseTimeMs <= 1500) {
    score -= 5;
    reasons.push(`Total response: ${res.responseTimeMs}ms, acceptable`);
  } else {
    score -= 15;
    reasons.push(`Total response: ${res.responseTimeMs}ms, slow`);
  }

  return categoryGrade(score, reasons);
}

/* ------------------------------------------------------------------ */
/*  Performance grading                                                */
/* ------------------------------------------------------------------ */

export function gradePerformance(perf: PerformanceResult): CategoryGrade {
  let score = 100;
  const reasons: string[] = [];

  if (perf.compressed) {
    reasons.push(`Compression enabled (${perf.contentEncoding}), good`);
  } else {
    score -= 15;
    reasons.push("No compression detected, enable gzip or brotli");
  }

  if (perf.contentSize !== undefined) {
    if (perf.contentSize <= 100_000) {
      reasons.push(`Content size: ${(perf.contentSize / 1024).toFixed(1)} KB, lightweight`);
    } else if (perf.contentSize <= 500_000) {
      score -= 5;
      reasons.push(`Content size: ${(perf.contentSize / 1024).toFixed(1)} KB, moderate`);
    } else {
      score -= 15;
      reasons.push(`Content size: ${(perf.contentSize / 1024).toFixed(1)} KB, heavy, consider optimizing`);
    }
  }

  if (perf.httpVersion) {
    if (perf.httpVersion.includes("2") || perf.httpVersion.includes("3")) {
      reasons.push(`HTTP/${perf.httpVersion.replace(/.*(\d)/, "$1")}, modern protocol`);
    } else {
      score -= 10;
      reasons.push("HTTP/1.1, consider upgrading to HTTP/2 or HTTP/3");
    }
  }

  if (perf.totalTimeMs <= 1000) {
    reasons.push(`Total load time: ${perf.totalTimeMs}ms, fast`);
  } else if (perf.totalTimeMs <= 3000) {
    score -= 10;
    reasons.push(`Total load time: ${perf.totalTimeMs}ms, could be faster`);
  } else {
    score -= 25;
    reasons.push(`Total load time: ${perf.totalTimeMs}ms, slow`);
  }

  return categoryGrade(score, reasons);
}
