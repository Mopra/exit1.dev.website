// Client site checker: from what the visitor typed to a clean list of hosts.
// Pure, and safe for the browser: no Node modules, no network.

/** Most sites one run may check. */
export const MAX_SITES = 30;

/** Lowercase for A to Z only, so every position in the text stays the same. */
export function lowerAscii(text: string): string {
  return text.replace(/[A-Z]+/g, (letters) => letters.toLowerCase());
}

export interface ParsedAddresses {
  /** Host names, lowercase and punycoded, without duplicates. */
  hosts: string[];
  /** Things that looked like an address but cannot be checked. */
  rejected: string[];
}

const HOST_RE = /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:xn--[a-z0-9-]{2,59}|[a-z]{2,63})$/;

export function withoutWww(host: string): string {
  return host.replace(/^www\./, "");
}

/** http or https on its own port. Everything else is refused, also on a redirect. */
export function isWebPort(url: URL): boolean {
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  // new URL() drops the port when it is the default one for the scheme.
  return url.port === "" || url.port === "80" || url.port === "443";
}

/** Read one address as a URL, or null when it is not a public web address by name. */
export function readAddress(raw: string): URL | null {
  const text = raw.trim();
  if (!text || text.length > 2000 || /\s/.test(text)) return null;
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  if (!isWebPort(url) || url.username || url.password) return null;
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  // A name, never an IP address: the last part of a name is letters.
  if (!HOST_RE.test(host)) return null;
  url.hostname = host;
  return url;
}

/**
 * Split pasted text into hosts. Takes one address per line, or commas, tabs
 * and semicolons between them. Names next to the address ("site.com, My
 * client") have no dot and are passed over.
 */
export function parseAddresses(text: string): ParsedAddresses {
  const hosts: string[] = [];
  const rejected: string[] = [];
  const seen = new Set<string>();
  for (const token of text.slice(0, 50_000).split(/[\s,;|]+/)) {
    const word = token.replace(/^["'<([]+|["'>)\].]+$/g, "");
    if (!word.includes(".")) continue;
    const url = readAddress(word);
    if (!url) {
      if (rejected.length < 50) rejected.push(word.slice(0, 80));
      continue;
    }
    const key = withoutWww(url.hostname);
    if (seen.has(key)) continue;
    seen.add(key);
    hosts.push(url.hostname);
  }
  return { hosts, rejected };
}

/** The field holds one address: a page to read links from. More: a list to check. */
export function readField(text: string): { kind: "page"; url: string } | { kind: "list"; hosts: string[]; rejected: string[] } | { kind: "nothing" } {
  const parsed = parseAddresses(text);
  if (parsed.hosts.length === 0) return { kind: "nothing" };
  if (parsed.hosts.length === 1 && parsed.rejected.length === 0) {
    const words = text.trim().split(/[\s,;|]+/).filter((w) => w.includes("."));
    // The same site twice is still one site, but not one page: check it.
    if (words.length === 1) {
      const url = readAddress(words[0].replace(/^["'<([]+|["'>)\].]+$/g, ""));
      if (url) return { kind: "page", url: url.href };
    }
  }
  return { kind: "list", ...parsed };
}
