import { ToolResultCTA } from "@/components/tools/ToolResultCTA";
import { buildSignupUrl } from "@/lib/cta";
import type { DomainStatus } from "@/lib/domainRules";

// The days before expiry the app emails on by default. Mirrors
// DEFAULT_ALERT_THRESHOLDS in the app repo (functions/src/domain-intelligence.ts).
const ALERT_DAYS = [30, 14, 7, 1];

/** "30, 14, 7 and 1 day before", with the points that already passed left out. */
function alertDays(daysLeft: number): string {
  const days = ALERT_DAYS.filter((d) => d < daysLeft);
  return days.length > 1
    ? `${days.slice(0, -1).join(", ")} and ${days[days.length - 1]} day before`
    : "1 day before";
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}

interface DomainExpiryCTAProps {
  domain: string;
  status: DomainStatus;
  extendedTo?: string;
  expiryDate?: string;
  daysUntilExpiry?: number;
}

/**
 * The offer under a finished domain check: a free account, no card. Every new
 * account starts with 7 days of Nano, the plan that sends expiry emails, so the
 * note says what stops after that week and what it costs to keep. The Nano
 * checkout link sits in the page footer. The checked domain goes along as the
 * first monitor, but only when we could promise an email for it.
 */
export function DomainExpiryCTA({ domain, status, extendedTo, expiryDate, daysUntilExpiry }: DomainExpiryCTAProps) {
  const healthy = status === "active" || status === "expiring_soon";
  const canWarn = healthy && expiryDate != null && daysUntilExpiry != null && daysUntilExpiry > 1;

  const terms =
    "No card needed. A new account starts with 7 days of Nano, the plan that sends expiry emails. To keep them after that, Nano is $9 a month.";

  const copy = canWarn
    ? {
        headline: `${domain} expires on ${formatDate(expiryDate)}`,
        subline: `exit1.dev can watch the date and email you ${alertDays(daysUntilExpiry)}. It can also email you when the website goes down.`,
        label: `Watch ${domain} free`,
        note: `${terms} If you don't, the free plan keeps watching the website and its SSL certificate. You switch on the expiry emails under Domain Intelligence.`,
      }
    : {
        headline:
          status === "on_hold"
            ? `${domain} is on hold`
            : status === "unconfirmed" || extendedTo
              ? `${domain} may not be renewed`
              : status === "expired"
                ? `${domain} has expired`
                : expiryDate
                  ? `${domain} is about to expire`
                  : `No expiry date found for ${domain}`,
        subline: expiryDate
          ? "If it is yours, check it at your registrar first. For your other domains, exit1.dev can email you 30, 14, 7 and 1 day before they expire."
          : "Without a public date, we cannot warn you about this one. For your other domains, exit1.dev can email you 30, 14, 7 and 1 day before they expire.",
        label: "Watch my domains free",
        note: `${terms} The free plan covers uptime and SSL certificates.`,
      };

  return (
    <ToolResultCTA
      campaign="domain_expiry_free"
      tone={!healthy && status !== "unknown" ? "alert" : expiryDate && (daysUntilExpiry ?? 0) <= 30 ? "alert" : "positive"}
      headline={copy.headline}
      subline={copy.subline}
      ctaLabel={copy.label}
      note={copy.note}
      href={buildSignupUrl({
        campaign: "domain_expiry_free",
        medium: "tool_result",
        target: canWarn ? domain : undefined,
      })}
    />
  );
}
