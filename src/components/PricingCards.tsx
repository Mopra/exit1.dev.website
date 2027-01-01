"use client";

import { useState, type ComponentType } from "react";
import {
  CircleCheck,
  Clock,
  Gem,
  type LucideProps,
  Rocket,
  Sparkles,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildBillingUrl, buildSignupUrl } from "@/lib/cta";

export type TierKey = "free" | "indie" | "nano" | "pro";
type PaidTierKey = Exclude<TierKey, "free">;

type Highlight = { label: string; comingSoon?: boolean };

// Mirrors PLAN_MATRIX in the app repo (src/components/billing/plan-matrix-data.ts)
// and TIER_LIMITS in functions/src/config.ts, which is authoritative. Keep the
// three in step: the app's tier-ladder test suite guards the backend numbers
// but cannot see this file.
const tierHighlights: Record<TierKey, Highlight[]> = {
  free: [
    { label: "50 monitors" },
    { label: "5-minute check intervals" },
    { label: "Live probe stream" },
    { label: "1 API key + MCP access" },
    { label: "1 webhook in total: Slack, Discord, Teams, Pumble, Telegram, Pushover, PagerDuty, Opsgenie or your own address" },
    { label: "300 emails / month" },
    { label: "1 public status page" },
    { label: "60-day data retention" },
  ],
  indie: [
    { label: "100 monitors" },
    { label: "1-minute check intervals" },
    { label: "Live probe stream" },
    { label: "3 API keys + MCP access" },
    { label: "3 webhooks in total: each chat, push or on-call channel uses one" },
    { label: "800 emails / month" },
    { label: "1 custom-branded status page" },
    { label: "90-day data retention" },
  ],
  nano: [
    { label: "250 monitors" },
    { label: "30-second check intervals" },
    { label: "Live probe stream" },
    { label: "10 API keys + MCP access" },
    { label: "10 webhooks in total: each chat, push or on-call channel uses one" },
    { label: "2,500 emails / month" },
    { label: "5 custom-branded status pages" },
    { label: "Domain intelligence & expiry alerts" },
    { label: "Maintenance mode" },
    { label: "Region choice (US or EU)" },
    { label: "1-year data retention" },
  ],
  pro: [
    { label: "1,000 monitors" },
    { label: "15-second check intervals" },
    { label: "Live probe stream" },
    { label: "100 API keys + MCP access" },
    { label: "100 webhooks in total: each chat, push or on-call channel uses one" },
    { label: "SMS alerts (50 / month)" },
    { label: "10,000 emails / month" },
    { label: "50 custom-branded status pages" },
    { label: "CSV export" },
    { label: "Log comments" },
    { label: "Extra email recipients (per-check & per-folder)" },
    { label: "Region choice (US or EU)" },
    { label: "3-year data retention" },
    { label: "Up to 10 team members, editor or viewer" },
    { label: "Custom status page domain" },
    { label: "Client reports & SLA reports, emailed monthly" },
  ],
};

type TierTheme = {
  icon: ComponentType<LucideProps>;
  iconClass: string;
  border: string;
  bg: string;
  shadow: string;
  buttonPrimary: string;
  buttonOutline: string;
  checkClass: string;
};

const tierTheme: Record<TierKey, TierTheme> = {
  free: {
    icon: Sparkles,
    iconClass: "text-tier-free",
    border: "border-tier-free/20",
    bg: "bg-tier-free/[0.03]",
    shadow: "",
    buttonPrimary: "",
    buttonOutline: "border-tier-free/30 text-foreground/90 hover:bg-foreground/5",
    checkClass: "text-tier-free",
  },
  indie: {
    icon: Rocket,
    iconClass: "text-tier-indie",
    border: "border-tier-indie/40",
    bg: "bg-tier-indie/[0.04]",
    shadow: "shadow-lg shadow-tier-indie/10",
    buttonPrimary: "bg-tier-indie text-tier-indie-foreground hover:bg-tier-indie/90",
    buttonOutline: "border-tier-indie/50 text-tier-indie hover:bg-tier-indie/10 hover:text-tier-indie",
    checkClass: "text-tier-indie",
  },
  nano: {
    icon: Zap,
    iconClass: "text-tier-nano",
    border: "border-tier-nano/40",
    bg: "bg-tier-nano/[0.04]",
    shadow: "shadow-lg shadow-tier-nano/10",
    buttonPrimary: "bg-tier-nano text-tier-nano-foreground hover:bg-tier-nano/90",
    buttonOutline: "border-tier-nano/50 text-tier-nano hover:bg-tier-nano/10 hover:text-tier-nano",
    checkClass: "text-tier-nano",
  },
  pro: {
    icon: Gem,
    iconClass: "text-tier-pro",
    border: "border-tier-pro/50",
    bg: "bg-tier-pro/[0.05]",
    shadow: "shadow-lg shadow-tier-pro/15",
    buttonPrimary: "bg-tier-pro text-tier-pro-foreground hover:bg-tier-pro/90",
    buttonOutline: "border-tier-pro/50 text-tier-pro hover:bg-tier-pro/10 hover:text-tier-pro",
    checkClass: "text-tier-pro",
  },
};

const tierTagline: Record<TierKey, string> = {
  free: "Hobby projects & experiments",
  indie: "A few sites, watched closely",
  nano: "Production monitoring for small teams",
  pro: "Everything, at the highest limits",
};

const tierLabels: Record<TierKey, string> = {
  free: "Free",
  indie: "Indie",
  nano: "Nano",
  pro: "Pro",
};

const tierOrder: TierKey[] = ["free", "indie", "nano", "pro"];

// Nano is the no-card trial: every new account gets it for 7 days on signup (the
// app's reverse trial, no Clerk checkout). Indie and Pro use a Clerk card trial.
// Every paid plan starts with a free trial. The trial itself is configured per
// plan in the Clerk Dashboard (Subscription plans -> free trial); this constant
// is display-only copy. Keep it in step with the dashboard and with TRIAL_DAYS
// in the app repo (src/components/billing/plan-matrix-data.ts).
const TRIAL_DAYS = 7;

export function PricingCards() {
  const [isAnnual, setIsAnnual] = useState(true);

  // Annual price shown is the effective monthly rate when billed annually.
  const monthlyPrice: Record<PaidTierKey, number> = {
    indie: isAnnual ? 3 : 4,
    nano: isAnnual ? 7 : 9,
    pro: isAnnual ? 20 : 24,
  };
  const annualTotal: Record<PaidTierKey, number> = {
    indie: monthlyPrice.indie * 12,
    nano: monthlyPrice.nano * 12,
    pro: monthlyPrice.pro * 12,
  };
  const billingText = (t: PaidTierKey) =>
    isAnnual ? `Billed $${annualTotal[t]}/year` : "Billed monthly";

  return (
    <div>
      {/* Billing toggle: pill style matching the app */}
      <div className="flex justify-center mb-10">
        <div
          role="tablist"
          aria-label="Billing period"
          className="inline-flex items-center rounded-full border border-border bg-foreground/[0.04] backdrop-blur p-1 text-sm"
        >
          <button
            role="tab"
            aria-selected={!isAnnual}
            onClick={() => setIsAnnual(false)}
            className={`px-4 py-1.5 rounded-full font-medium transition-colors cursor-pointer ${
              !isAnnual ? "bg-foreground text-background" : "text-foreground/60 hover:text-foreground"
            }`}
          >
            Monthly
          </button>
          <button
            role="tab"
            aria-selected={isAnnual}
            onClick={() => setIsAnnual(true)}
            className={`px-4 py-1.5 rounded-full font-medium transition-colors cursor-pointer inline-flex items-center gap-2 ${
              isAnnual ? "bg-foreground text-background" : "text-foreground/60 hover:text-foreground"
            }`}
          >
            Annual
            <span
              className={`text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded-full border ${
                isAnnual
                  ? "bg-success/15 border-success/30 text-success"
                  : "border-border text-foreground/50"
              }`}
            >
              Save 17 to 25%
            </span>
          </button>
        </div>
      </div>

      {/* Pricing cards: each card is a 4-row subgrid (header / price / CTA /
          features) so those rows align across cards no matter how the taglines
          wrap at a given width. */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 text-left">
        {tierOrder.map((t) => (
          <PricingCard
            key={t}
            tier={t}
            priceLabel={t === "free" ? "$0" : `$${monthlyPrice[t]}`}
            priceSuffix="/mo"
            billingText={t === "free" ? "Always free" : billingText(t)}
            ctaLabel={
              t === "free"
                ? "Get Started"
                : t === "nano"
                  ? `Try Nano free for ${TRIAL_DAYS} days`
                  : `Start ${TRIAL_DAYS}-day trial`
            }
            ctaNote={
              t === "free"
                ? undefined
                : t === "nano"
                  ? `No credit card. ${TRIAL_DAYS} days of Nano on signup, then Free unless you subscribe.`
                  : `${TRIAL_DAYS} days free, then ${isAnnual ? `$${annualTotal[t]}/year` : `$${monthlyPrice[t]}/mo`}`
            }
            ctaHref={
              t === "free"
                ? buildSignupUrl({ campaign: "pricing_free", medium: "pricing" })
                : t === "nano"
                  ? buildSignupUrl({ campaign: "pricing_nano_trial", medium: "pricing" })
                  : buildBillingUrl({
                    plan: t,
                    period: isAnnual ? "annual" : "monthly",
                    medium: "pricing",
                  })
            }
            highlighted={t === "nano"}
          />
        ))}
      </div>
    </div>
  );
}

type PricingCardProps = {
  tier: TierKey;
  priceLabel: string;
  priceSuffix: string;
  billingText: string;
  ctaLabel: string;
  /** Trial terms rendered under the CTA. Omitted on the Free card. */
  ctaNote?: string;
  ctaHref: string;
  highlighted: boolean;
};

function PricingCard({
  tier,
  priceLabel,
  priceSuffix,
  billingText,
  ctaLabel,
  ctaNote,
  ctaHref,
  highlighted,
}: PricingCardProps) {
  const theme = tierTheme[tier];
  const Icon = theme.icon;
  const isFree = tier === "free";

  return (
    <div
      className={`relative p-6 rounded-2xl border ${theme.border} ${theme.bg} ${theme.shadow} row-span-4 grid grid-rows-subgrid`}
    >
      {highlighted && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <span className="inline-flex items-center gap-1 whitespace-nowrap bg-tier-nano text-tier-nano-foreground text-[10px] font-bold uppercase tracking-wide px-3 py-1 rounded-full">
            <Sparkles className="w-3 h-3" />
            {TRIAL_DAYS} days free, no card
          </span>
        </div>
      )}

      <div>
        <div className="flex items-center gap-2 mb-2">
          <Icon className={`w-5 h-5 ${theme.iconClass}`} />
          <h3 className="text-xl font-bold">{tierLabels[tier]}</h3>
        </div>
        <p className="text-foreground/60 text-sm">{tierTagline[tier]}</p>
      </div>

      <div>
        <div className="flex items-baseline gap-1">
          <span className="text-4xl font-bold">{priceLabel}</span>
          {!isFree && <span className="text-foreground/60">{priceSuffix}</span>}
        </div>
        <p className="text-foreground/60 mt-2 text-sm">{billingText}</p>
      </div>

      <div className="self-start">
        <Button
          asChild
          className={`w-full rounded-full py-5 font-semibold ${
            isFree
              ? `border ${theme.buttonOutline} bg-transparent`
              : theme.buttonPrimary
          }`}
        >
          <a href={ctaHref}>
            {ctaLabel}
          </a>
        </Button>
        {ctaNote && (
          <p className="mt-2 text-center text-xs text-foreground/50">{ctaNote}</p>
        )}
      </div>

      <ul className="space-y-2.5">
        {tierHighlights[tier].map((f, i) => (
          <li key={i} className="flex items-start gap-2 text-sm">
            <CircleCheck className={`w-4 h-4 ${theme.checkClass} mt-0.5 flex-shrink-0`} />
            <div className="flex flex-col gap-1">
              <span className="text-foreground/85">{f.label}</span>
              {f.comingSoon && (
                <span className="inline-flex items-center gap-1 self-start text-[10px] font-medium uppercase tracking-wide text-foreground/50 border border-border bg-foreground/5 rounded px-1.5 py-0.5">
                  <Clock className="w-3 h-3" />
                  Coming soon
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
