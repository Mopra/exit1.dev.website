// What a certificate tells us and whether a browser would accept it. No
// network in here: the routes do the handshake and pass in what they got.
// Shared by the SSL checker and the uptime checker, so they never disagree.
import { X509Certificate } from "crypto";
import { checkServerIdentity, type DetailedPeerCertificate } from "tls";

const DAY_MS = 24 * 60 * 60 * 1000;

export type KeyLevel = "strong" | "weak" | "broken";

export interface KeyInfo {
  /** Node's name for the key type: "rsa", "ec", "ed25519" and so on. */
  type?: string;
  bits?: number;
  curve?: string;
}

/**
 * An elliptic curve key is far stronger per bit than an RSA key: 256-bit EC
 * is about as strong as 3072-bit RSA, so each kind has its own limits.
 */
export function judgeKey(key: KeyInfo): { level: KeyLevel; text: string } | undefined {
  const type = (key.type ?? (key.curve ? "ec" : "rsa")).toLowerCase();
  if (type === "ed25519" || type === "ed448") {
    return { level: "strong", text: `${type === "ed448" ? "Ed448" : "Ed25519"} key, strong` };
  }
  const bits = key.bits;
  if (!bits) return undefined;
  if (type === "ec") {
    if (bits >= 384) return { level: "strong", text: `${bits}-bit ECDSA key, excellent` };
    if (bits >= 256) return { level: "strong", text: `${bits}-bit ECDSA key, strong` };
    if (bits >= 224) return { level: "strong", text: `${bits}-bit ECDSA key, good` };
    if (bits >= 160) return { level: "weak", text: `${bits}-bit ECDSA key, weak, use 256 bits` };
    return { level: "broken", text: `${bits}-bit ECDSA key, critically weak, use 256 bits` };
  }
  const name = type.startsWith("rsa") ? "RSA" : type.toUpperCase();
  if (bits >= 4096) return { level: "strong", text: `${bits}-bit ${name} key, excellent` };
  if (bits >= 2048) return { level: "strong", text: `${bits}-bit ${name} key, good` };
  if (bits >= 1024) return { level: "weak", text: `${bits}-bit ${name} key, weak, use 2048 bits or more` };
  return { level: "broken", text: `${bits}-bit ${name} key, critically weak, use 2048 bits or more` };
}

export type CertificateProblemCode =
  | "expired"
  | "not_yet_valid"
  | "wrong_host"
  | "self_signed"
  | "untrusted_root"
  | "incomplete_chain"
  | "chain_date"
  | "untrusted";

export interface CertificateProblem {
  code: CertificateProblemCode;
  message: string;
}

const days = (n: number) => `${n} day${n === 1 ? "" : "s"}`;

/**
 * Does the certificate cover this host, as a browser sees it? A wildcard
 * covers exactly one label and never the bare domain. Browsers ignore the
 * Common Name, so a certificate without alternative names covers nothing.
 */
export function coversHost(
  hostname: string,
  cert: Pick<DetailedPeerCertificate, "subject" | "subjectaltname">,
): boolean {
  if (!cert.subjectaltname) return false;
  const host = hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "");
  return checkServerIdentity(host, cert as DetailedPeerCertificate) === undefined;
}

/** The part of the verdict that comes from OpenSSL's check of the chain. */
function chainProblem(
  authError: string | undefined,
  selfSigned: boolean,
  datesOk: boolean,
): CertificateProblem | undefined {
  if (!authError || authError === "ERR_TLS_CERT_ALTNAME_INVALID") return undefined;
  // OpenSSL names only the first thing it finds, so a self-signed certificate
  // that has also expired can come back as "expired" alone.
  if (selfSigned) {
    return { code: "self_signed", message: "The certificate is self-signed, so browsers do not trust it" };
  }
  switch (authError) {
    case "CERT_HAS_EXPIRED":
    case "CERT_NOT_YET_VALID":
      // Its own dates are judged separately. Left over: another one in the chain.
      return datesOk
        ? { code: "chain_date", message: "Another certificate in the chain has expired or is not valid yet" }
        : undefined;
    case "SELF_SIGNED_CERT_IN_CHAIN":
      return { code: "untrusted_root", message: "The chain ends in a root that browsers do not trust" };
    case "UNABLE_TO_VERIFY_LEAF_SIGNATURE":
    case "UNABLE_TO_GET_ISSUER_CERT":
    case "UNABLE_TO_GET_ISSUER_CERT_LOCALLY":
      return {
        code: "incomplete_chain",
        message:
          "The certificate chain is incomplete: the server does not send the intermediate certificate, or the issuer is not a public one",
      };
    default:
      return { code: "untrusted", message: `The certificate is not trusted (${authError})` };
  }
}

export interface CertificateReport {
  /** True only when a browser would open the site without a warning. */
  valid: boolean;
  problems: CertificateProblem[];
  /** The chain leads to a trusted root and is in date, whatever host was asked for. */
  chainTrusted: boolean;
  hostnameMatch: boolean;
  selfSigned: boolean;
  daysUntilExpiry: number;
  key: KeyInfo;
  signatureAlgorithm?: string;
}

/** Key type and signature algorithm are not in Node's plain certificate object. */
function readRaw(raw: Buffer | undefined): { type?: string; signatureAlgorithm?: string } {
  if (!raw) return {};
  try {
    const x509 = new X509Certificate(raw);
    return {
      type: x509.publicKey.asymmetricKeyType,
      // Only in newer Node versions. Without it the row is left out.
      signatureAlgorithm: (x509 as unknown as { signatureAlgorithm?: string }).signatureAlgorithm,
    };
  } catch {
    return {};
  }
}

export function inspectCertificate(
  cert: DetailedPeerCertificate,
  context: { hostname: string; authError?: string; now: number },
): CertificateReport {
  const { hostname, authError, now } = context;
  const from = new Date(cert.valid_from).getTime();
  const to = new Date(cert.valid_to).getTime();
  const problems: CertificateProblem[] = [];

  if (now > to) {
    const ago = Math.floor((now - to) / DAY_MS);
    problems.push({
      code: "expired",
      message: ago === 0 ? "The certificate expired today" : `The certificate expired ${days(ago)} ago`,
    });
  } else if (now < from) {
    const ahead = Math.ceil((from - now) / DAY_MS);
    problems.push({
      code: "not_yet_valid",
      message: `The certificate is not valid yet, it starts in ${days(ahead)}`,
    });
  }
  const datesOk = problems.length === 0;

  const hostnameMatch = coversHost(hostname, cert);
  if (!hostnameMatch) {
    problems.push({ code: "wrong_host", message: `The certificate does not cover ${hostname}` });
  }

  const selfSigned = isSelfIssued(cert);
  const chain = chainProblem(authError, selfSigned, datesOk);
  if (chain) problems.push(chain);

  const raw = readRaw(cert.raw);
  return {
    valid: problems.length === 0,
    problems,
    chainTrusted: datesOk && !chain,
    hostnameMatch,
    selfSigned,
    daysUntilExpiry: Math.ceil((to - now) / DAY_MS),
    key: { type: raw.type, bits: cert.bits, curve: cert.asn1Curve },
    signatureAlgorithm: raw.signatureAlgorithm,
  };
}

/** Issuer and subject are the same name: a root, or a self-signed certificate. */
export function isSelfIssued(cert: Pick<DetailedPeerCertificate, "issuer" | "subject">): boolean {
  if (!cert.issuer || !cert.subject) return false;
  return JSON.stringify(cert.issuer) === JSON.stringify(cert.subject);
}
