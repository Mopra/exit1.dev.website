// GA4 events for the email follow funnel on the status pages. The submit event
// (follow_email_submit) lives in src/lib/analytics.ts; these cover the steps
// after it, which happen on /follow and never touch app.exit1.dev.

export const FOLLOW_CONFIRMED_EVENT = "follow_confirmed";
export const FOLLOW_UNSUBSCRIBED_EVENT = "follow_unsubscribed";

type FollowEventName = typeof FOLLOW_CONFIRMED_EVENT | typeof FOLLOW_UNSUBSCRIBED_EVENT;

/**
 * DeferredAnalytics loads gtag on the first interaction. The confirm button
 * press is often that first interaction, so gtag can still be a few frames
 * away when the API answers. Try now, then a few more times, then give up.
 */
export function trackFollowOutcome(name: FollowEventName, service: string, attempt = 0): void {
  if (typeof window === "undefined") return;
  if (typeof window.gtag === "function") {
    window.gtag("event", name, { service });
    return;
  }
  if (attempt < 5) window.setTimeout(() => trackFollowOutcome(name, service, attempt + 1), 500);
}
