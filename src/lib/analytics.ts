// GA4 event helpers for the marketing site.
//
// The only conversion that matters here is "visitor clicked a CTA into the
// app". Actual account creation completes on app.exit1.dev. We model that as
// a single GA4 event, `sign_up_click`, fired by a delegated listener in
// DeferredAnalytics whenever an anchor to the app's sign-up or billing page is
// clicked (Sign In links to the app root are deliberately not counted). Mark it as
// a Key Event in the GA4 UI to turn it into a conversion.

// Set by the inline GA4 snippet in DeferredAnalytics once the tags have loaded.
declare global {
  interface Window {
    gtag: (...args: unknown[]) => void;
    dataLayer: unknown[];
  }
}

export const SIGNUP_CLICK_EVENT = "sign_up_click";

/**
 * Copied the agent setup prompt (or the MCP command).
 *
 * This is the real conversion on the /ai landing page, and it has to be tracked
 * separately because that funnel bypasses `sign_up_click` entirely: the visitor
 * pastes the prompt into their editor and the account gets created through the
 * MCP server's OAuth flow, never through a tagged link to app.exit1.dev. Without
 * this event the highest-intent visitors on that page measure as zero.
 */
export const COPY_PROMPT_EVENT = "copy_setup_prompt";

/**
 * Clicked a "Mail me your list" link (SwitchMailLink on /switch, /pricing and
 * the compare pages). It says the mail app was asked to open, not that a mail
 * was sent.
 */
export const SWITCH_MAIL_CLICK_EVENT = "switch_mail_click";

const APP_HOST = "app.exit1.dev";

/**
 * True when href is a signup or upgrade CTA into the app: a link to the app's
 * /sign-up (what buildSignupUrl builds) or /billing (buildBillingUrl). The bare
 * app root renders sign-in, so "Sign In" / "Open the app" links are not counted.
 */
export function isAppSignupUrl(href: string): boolean {
  try {
    const url = new URL(
      href,
      typeof window !== "undefined" ? window.location.origin : "https://exit1.dev",
    );
    if (url.hostname !== APP_HOST) return false;
    return url.pathname.startsWith("/sign-up") || url.pathname.startsWith("/billing");
  } catch {
    return false;
  }
}

/**
 * Pull the placement and campaign that buildSignupUrl() encodes into the CTA:
 * `ref` and `ref_c`. The old utm names are still read so a link built before
 * the switch keeps reporting.
 */
export function parseCtaParams(href: string): { campaign: string; medium: string } {
  try {
    const url = new URL(
      href,
      typeof window !== "undefined" ? window.location.origin : "https://exit1.dev",
    );
    return {
      campaign: url.searchParams.get("ref_c") || url.searchParams.get("utm_campaign") || "(unknown)",
      medium: url.searchParams.get("ref") || url.searchParams.get("utm_medium") || "(unknown)",
    };
  } catch {
    return { campaign: "(unknown)", medium: "(unknown)" };
  }
}

/**
 * Send the GA4 sign_up_click event. No-op until gtag is loaded (callers should
 * ensure the analytics tags are initialised first). `transport_type: 'beacon'`
 * lets the hit survive the navigation to the app.
 */
export function trackSignupClick({
  campaign,
  medium,
}: {
  campaign: string;
  medium: string;
}): void {
  trackEvent(SIGNUP_CLICK_EVENT, { campaign, medium });
}

/**
 * Send a GA4 event tagged with the same campaign/medium dimensions as
 * `sign_up_click`, so every conversion on a page can be broken down by placement
 * with one pair of custom dimensions.
 *
 * No-op until gtag exists. DeferredAnalytics only loads the tags on the first
 * interaction, so this is safe from any click or tap handler (the `pointerdown`
 * that precedes the click injects gtag synchronously) but will silently drop an
 * event fired on mount. Page-load measurement should use GA4's own `page_view`
 * and its landing-page/query-string dimensions instead.
 */
export function trackEvent(
  name: string,
  {
    campaign,
    medium,
    target,
  }: { campaign: string; medium: string; target?: string },
): void {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag("event", name, {
    // Register these as custom dimensions in GA4 to break conversions down by
    // which CTA/placement drove them.
    cta_campaign: campaign,
    cta_medium: medium,
    // Distinguishes which part of a two-part CTA was copied (connect commands
    // vs the prompt itself). Absent on single-target events.
    ...(target ? { cta_target: target } : {}),
    transport_type: "beacon",
  });
}

/**
 * Submitted the email-only follow form on a /status page. Its own event because
 * this funnel never touches app.exit1.dev, so `sign_up_click` can't see it.
 */
export const FOLLOW_EMAIL_SUBMIT_EVENT = "follow_email_submit";

export function trackFollowEmailSubmit({
  service,
  placement,
  serviceDown,
}: {
  service: string;
  placement: string;
  serviceDown: boolean;
}): void {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag("event", FOLLOW_EMAIL_SUBMIT_EVENT, {
    service,
    placement,
    service_down: serviceDown,
  });
}

/**
 * The client site checker (/tools/client-site-checker): a check started, a
 * check finished, and the list copied. The numbers are counts only: never send
 * an address the visitor typed. The click to sign up is SIGNUP_CLICK_EVENT.
 */
export type ClientSiteCheckEvent = "client_site_check_start" | "client_site_check_done" | "client_site_list_copy";

export function trackClientSiteCheck(name: ClientSiteCheckEvent, params: Record<string, string | number>): void {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  window.gtag("event", name, { ...params, cta_campaign: "client_site_checker", cta_medium: "tool", transport_type: "beacon" });
}
