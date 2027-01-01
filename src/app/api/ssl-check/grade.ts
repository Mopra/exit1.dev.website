// The SSL checker's grade. Pure: takes what the route found, returns a letter.
import { judgeKey, type KeyInfo } from "./certificate.ts";

export interface SslGradeInput {
  valid: boolean;
  /** Why it is invalid, in plain words. */
  problems: string[];
  protocol?: string;
  cipherSuite?: string;
  key?: KeyInfo;
  signatureAlgorithm?: string;
  /** Undefined when the site could not be asked. */
  hsts?: boolean;
  hstsStrong?: boolean;
  daysUntilExpiry?: number;
}

export function gradeSsl(input: SslGradeInput): { grade: string; reasons: string[] } {
  // A certificate browsers reject is an F, however good the rest is.
  if (!input.valid) {
    return { grade: "F", reasons: input.problems.length > 0 ? input.problems : ["No valid certificate"] };
  }

  let score = 100;
  const reasons: string[] = ["Chain leads to a trusted root and the name matches"];

  const proto = input.protocol || "";
  if (proto === "TLSv1.3") {
    reasons.push("TLS 1.3, excellent protocol version");
  } else if (proto === "TLSv1.2") {
    score -= 5;
    reasons.push("TLS 1.2, good, but TLS 1.3 is recommended");
  } else if (proto === "TLSv1.1") {
    score -= 30;
    reasons.push("TLS 1.1, deprecated, upgrade immediately");
  } else if (proto === "TLSv1") {
    score -= 40;
    reasons.push("TLS 1.0, insecure, upgrade immediately");
  } else if (proto.startsWith("SSL")) {
    score -= 60;
    reasons.push(`${proto}, critically insecure`);
  }

  // TLS 1.3 writes AES_128_GCM, TLS 1.2 writes AES128-GCM.
  const cipher = (input.cipherSuite || "").toUpperCase();
  if (cipher) {
    if (cipher.includes("CHACHA20") || /AES_?(128|256)[_-]GCM/.test(cipher)) {
      reasons.push(`Strong cipher: ${input.cipherSuite}`);
    } else if (cipher.includes("AES")) {
      reasons.push(`Acceptable cipher: ${input.cipherSuite}`);
    } else if (cipher.includes("RC4") || cipher.includes("DES")) {
      score -= 25;
      reasons.push(`Weak cipher: ${input.cipherSuite}, upgrade immediately`);
    } else {
      reasons.push(`Cipher: ${input.cipherSuite}`);
    }
  }

  const key = input.key && judgeKey(input.key);
  if (key) {
    if (key.level === "weak") score -= 20;
    if (key.level === "broken") score -= 40;
    reasons.push(key.text);
  }

  const sig = (input.signatureAlgorithm || "").toLowerCase();
  if (/sha-?(256|384|512)|ed25519|ed448/.test(sig)) {
    reasons.push("Strong signature algorithm");
  } else if (/sha-?1/.test(sig)) {
    score -= 20;
    reasons.push("SHA-1 signature, deprecated, use SHA-256 or better");
  } else if (sig.includes("md5")) {
    score -= 40;
    reasons.push("MD5 signature, critically insecure");
  }

  if (input.hsts) {
    reasons.push(input.hstsStrong ? "HSTS enabled with preload, excellent" : "HSTS enabled");
  } else if (input.hsts === false) {
    score -= 5;
    reasons.push("HSTS not enabled, recommended for security");
  }

  if (input.daysUntilExpiry != null) {
    const left = `${input.daysUntilExpiry} day${input.daysUntilExpiry === 1 ? "" : "s"}`;
    if (input.daysUntilExpiry <= 7) {
      score -= 15;
      reasons.push(`Expires in ${left}, renew immediately`);
    } else if (input.daysUntilExpiry <= 30) {
      score -= 5;
      reasons.push(`Expires in ${left}, renew soon`);
    } else {
      reasons.push(`${left} until expiry`);
    }
  }

  let grade: string;
  if (score >= 95) grade = "A+";
  else if (score >= 90) grade = "A";
  else if (score >= 80) grade = "B";
  else if (score >= 70) grade = "C";
  else if (score >= 60) grade = "D";
  else grade = "F";

  return { grade, reasons };
}
