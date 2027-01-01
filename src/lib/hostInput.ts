import { getDomain } from "tldts";

// What a visitor typed into a DNS tool, as a host name. Pure.

/** The host in a domain, a full URL or an email address. Null when there is none. */
export function readHost(input: string): string | null {
  const text = input.trim().toLowerCase();
  let host: string;
  try {
    host = new URL(text.includes("://") ? text : `https://${text}`).hostname.replace(/\.$/, "");
  } catch {
    return null;
  }
  if (!host.includes(".") || host.length > 253) return null;
  return /^[a-z0-9_]([a-z0-9._-]*[a-z0-9])?$/.test(host) ? host : null;
}

/** The name somebody registered: example.com.tr for shop.example.com.tr. Null for an ending or an IP address. */
export function registeredName(host: string): string | null {
  return getDomain(host);
}

/**
 * The name to ask about when the question is about the domain and not about
 * one host: a pasted https://www.example.com means example.com.
 */
export function withoutWebName(host: string): string {
  return host.startsWith("www.") ? (registeredName(host) ?? host) : host;
}

/** Names above a host, up to the registered one: where DMARC and CAA rules are inherited from. */
export function parentNames(host: string): string[] {
  const registered = registeredName(host);
  const parents: string[] = [];
  let name = host;
  while (registered && name !== registered && parents.length < 5) {
    name = name.slice(name.indexOf(".") + 1);
    parents.push(name);
  }
  // A very deep name: the registered one is the one that matters.
  if (registered && name !== registered) parents.push(registered);
  return parents;
}
