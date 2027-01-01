// Why a connection failed, in words a visitor understands. Used by the free
// tools. Node's own message is empty when several addresses were tried, and
// full of advice for Node developers when a certificate is bad.
const MESSAGES: Record<string, string> = {
  ECONNREFUSED: "Connection refused, nothing listens on that port",
  ECONNRESET: "The server closed the connection",
  ETIMEDOUT: "No answer, the connection timed out",
  ENOTFOUND: "The name does not resolve",
  EAI_AGAIN: "The name lookup failed, try again",
  ENETUNREACH: "Our server has no route to that address",
  EHOSTUNREACH: "No route to the host",
  CERT_HAS_EXPIRED: "The certificate has expired",
  CERT_NOT_YET_VALID: "The certificate is not valid yet",
  DEPTH_ZERO_SELF_SIGNED_CERT: "The certificate is self-signed",
  SELF_SIGNED_CERT_IN_CHAIN: "The certificate chain ends in a root that browsers do not trust",
  UNABLE_TO_VERIFY_LEAF_SIGNATURE: "The certificate chain is incomplete",
  UNABLE_TO_GET_ISSUER_CERT: "The certificate chain is incomplete",
  UNABLE_TO_GET_ISSUER_CERT_LOCALLY: "The certificate chain is incomplete",
  ERR_TLS_CERT_ALTNAME_INVALID: "The certificate does not cover this host name",
};

export function connectErrorText(err: unknown): string {
  const code = (err as { code?: unknown } | null)?.code;
  if (typeof code === "string" && MESSAGES[code]) return MESSAGES[code];
  if (err instanceof Error && err.message) return err.message;
  return typeof code === "string" ? `Connection failed (${code})` : "Connection failed";
}
