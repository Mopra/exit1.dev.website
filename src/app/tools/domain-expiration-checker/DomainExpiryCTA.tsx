import { ToolResultCTA } from "@/components/tools/ToolResultCTA";
import { buildBillingUrl } from "@/lib/cta";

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
  return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

interface DomainExpiryCTAProps {
  domain: string;
  expiryDate?: string;
  daysUntilExpiry?: number;
}

/**
 * The offer under a finished domain check. Expiry emails need Nano, so the link
 * carries that plan through sign-up to checkout, and the price and trial terms
 * stand right under the button. The checked domain goes along as the first
 * monitor, but only when we could promise an email for it.
 */
export function DomainExpiryCTA({ domain, expiryDate, daysUntilExpiry }: DomainExpiryCTAProps) {
  const canWarn = expiryDate != null && daysUntilExpiry != null && daysUntilExpiry > 1;
  const expired = daysUntilExpiry != null && daysUntilExpiry <= 0;

  const terms =
    "Expiry emails are part of Nano, a paid plan: $9 a month. New customers get 7 days free first. You add a card at checkout, and you pay nothing if you cancel before the 7 days are over.";

  const copy = canWarn
    ? {
        headline: `${domain} expires on ${formatDate(expiryDate)}`,
        subline: `exit1.dev can watch the date and email you ${alertDays(daysUntilExpiry)}.`,
        label: `Email me before ${domain} expires`,
        note: `${terms} After sign-up, you switch on the emails for ${domain} under Domain Intelligence.`,
      }
    : {
        headline: expired
          ? `${domain} has expired`
          : expiryDate
            ? `${domain} is about to expire`
            : `No expiry date found for ${domain}`,
        subline: expiryDate
          ? "If it is yours, renew it at your registrar first. For your other domains, exit1.dev can email you 30, 14, 7 and 1 day before they expire."
          : "Without a public date, we cannot warn you about this one. For your other domains, exit1.dev can email you 30, 14, 7 and 1 day before they expire.",
        label: "Email me before my domains expire",
        note: terms,
      };

  return (
    <ToolResultCTA
      campaign="domain_expiry_alert"
      tone={expiryDate && (daysUntilExpiry ?? 0) <= 30 ? "alert" : "positive"}
      headline={copy.headline}
      subline={copy.subline}
      ctaLabel={copy.label}
      note={copy.note}
      href={buildBillingUrl({
        plan: "nano",
        period: "monthly",
        campaign: "domain_expiry_alert",
        medium: "tool_result",
        target: canWarn ? domain : undefined,
      })}
    />
  );
}
