import * as https from "https";
import { isIP } from "net";
import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/rateLimit";
import {
  blockedPeerError,
  guardedLookup,
  guardedTlsConnect,
  isBlockedAddressError,
  resolvePublicAddress,
} from "@/lib/ssrfGuard";
import { inspectCertificate, isSelfIssued, judgeKey, type CertificateProblemCode, type KeyInfo, type KeyLevel } from "./certificate";
import { gradeSsl } from "./grade";
import { connectErrorText } from "../uptime-check/connectError";

export const maxDuration = 30;

interface ChainCert {
  subject: string;
  issuer: string;
  validFrom: string;
  validTo: string;
  isSelfSigned: boolean;
}

interface SSLResult {
  /** A browser would open the site without a certificate warning. */
  valid: boolean;
  /** Why not. Empty when valid, or when no certificate was read at all. */
  problems?: { code: CertificateProblemCode; message: string }[];
  issuer?: string;
  subject?: string;
  validFrom?: string;
  validTo?: string;
  daysUntilExpiry?: number;
  protocol?: string;
  serialNumber?: string;
  fingerprint?: string;
  keySize?: number;
  keyType?: string;
  keyCurve?: string;
  keyLevel?: KeyLevel;
  signatureAlgorithm?: string;
  altNames?: string[];
  grade?: string;
  gradeReasons?: string[];
  error?: string;
  cipherSuite?: string;
  cipherVersion?: string;
  /** The chain is in date and leads to a trusted root. Says nothing about the host name. */
  browserTrusted?: boolean;
  browserTrustedReason?: string;
  chain?: ChainCert[];
  hsts?: boolean;
  hstsMaxAge?: number;
  hstsIncludeSubdomains?: boolean;
  hstsPreload?: boolean;
  certType?: string; // DV, OV, EV
  hostnameMatch?: boolean;
}

function detectCertType(issuerOrg: string, subject: Record<string, string> | undefined): string {
  // EV certs typically have serialNumber and businessCategory in subject,
  // and the issuer org often contains "Extended Validation"
  const issuerLower = (issuerOrg || "").toLowerCase();
  const subjectO = (subject as Record<string, string | undefined>)?.O || "";
  const subjectSerialNumber = (subject as Record<string, string | undefined>)?.serialNumber || "";

  if (
    issuerLower.includes("extended validation") ||
    issuerLower.includes(" ev ") ||
    subjectSerialNumber
  ) {
    return "EV";
  }

  // OV certs have an Organization (O) field in the subject
  if (subjectO && subjectO.length > 0) {
    return "OV";
  }

  // DV certs have no organization info
  return "DV";
}

const KEY_TYPE_NAMES: Record<string, string> = {
  rsa: "RSA",
  ec: "ECDSA",
  ed25519: "Ed25519",
  ed448: "Ed448",
};

interface HstsResult {
  /** Undefined when the site gave no usable answer, for example a bad certificate. */
  hsts?: boolean;
  maxAge?: number;
  includeSubdomains?: boolean;
  preload?: boolean;
}

function checkHSTS(hostname: string): Promise<HstsResult> {
  return new Promise((resolve) => {
    const timeout = setTimeout(() => {
      resolve({});
    }, 5000);

    const req = https.request(
      {
        hostname,
        port: 443,
        path: "/",
        method: "HEAD",
        timeout: 5000,
        headers: { "User-Agent": "exit1-ssl-checker/1.0" },
        // SSRF guard: the socket connects to what this lookup returns.
        lookup: guardedLookup,
        agent: false,
      },
      (res) => {
        clearTimeout(timeout);
        if (blockedPeerError(hostname, res.socket?.remoteAddress)) {
          req.destroy();
          resolve({});
          return;
        }
        const hstsHeader = res.headers["strict-transport-security"];
        if (!hstsHeader) {
          resolve({ hsts: false });
          return;
        }
        const maxAgeMatch = hstsHeader.match(/max-age=(\d+)/i);
        const maxAge = maxAgeMatch ? parseInt(maxAgeMatch[1], 10) : undefined;
        resolve({
          // max-age=0 is how a site switches HSTS off.
          hsts: maxAge !== 0,
          maxAge,
          includeSubdomains: /includesubdomains/i.test(hstsHeader),
          preload: /preload/i.test(hstsHeader),
        });
      }
    );

    req.on("error", () => {
      clearTimeout(timeout);
      resolve({});
    });

    req.on("timeout", () => {
      clearTimeout(timeout);
      req.destroy();
      resolve({});
    });

    req.end();
  });
}

function checkSSL(hostname: string): Promise<SSLResult & { hostname: string; key?: KeyInfo }> {
  return new Promise((resolve) => {
    const socket = guardedTlsConnect(
      {
        host: hostname,
        port: 443,
        // SNI takes names only, never an IP address.
        servername: isIP(hostname) ? undefined : hostname,
        rejectUnauthorized: false,
        timeout: 10000,
      },
      () => {
        const cert = socket.getPeerCertificate(true); // true = include full chain
        const authError = socket.authorizationError ? String(socket.authorizationError) : undefined;

        if (!cert || Object.keys(cert).length === 0) {
          socket.destroy();
          resolve({ hostname, valid: false, error: "No certificate received" });
          return;
        }

        const report = inspectCertificate(cert, { hostname, authError, now: Date.now() });

        const altNames = cert.subjectaltname
          ? cert.subjectaltname.split(", ").map((s: string) => s.replace(/^(DNS|IP Address):/, ""))
          : undefined;

        const protocol = socket.getProtocol() || undefined;

        // Get cipher suite
        const cipherInfo = socket.getCipher();
        const cipherSuite = cipherInfo?.name || undefined;
        const cipherVersion = cipherInfo?.version || undefined;

        // Build certificate chain
        const chain: ChainCert[] = [];
        let current = cert;
        const seen = new Set<string>();
        while (current) {
          const fingerprint = current.fingerprint256 || current.serialNumber || "";
          if (seen.has(fingerprint)) break;
          seen.add(fingerprint);

          const subjectCN = current.subject?.CN || current.subject?.O || "Unknown";
          const issuerCN = current.issuer?.CN || current.issuer?.O || "Unknown";
          const isSelfSigned = isSelfIssued(current);

          chain.push({
            subject: subjectCN,
            issuer: issuerCN,
            validFrom: new Date(current.valid_from).toISOString(),
            validTo: new Date(current.valid_to).toISOString(),
            isSelfSigned,
          });

          if (isSelfSigned) break; // Root cert, stop traversing
          current = (current as unknown as { issuerCertificate?: typeof cert }).issuerCertificate as typeof cert;
          if (!current || Object.keys(current).length === 0) break;
        }

        // Detect cert type. Nobody validated a certificate that no known
        // authority issued, whatever organization it names.
        const noAuthority = report.problems.some(
          (p) => p.code === "self_signed" || p.code === "untrusted_root"
        );
        const certType = noAuthority
          ? undefined
          : detectCertType(
              cert.issuer?.O || "",
              cert.subject as unknown as Record<string, string>
            );

        socket.destroy();

        const result: SSLResult = {
          valid: report.valid,
          problems: report.problems,
          issuer: cert.issuer?.CN || cert.issuer?.O || "Unknown",
          subject: cert.subject?.CN || cert.subject?.O || hostname,
          validFrom: new Date(cert.valid_from).toISOString(),
          validTo: new Date(cert.valid_to).toISOString(),
          daysUntilExpiry: report.daysUntilExpiry,
          protocol,
          serialNumber: cert.serialNumber || undefined,
          fingerprint: cert.fingerprint256 || cert.fingerprint || undefined,
          keySize: report.key.bits || undefined,
          keyType: report.key.type && (KEY_TYPE_NAMES[report.key.type] ?? report.key.type.toUpperCase()),
          keyCurve: report.key.curve,
          keyLevel: judgeKey(report.key)?.level,
          signatureAlgorithm: report.signatureAlgorithm,
          altNames,
          hostnameMatch: report.hostnameMatch,
          cipherSuite,
          cipherVersion,
          browserTrusted: report.chainTrusted,
          browserTrustedReason: report.chainTrusted
            ? undefined
            : report.problems.find((p) => p.code !== "wrong_host")?.message,
          chain,
          certType,
          error: report.problems.map((p) => p.message).join(". ") || undefined,
        };

        resolve({ hostname, key: report.key, ...result });
      }
    );

    socket.on("error", (error) => {
      socket.destroy();
      resolve({
        hostname,
        valid: false,
        error: `SSL connection failed: ${connectErrorText(error)}`,
      });
    });

    socket.on("timeout", () => {
      socket.destroy();
      resolve({
        hostname,
        valid: false,
        error: "SSL connection timeout",
      });
    });
  });
}

export async function POST(request: NextRequest) {
  const limited = rateLimit(request, "ssl-check", { limit: 10 });
  if (limited) return limited;

  try {
    const { url } = await request.json();

    if (!url || typeof url !== "string") {
      return NextResponse.json(
        { error: "URL is required" },
        { status: 400 }
      );
    }

    // Extract hostname from URL
    let hostname: string;
    try {
      // Through URL, so a name such as münchen.de becomes the form that is in
      // the certificate. The port is dropped: this tool always reads 443.
      const typed = url.trim();
      const name = new URL(/^https?:\/\//i.test(typed) ? typed : `https://${typed}`).hostname.replace(/^\[|\]$/g, "");
      if (name.length < 3 || !(name.includes(".") || isIP(name))) {
        return NextResponse.json(
          { error: "Invalid domain" },
          { status: 400 }
        );
      }
      hostname = name;
    } catch {
      return NextResponse.json(
        { error: "Invalid URL format" },
        { status: 400 }
      );
    }

    // SSRF: refuse private and local targets before connecting anywhere. The
    // two probes below also resolve through the guard, so a second, different
    // DNS answer cannot get past this.
    try {
      await resolvePublicAddress(hostname);
    } catch (err) {
      if (isBlockedAddressError(err)) {
        return NextResponse.json({ error: "Cannot check private/internal addresses" }, { status: 400 });
      }
      // Any other lookup failure: let the probes report it as before.
    }

    // Run SSL check and HSTS check in parallel
    const [{ key, ...sslResult }, hstsResult] = await Promise.all([
      checkSSL(hostname),
      checkHSTS(hostname),
    ]);

    // Merge HSTS data into result
    sslResult.hsts = hstsResult.hsts;
    sslResult.hstsMaxAge = hstsResult.maxAge;
    sslResult.hstsIncludeSubdomains = hstsResult.includeSubdomains;
    sslResult.hstsPreload = hstsResult.preload;

    const { grade, reasons } = gradeSsl({
      valid: sslResult.valid,
      problems: sslResult.problems?.map((p) => p.message) ?? (sslResult.error ? [sslResult.error] : []),
      protocol: sslResult.protocol,
      cipherSuite: sslResult.cipherSuite,
      key,
      signatureAlgorithm: sslResult.signatureAlgorithm,
      hsts: sslResult.hsts,
      hstsStrong:
        !!sslResult.hstsPreload && !!sslResult.hstsIncludeSubdomains && (sslResult.hstsMaxAge ?? 0) >= 31536000,
      daysUntilExpiry: sslResult.daysUntilExpiry,
    });
    sslResult.grade = grade;
    sslResult.gradeReasons = reasons;

    return NextResponse.json(sslResult);
  } catch (error) {
    return NextResponse.json(
      {
        error: `Check failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      },
      { status: 500 }
    );
  }
}
