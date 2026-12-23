import { getDomain } from "tldts";
import { lowerAscii, readAddress, withoutWww } from "./addresses.ts";

// Client site checker: which client sites does a portfolio page link to?
// Pure: takes the HTML, never fetches.

/** Most sites offered for one page. The visitor picks up to MAX_SITES of them. */
export const MAX_FOUND = 100;
/** Most links read on one page. Real pages have a few hundred. */
const MAX_LINKS = 5000;

export interface PortfolioLinks {
  /** Hosts of other sites, in the order the page shows them. */
  sites: string[];
  /** Pages on the same site that may be the real portfolio. */
  otherPages: string[];
}

// Domains an agency links to that are not client work. A subdomain counts too,
// so "wix.com" leaves out www.wix.com but not client.wixsite.com.
const NOT_CLIENTS = new Set(
  `
  facebook.com fb.com fb.me messenger.com instagram.com threads.net threads.com twitter.com x.com t.co linkedin.com lnkd.in
  threebestrated.com loc8nearme.com thryv.com wetransfer.com
  youtube.com youtu.be youtube-nocookie.com vimeo.com tiktok.com snapchat.com pinterest.com reddit.com discord.com discord.gg
  telegram.org t.me telegram.me whatsapp.com wa.me signal.org line.me wechat.com weibo.com vk.com bsky.app mastodon.social tumblr.com
  twitch.tv flickr.com medium.com substack.com behance.net dribbble.com spotify.com soundcloud.com xing.com quora.com linktr.ee
  bit.ly tinyurl.com goo.gl g.page g.co maps.app.goo.gl
  google.com google.co.uk google.ca google.de google.dk google.com.au google.co.nz google.fr google.es google.nl google.se google.no google.ie google.co.in
  withgoogle.com googleapis.com gstatic.com googletagmanager.com google-analytics.com googleusercontent.com doubleclick.net
  openstreetmap.org mapbox.com waze.com what3words.com bing.com yahoo.com duckduckgo.com
  apple.com microsoft.com windows.com office.com live.com outlook.com aka.ms amazon.com amazon.co.uk amazon.de amzn.to
  cloudfront.net amazonaws.com azureedge.net akamaihd.net akamaized.net fastly.net jsdelivr.net unpkg.com cdnjs.com cloudflare.com
  bootstrapcdn.com jquery.com fontawesome.com typekit.net fonts.net gravatar.com wp.com imgix.net cloudinary.com ctfassets.net
  wordpress.org wordpress.com woocommerce.com elementor.com yoast.com wpengine.com kinsta.com automattic.com advancedcustomfields.com
  wix.com squarespace.com webflow.com shopify.com shopify.dev bigcommerce.com duda.co weebly.com godaddy.com ghost.org drupal.org joomla.org magento.com
  framer.com hubspot.com hsforms.com mailchimp.com list-manage.com mailchi.mp klaviyo.com activecampaign.com constantcontact.com salesforce.com zoho.com
  calendly.com cal.com typeform.com jotform.com tally.so zoom.us intercom.com zendesk.com crisp.chat tawk.to livechat.com
  github.com gitlab.com bitbucket.org npmjs.com stackoverflow.com figma.com canva.com notion.so notion.site dropbox.com slack.com trello.com atlassian.com
  stripe.com paypal.com paypal.me klarna.com buymeacoffee.com ko-fi.com patreon.com
  trustpilot.com clutch.co goodfirms.co designrush.com g2.com capterra.com yelp.com yell.com tripadvisor.com glassdoor.com feefo.com reviews.io
  sortlist.com upcity.com expertise.com awwwards.com cssdesignawards.com thefwa.com producthunt.com crunchbase.com indeed.com upwork.com fiverr.com
  w3.org schema.org ogp.me mozilla.org w3schools.com wikipedia.org creativecommons.org archive.org web.dev
  cookiebot.com cookieyes.com onetrust.com termly.io iubenda.com allaboutcookies.org aboutcookies.org youronlinechoices.com networkadvertising.org
  europa.eu ico.org.uk ftc.gov bbb.org recaptcha.net hcaptcha.com addtoany.com sharethis.com addthis.com
  exit1.dev example.com
  `
    .trim()
    .split(/\s+/),
);

function isNotAClient(host: string): boolean {
  const parts = host.split(".");
  for (let i = 0; i < parts.length - 1; i++) {
    if (NOT_CLIENTS.has(parts.slice(i).join("."))) return true;
  }
  return false;
}

const ENTITIES: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " " };

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,5});/gi, (whole, name: string) => {
    if (name[0] !== "#") return ENTITIES[name.toLowerCase()] ?? whole;
    const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });
}

/**
 * The href of every <a> (or the one <base>) in a page. Walks the text once:
 * the page comes from a stranger, so nothing here may take longer than its
 * length calls for.
 */
function* hrefsOf(html: string, tag: "a" | "base"): Generator<string> {
  const lower = lowerAscii(html);
  const opener = `<${tag}`;
  let at = 0;
  while ((at = lower.indexOf(opener, at)) !== -1) {
    const start = at + opener.length;
    at = start;
    if (!/[\s/]/.test(html[start] ?? "")) continue; // <abbr>, <article>, <aside>
    const end = html.indexOf(">", start);
    if (end === -1) return;
    at = end;
    const match = /[\s"'/]href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(html.slice(start, Math.min(end, start + 4000)));
    const href = match?.[1] ?? match?.[2] ?? match?.[3];
    if (href) yield decodeEntities(href).trim();
  }
}

function resolve(href: string, base: string): URL | null {
  try {
    return new URL(href, base);
  } catch {
    return null;
  }
}

function withoutEndSlashes(path: string): string {
  let end = path.length;
  while (end > 0 && path[end - 1] === "/") end--;
  return path.slice(0, end);
}

const PORTFOLIO_WORDS =
  /(^|[/_-])(portfolio|portfolios|our-work|work|works|projects?|clients?|customers?|case-?stud(y|ies)|cases|showcase|websites|referencer|referenzen|kunder|arbejde)([/_.-]|$)/i;

export function findClientSites(html: string, pageUrl: string): PortfolioLinks {
  const page = new URL(pageUrl);
  const ownHost = page.hostname;
  // The registered name, so blog.agency.com and agency.com are one site. For
  // names on a shared service (client.github.io) the host is the site.
  const own = getDomain(ownHost, { allowPrivateDomains: true }) ?? ownHost;

  let base = page.href;
  for (const href of hrefsOf(html, "base")) {
    base = resolve(href, page.href)?.href ?? base;
    break;
  }

  const sites: string[] = [];
  const seen = new Set<string>();
  const pages = new Set<string>();
  const thisPath = withoutEndSlashes(page.pathname);
  let read = 0;
  for (const href of hrefsOf(html, "a")) {
    if (++read > MAX_LINKS) break;
    const link = resolve(href, base);
    if (!link || (link.protocol !== "http:" && link.protocol !== "https:")) continue;
    const site = readAddress(link.href);
    if (!site) continue;
    const host = site.hostname;

    if ((getDomain(host, { allowPrivateDomains: true }) ?? host) === own) {
      if (link.pathname.length > 60) continue;
      const path = withoutEndSlashes(link.pathname);
      if (path && path !== thisPath && PORTFOLIO_WORDS.test(path)) pages.add(`${link.origin}${link.pathname}`);
      continue;
    }

    const key = withoutWww(host);
    if (seen.has(key) || isNotAClient(host)) continue;
    seen.add(key);
    if (sites.length < MAX_FOUND) sites.push(host);
  }

  // A page called portfolio first, then the shortest paths: those are the
  // overview pages, /work before /work/some-client.
  const isPortfolio = (p: string) => (/portfolio|our-work/i.test(p) ? 0 : 1);
  const otherPages = [...pages].sort((a, b) => isPortfolio(a) - isPortfolio(b) || a.length - b.length).slice(0, 3);
  return { sites, otherPages };
}

export interface SiteNames {
  /** What a visitor may type instead: with www when the address has none, and the other way round. */
  other: string | null;
  /** The registered domain, for the registry lookup. Null for names on a shared service. */
  registered: string | null;
  /** What requests are counted against. */
  group: string;
}

export function namesOf(host: string): SiteNames {
  const group = getDomain(host, { allowPrivateDomains: true }) ?? host;
  const registered = getDomain(host);
  const ownName = registered !== null && registered === group;
  let other: string | null = null;
  if (ownName && host === registered) other = `www.${registered}`;
  else if (ownName && host === `www.${registered}`) other = registered;
  return { other, registered: ownName ? registered : null, group };
}
