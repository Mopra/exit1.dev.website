// Data for the "<competitor> alternative" pages at /compare/[competitor].
//
// People search "<competitor> alternative", not "<competitor> vs exit1.dev",
// so the title, H1, intro and first FAQ of every page lead with that phrase.
// The body stays an honest side by side comparison, including where the
// competitor is the better pick. One URL per intent: a blog post about the same
// competitor must take a different angle (pricing, migration, shutdown) and
// link here instead of competing for the same query.
//
// exit1.dev tier facts are the source of truth from /pricing:
//   Free:  50 monitors, 5-min checks, all protocols, SSL, 1 webhook in total
//          (Slack, Discord or Teams uses it up), 1 status page, 1 API key + MCP, 60-day retention.
//          $0, no card.
//   Indie: 100 monitors, 1-min checks, 3 API keys + MCP, 3 webhooks,
//          status page builder, DNS checks, 90-day retention. $4/mo ($3 annual).
//   Nano:  250 monitors, 30-sec, 10 API keys + MCP, domain intelligence,
//          maintenance mode, region choice, 5 status pages, 1-yr retention.
//          $9/mo ($7 annual).
//   Pro:   1,000 monitors, 15-sec, 50 SMS/mo, CSV export, 50 status pages,
//          custom status page domain, SLA reports, 10 team seats,
//          100 API keys, 3-yr retention. $24/mo ($20 annual).
// Heartbeat (cron) checks are on every plan at the plan's minimum interval
// (docs.exit1.dev/monitoring/heartbeats).
//
// Competitor facts were checked against each competitor's own pricing page or
// README on 2026-12-05 (UptimeRobot, Pingdom and Cronhub on 2026-12-23). Every entry's pricingNote names the source. A claim
// that could not be confirmed that day was removed, not guessed. Re-check
// before major edits, and keep the date in the note current.

import type { PaidPlanKey } from "@/lib/cta";

export type Cell = string | boolean;

export interface CompareRow {
  feature: string;
  exit1: Cell;
  competitor: Cell;
}

export interface CompareTier {
  /** exit1 plan being compared (e.g. "Free", "Pro, $24/mo"). */
  exit1Plan: string;
  /** Competitor plan being compared (e.g. "Free", "Team, EUR 35/mo"). */
  competitorPlan: string;
  /** Optional short heading for the section, defaults derived from plans. */
  heading: string;
  subheading?: string;
  rows: CompareRow[];
}

export interface CompetitorFAQ {
  question: string;
  answer: string;
}

/** The competitor's own list price at two dates. */
export interface PriceHistory {
  heading: string;
  subheading?: string;
  /** Column headings, for example "12 Feb 2026". */
  dates: [string, string];
  rows: { plan: string; before: string; after: string }[];
  /** What the figures do and do not show. */
  note: string;
}

/** The "How to move" section. */
export interface MoveGuide {
  heading: string;
  intro?: string;
  steps: string[];
  /** What does not come along. */
  note?: string;
}

export interface Competitor {
  slug: string;
  /** Display name, e.g. "UptimeRobot". */
  name: string;
  /** SEO. Lead with "<name> Alternative". Title under 60 chars, description under 155. */
  seoTitle: string;
  seoDescription: string;
  keywords: string;
  /** Hero copy */
  heroSubtitle: string;
  intro: string;
  /** One-line "what they're known for" shown under the hero. */
  bestKnownFor: string;
  /** The honest verdict paragraph. */
  verdict: string;
  /** Free-tier comparison table (null when the competitor has no free tier). */
  free: CompareTier | null;
  /** Paid-tier comparison table (null when there is nothing fair to compare). */
  paid: CompareTier | null;
  /** Shown as a callout when the competitor has been shut down. */
  discontinuedNote?: string;
  /** Honest breakdown. */
  exit1Wins: string[];
  competitorWins: string[];
  faq: CompetitorFAQ[];
  /** A blog post with a different angle on the same competitor. */
  relatedPost?: { slug: string; title: string };
  /** Sources and the date the competitor facts were checked. */
  pricingNote?: string;
  /** Links to the pages the facts were read on. */
  sources?: { label: string; href: string }[];
  priceHistory?: PriceHistory;
  move?: MoveGuide;
  /**
   * Send the page's sign-up buttons to a paid plan. Set it where the reader
   * most likely runs many sites. Without it they go to the plain sign-up.
   */
  planCta?: { plan: PaidPlanKey; label: string; heading: string; note: string };
}

// 100 monitors at 1 minute is the plan that fits people who move many sites.
const INDIE_CTA: Competitor["planCta"] = {
  plan: "indie",
  label: "Try Indie free for 7 days",
  heading: "100 monitors, checked every minute, $4 a month",
  note: "Indie is free for 7 days, then $4 a month. Cancel before that and you pay nothing. The Free plan has 50 monitors and needs no card.",
};

const EXIT1_FREE_PROTOCOLS = "HTTP, TCP, UDP, ICMP, WebSocket";

export const competitors: Competitor[] = [
  {
    slug: "uptimerobot",
    name: "UptimeRobot",
    seoTitle: "UptimeRobot Alternative With Free SSL Checks | exit1.dev",
    seoDescription:
      "An UptimeRobot alternative with the same 50 free monitors, plus free SSL monitoring. 100 monitors checked every minute cost $4/mo. Prices with sources.",
    keywords:
      "uptimerobot alternative, uptimerobot alternatives, free uptimerobot alternative, uptimerobot vs exit1, uptimerobot free plan",
    heroSubtitle:
      "The same 50 free monitors, and 100 monitors checked every minute for $4 a month.",
    intro:
      "Looking for an UptimeRobot alternative? The two free plans are the same size: 50 monitors, checked every 5 minutes. The difference is in the paid plans. In the US, UptimeRobot's Solo plan with 50 monitors was listed at $19 a month in February 2026 and $28 in December. exit1.dev Indie is $4 a month for 100 monitors. Both check every minute. Below is the side by side comparison, including where UptimeRobot is the better pick.",
    bestKnownFor: "UptimeRobot is best known for 50 free HTTP monitors and a huge install base.",
    verdict:
      "Both free plans give you 50 monitors at 5-minute checks, so the choice comes down to what each monitor can do. exit1.dev Free includes SSL monitoring, UDP and WebSocket checks, and one Slack, Teams or webhook destination. UptimeRobot has SSL, UDP, Slack and Teams from Solo and webhooks from Team. On paid plans, exit1.dev Pro is $24/mo for 1,000 monitors at 15-second checks, and UptimeRobot Team is €35/mo on annual billing for 100 monitors at 30 seconds. UptimeRobot keeps free logs longer and includes voice calls.",
    free: {
      exit1Plan: "exit1.dev Free",
      competitorPlan: "UptimeRobot Free",
      heading: "Free plans compared",
      subheading: "What each gives you for $0, no credit card.",
      rows: [
        { feature: "Monitors", exit1: "50", competitor: "50" },
        { feature: "Check interval", exit1: "5 min", competitor: "5 min" },
        { feature: "Check types", exit1: EXIT1_FREE_PROTOCOLS, competitor: "HTTP, port, ping, keyword" },
        { feature: "SSL certificate monitoring", exit1: true, competitor: "Solo and up" },
        { feature: "Domain expiry alerts", exit1: "Nano and up", competitor: "Solo and up" },
        { feature: "Response validation (JSON, headers, body)", exit1: true, competitor: "Keyword only" },
        { feature: "Webhooks", exit1: "1, for Slack, Teams, Discord or your own", competitor: "Team and up" },
        { feature: "Slack / Teams", exit1: "Uses the 1 webhook", competitor: "Solo and up" },
        { feature: "Discord", exit1: "Uses the 1 webhook", competitor: true },
        { feature: "Heartbeat (cron) checks", exit1: true, competitor: "Solo and up" },
        { feature: "API access", exit1: true, competitor: true },
        { feature: "Public status page", exit1: "1", competitor: "1" },
        { feature: "Log retention", exit1: "60 days", competitor: "3 months" },
      ],
    },
    paid: {
      exit1Plan: "exit1.dev Pro, $24/mo",
      competitorPlan: "UptimeRobot Team, €35/mo",
      heading: "Paid plans compared",
      subheading: "exit1.dev Pro ($24/mo, $20 annual) vs UptimeRobot Team (€35/mo annual, €41 monthly).",
      rows: [
        { feature: "Monitors included", exit1: "1,000", competitor: "100" },
        { feature: "Minimum check interval", exit1: "15 sec", competitor: "30 sec" },
        { feature: "SSL certificate monitoring", exit1: true, competitor: true },
        { feature: "Domain expiry alerts", exit1: true, competitor: true },
        { feature: "SMS alerts", exit1: "50 / month", competitor: "30 SMS or voice credits" },
        { feature: "Voice call alerts", exit1: false, competitor: true },
        { feature: "Slack / Discord / Teams", exit1: true, competitor: true },
        { feature: "Webhooks", exit1: "100", competitor: true },
        { feature: "Status pages", exit1: "50", competitor: "100" },
        { feature: "MCP server", exit1: true, competitor: true },
        { feature: "Log retention", exit1: "3 years", competitor: "24 months" },
      ],
    },
    exit1Wins: [
      "SSL monitoring on the free plan. UptimeRobot includes it from Solo.",
      "One Slack, Teams or webhook destination on the free plan. UptimeRobot adds Slack and Teams on Solo and webhooks on Team.",
      "UDP and WebSocket checks at $0, next to HTTP, TCP and ICMP.",
      "1,000 monitors on Pro ($24/mo) against 100 on UptimeRobot Team (€35/mo), with 15-second checks against 30.",
      "100 monitors checked every minute for $4/mo on Indie. UptimeRobot Solo with 50 monitors is listed at $28/mo in the US and €22/mo in the EU, also every minute.",
    ],
    competitorWins: [
      "Free logs are kept for 3 months. Ours are kept for 60 days.",
      "Voice call alerts. Team includes 30 SMS or voice credits, once. exit1.dev has SMS on Pro and no voice calls.",
      "100 status pages on Team against 50 on exit1.dev Pro.",
      "Checks from four parts of the world on paid plans: North America, Europe, Asia and Australia. We check from Frankfurt and Boston only.",
      "A mobile app for iOS and Android, on every plan.",
      "A much larger user base, so more tutorials and third-party integrations exist for it.",
    ],
    faq: [
      {
        question: "What is the best free UptimeRobot alternative?",
        answer:
          "exit1.dev is a close match if you want to keep the 50 free monitors. Both free plans check every 5 minutes. exit1.dev Free adds SSL monitoring, UDP, WebSocket and heartbeat checks, and one webhook that can go to Slack or Teams. UptimeRobot Free keeps logs longer: 3 months against 60 days.",
      },
      {
        question: "Is exit1.dev cheaper than UptimeRobot?",
        answer:
          "On paid plans, yes. exit1.dev Indie is $4/mo for 100 monitors at 1-minute checks, and Pro is $24/mo ($20 annual) for 1,000 monitors at 15-second checks. In the US, UptimeRobot Solo was listed on 7 December 2026 at $13/mo for 10 monitors and $28/mo for 50, both at 60 seconds, and Team at $46/mo for 100 monitors at 30 seconds. In the EU the same plans are €10, €22 and €41 a month. On the free plans the price and the size are the same.",
      },
      {
        question: "What does UptimeRobot do better than exit1.dev?",
        answer:
          "It keeps free logs for 3 months, has voice call alerts, a mobile app and checks from four parts of the world, and gives 100 status pages on Team. If you need voice calls, an app or checks from Asia or Australia, UptimeRobot is the better pick.",
      },
      {
        question: "Can I migrate from UptimeRobot to exit1.dev?",
        answer:
          "Yes. Open Bulk Import, choose From UptimeRobot and paste your read-only API key. Your browser reads the list, we never store the key, and you choose which monitors to bring. Keyword rules, heartbeat and DNS monitors, history and status pages do not come along. If you get stuck, write to connect@exit1.dev and we move the monitors for you.",
      },
    ],
    relatedPost: {
      slug: "exit1-vs-uptimerobot-migration-checklist",
      title: "UptimeRobot to exit1.dev: the migration checklist",
    },
    pricingNote:
      "UptimeRobot figures from uptimerobot.com/pricing, checked 2026-12-23. Euro prices are the ones shown to EU visitors that day. US prices are from archived copies of the same page, 12 February and 7 December 2026. UptimeRobot has an MCP server but does not say which plans include it.",
    sources: [
      { label: "UptimeRobot pricing", href: "https://uptimerobot.com/pricing/" },
      { label: "12 Feb 2026 copy", href: "https://web.archive.org/web/20260212121332/https://uptimerobot.com/pricing/" },
      { label: "7 Dec 2026 copy", href: "https://web.archive.org/web/20261207203426/https://uptimerobot.com/pricing/" },
    ],
    priceHistory: {
      heading: "UptimeRobot's US prices in 2026",
      subheading: "List price per month on monthly billing.",
      dates: ["12 Feb 2026", "7 Dec 2026"],
      rows: [
        { plan: "Solo, 10 monitors", before: "$8", after: "$13" },
        { plan: "Solo, 50 monitors", before: "$19", after: "$28" },
        { plan: "Team, 100 monitors", before: "$34", after: "$46" },
      ],
      note: "These are the prices shown to new customers. They say nothing about what existing customers pay. Team also got faster in the same period, from a check every 60 seconds to every 30. The Free plan had 50 monitors at 5 minutes on both dates.",
    },
    move: {
      heading: "How to move from UptimeRobot",
      // Checked against src/lib/uptimerobot-import.ts in the app repo.
      intro:
        "You don't have to type your monitors in again. Paste your read-only API key, see your monitors in a list, choose the ones you want and import them. Website, keyword, API, ping, port and UDP monitors come over with their name, address and check interval, or the fastest interval your plan allows. Your key goes from your browser straight to UptimeRobot, and we never store it.",
      steps: [
        "In UptimeRobot, open Integrations and create the read-only API key.",
        "In exit1.dev, open Checks, then Bulk Import, then From UptimeRobot, and paste the key.",
        "Choose which monitors to bring. The Free plan has room for 50 checks and Indie for 100.",
        "Open Emails, add your address and send a test email. Add Slack, Teams or Discord under Webhooks.",
        "Run both tools for a few days. Then pause UptimeRobot.",
      ],
      note: "Before you import, you see what does not come along: keyword rules, heartbeat and DNS monitors, history, alert contacts, tags, status pages and maintenance windows. You can add 500 checks a day. Stuck? Write to connect@exit1.dev and we move the monitors for you.",
    },
    planCta: INDIE_CTA,
  },

  {
    slug: "pingdom",
    name: "Pingdom",
    seoTitle: "Pingdom Alternative With a Free Plan | exit1.dev",
    seoDescription:
      "A Pingdom alternative with a free plan. 50 uptime checks cost $78/mo at Pingdom. exit1.dev is free for 50 monitors, and $4/mo for 100 checked every minute.",
    keywords:
      "pingdom alternative, pingdom alternatives, free pingdom alternative, cheaper than pingdom, pingdom vs exit1",
    heroSubtitle:
      "50 uptime checks cost $78 a month at Pingdom. Here 100 monitors cost $4.",
    intro:
      "Looking for a Pingdom alternative? Pingdom (part of SolarWinds) has no free plan, only a free trial, and it prices synthetic monitoring by how many checks you run. 50 uptime checks cost $78 a month, up from $65 in February 2026. exit1.dev is free for 50 monitors at 5-minute checks, and 100 monitors checked every minute cost $4 a month. Pingdom still does things exit1.dev does not, like real user monitoring and transaction checks, and this page says where.",
    bestKnownFor: "Pingdom is best known for synthetic and real user monitoring inside SolarWinds.",
    verdict:
      "Pick Pingdom if you need real user monitoring, page speed analysis, scripted transaction checks or checks from many countries. For plain uptime, SSL and API monitoring, exit1.dev costs less to start and less to grow: 50 monitors free, and one $24/mo plan that covers 1,000 monitors at 15-second checks.",
    free: null,
    paid: {
      exit1Plan: "exit1.dev Pro, $24/mo",
      competitorPlan: "Pingdom Synthetic Monitoring",
      heading: "Plans compared",
      subheading: "exit1.dev Pro next to Pingdom Synthetic Monitoring, which is priced by check volume.",
      rows: [
        { feature: "Free plan", exit1: "50 monitors", competitor: "Free trial only" },
        { feature: "Pricing model", exit1: "Flat price per plan", competitor: "By number of checks" },
        { feature: "Price for 50 uptime checks", exit1: "Free at 5 minutes, $4/mo at 1 minute", competitor: "$78/mo, or $71.50 paid yearly" },
        { feature: "Price for 100 uptime checks", exit1: "$4/mo at 1 minute", competitor: "$149/mo" },
        { feature: "Price for 1,000 uptime checks", exit1: "$24/mo at 15 seconds", competitor: "$1,295/mo" },
        { feature: "SMS alerts", exit1: "50 / month, Pro only", competitor: "200 with 50 checks" },
        { feature: "Transaction (advanced) checks", exit1: false, competitor: "10 with 50 checks" },
        { feature: "Check locations", exit1: "Frankfurt and Boston", competitor: "100+ servers worldwide" },
        { feature: "Users", exit1: "10 on Pro", competitor: "Unlimited" },
        { feature: "Real user monitoring (RUM)", exit1: false, competitor: "Sold separately, by pageviews" },
      ],
    },
    exit1Wins: [
      "A free plan with 50 monitors. Pingdom has a free trial and no free plan.",
      "Flat pricing: 1,000 monitors on one $24/mo plan. You do not pay more for each check you add.",
      "TCP, UDP, ICMP and WebSocket checks on every plan, Free included.",
      "A REST API and an MCP server on every plan, so an AI assistant can set up and query your monitoring.",
    ],
    competitorWins: [
      "Real user monitoring. exit1.dev does uptime, SSL and API checks and has no RUM.",
      "Transaction checks that script a multi-step flow such as login or checkout. Every size includes some.",
      "Checks from more than 100 servers around the world. We check from Frankfurt and Boston.",
      "Unlimited users. exit1.dev has team seats on Pro only, up to 10.",
      "Part of the wider SolarWinds suite, which matters if your company already buys from them.",
    ],
    faq: [
      {
        question: "Is there a free Pingdom alternative?",
        answer:
          "Yes. exit1.dev has a free plan with 50 monitors at 5-minute checks, SSL monitoring, a status page, a REST API and MCP access, with no credit card. Pingdom offers a free trial but no permanent free plan.",
      },
      {
        question: "Is exit1.dev cheaper than Pingdom?",
        answer:
          "For uptime checks, yes. On 23 December 2026 Pingdom listed 10 uptime checks at $18/mo, 50 at $78/mo and 1,000 at $1,295/mo. exit1.dev is free for 50 monitors, $4/mo for 100, $9/mo for 250 and $24/mo for 1,000. Pingdom's price also includes transaction checks, which we do not have.",
      },
      {
        question: "How do I move from Pingdom?",
        answer:
          "Make a list of your checks, one line per site: the address, a comma, then the name. In exit1.dev, open Checks, then Bulk Import, and paste it. Turn on alerts and send a test email. Run both tools for a few days, then cancel Pingdom. History does not come along, so save the reports you need first.",
      },
      {
        question: "What does Pingdom do that exit1.dev does not?",
        answer:
          "Real user monitoring, page speed analysis, and transaction checks for multi-step flows. exit1.dev checks HTTP, TCP, UDP, ICMP and WebSocket endpoints, SSL certificates and domains. If you need RUM, Pingdom is the one that has it.",
      },
    ],
    relatedPost: {
      slug: "pingdom-alternative-free-unlimited-monitoring",
      title: "Moving from Pingdom to exit1.dev",
    },
    pricingNote:
      "Pingdom prices are for Synthetic Monitoring, read from the size menu on pingdom.com/pricing on 2026-12-23. The 50 check size includes 10 advanced checks and 200 SMS. The server count is from pingdom.com/product/uptime-monitoring, same day.",
    sources: [
      { label: "Pingdom pricing", href: "https://www.pingdom.com/pricing/" },
      { label: "28 Feb 2026 copy", href: "https://web.archive.org/web/20260228215732/https://www.pingdom.com/pricing/" },
      { label: "12 Jul 2026 copy", href: "https://web.archive.org/web/20260712030402/https://www.pingdom.com/pricing/" },
    ],
    priceHistory: {
      heading: "Pingdom's prices in 2026",
      subheading: "Synthetic Monitoring, list price per month on monthly billing.",
      dates: ["28 Feb 2026", "23 Dec 2026"],
      rows: [
        { plan: "10 uptime checks", before: "$15", after: "$18" },
        { plan: "50 uptime checks", before: "$65", after: "$78" },
        { plan: "100 uptime checks", before: "$124", after: "$149" },
        { plan: "1,000 uptime checks", before: "$1,079", after: "$1,295" },
      ],
      note: "Paid yearly, 50 checks went from $50 to $71.50 a month. The new prices were already on the page on 12 July 2026. These are list prices. They say nothing about what existing customers pay.",
    },
    move: {
      heading: "How to move from Pingdom",
      steps: [
        "Make a list of your checks in Pingdom: one line per site, the address, a comma, then the name.",
        "In exit1.dev, open Checks, then Bulk Import, and paste the list.",
        "New checks run every 5 minutes. On Indie, select them all, choose Edit Settings and set the interval to 1 minute.",
        "Open Emails, add your address and send a test email.",
        "Run both tools for a few days. Then cancel Pingdom.",
      ],
      note: "History does not come along. Save the reports you need first. Transaction checks and real user monitoring have no replacement here.",
    },
    planCta: INDIE_CTA,
  },

  {
    slug: "better-stack",
    name: "Better Stack",
    seoTitle: "Better Stack Alternative: 1,000 Monitors, $24 | exit1.dev",
    seoDescription:
      "A Better Stack alternative for teams that need monitors more than on-call. 50 monitors free, 1,000 for $24/mo. Better Stack includes 10, then $25 per 50.",
    keywords:
      "better stack alternative, betterstack alternative, better uptime alternative, better stack alternatives, better stack vs exit1",
    heroSubtitle:
      "More monitors for less money, where Better Stack leads on on-call and incident management.",
    intro:
      "Looking for a Better Stack alternative? Better Stack (formerly Better Uptime) is strong on on-call, incident management and status pages, but its uptime plan includes 10 monitors and bills every extra 50 as an add-on. exit1.dev gives you 50 monitors free and 1,000 on Pro for $24/mo. If on-call scheduling is the thing you are buying, Better Stack is the better fit, and this page says so.",
    bestKnownFor: "Better Stack is best known for on-call scheduling, incident management and polished status pages.",
    verdict:
      "Better Stack is the pick if on-call rotations, incident management and unlimited phone and SMS alerts are central to how you work. exit1.dev wins on monitor volume and price: 1,000 monitors at 15-second checks for $24/mo. On Better Stack, one responder license is $34/mo ($29 annual) with 10 monitors included, and each extra 50 monitors costs $25/mo ($21 annual).",
    free: {
      exit1Plan: "exit1.dev Free",
      competitorPlan: "Better Stack Free",
      heading: "Free plans compared",
      subheading: "What each gives you for $0.",
      rows: [
        { feature: "Monitors", exit1: "50", competitor: "10 monitors and heartbeats" },
        { feature: "Check interval", exit1: "5 min", competitor: "3 min" },
        { feature: "Alerts", exit1: "Email, plus 1 webhook for Slack, Discord, Teams or your own", competitor: "Email and Slack" },
        { feature: "Public status page", exit1: "1", competitor: "1" },
      ],
    },
    paid: {
      exit1Plan: "exit1.dev Pro, $24/mo",
      competitorPlan: "Better Stack responder license, $34/mo",
      heading: "Paid plans compared",
      subheading: "exit1.dev Pro ($24/mo, $20 annual) vs one Better Stack responder license ($34/mo, $29 annual).",
      rows: [
        { feature: "Monitors included", exit1: "1,000", competitor: "10" },
        { feature: "Extra monitors", exit1: "Not needed up to 1,000", competitor: "$25/mo per 50 ($21 annual)" },
        { feature: "Minimum check interval", exit1: "15 sec", competitor: "30 sec" },
        { feature: "SMS alerts", exit1: "50 / month", competitor: "Unlimited" },
        { feature: "Phone call alerts", exit1: false, competitor: "Unlimited" },
        { feature: "On-call scheduling", exit1: false, competitor: true },
        { feature: "Incident management", exit1: false, competitor: true },
        { feature: "Status pages", exit1: "50", competitor: "1, then $15/mo each" },
        { feature: "Hosted MCP server", exit1: true, competitor: true },
      ],
    },
    exit1Wins: [
      "1,000 monitors on Pro for $24/mo. Better Stack includes 10 and bills $25/mo for each extra 50.",
      "50 free monitors against 10.",
      "15-second checks on Pro against 30 seconds.",
      "50 status pages on Pro. Better Stack includes 1 and charges $15/mo for each extra public page.",
    ],
    competitorWins: [
      "Unlimited SMS and phone call alerts with a responder license. exit1.dev Pro includes 50 SMS a month and no calls.",
      "On-call scheduling and incident management are built in. exit1.dev has neither.",
      "A faster free interval: 3 minutes against our 5.",
      "Logs, traces and error tracking in the same product, if you want one vendor for all of it.",
    ],
    faq: [
      {
        question: "What is a cheaper Better Stack alternative?",
        answer:
          "exit1.dev, if you mostly need monitors. Pro is $24/mo for 1,000 monitors at 15-second checks. A Better Stack responder license is $34/mo ($29 annual) with 10 monitors, and each extra 50 monitors is $25/mo ($21 annual), so 60 monitors already cost about $59/mo.",
      },
      {
        question: "How do the free plans compare?",
        answer:
          "Better Stack Free covers 10 monitors and heartbeats at 3-minute checks with email and Slack alerts and one status page. exit1.dev Free covers 50 monitors at 5-minute checks with email alerts and one webhook that can go to Slack, Discord or Teams, plus SSL monitoring, a status page and API access.",
      },
      {
        question: "Does exit1.dev have on-call scheduling like Better Stack?",
        answer:
          "No. exit1.dev sends alerts by email, SMS, webhook, Slack, Discord and Teams, and has no rotations or escalation policies. If on-call is your priority, Better Stack is the better choice, or you can route exit1.dev webhooks into the on-call tool you already use.",
      },
    ],
    relatedPost: undefined,
    pricingNote:
      "Better Stack figures from betterstack.com/pricing and betterstack.com/uptime, checked 2026-12-05. Its MCP server is documented at betterstack.com/docs; Better Stack does not say which plans include it.",
  },

  {
    slug: "freshping",
    name: "Freshping",
    seoTitle: "Freshping Alternative: Free and Still Running | exit1.dev",
    seoDescription:
      "Freshping shut down in March 2026. exit1.dev is a free Freshping alternative: 50 monitors, SSL checks, a status page and alerts. 1-minute checks for $4/mo.",
    keywords:
      "freshping alternative, freshping alternatives, freshping replacement, freshping shutdown, free freshping alternative",
    heroSubtitle:
      "Freshping shut down in March 2026. Here is a free monitor with the same 50-monitor plan.",
    intro:
      "Looking for a Freshping alternative? Freshworks retired Freshping on 6 March 2026, so its free 50-monitor plan is gone. exit1.dev has the same 50 monitors on a free plan that is still running, with SSL monitoring, a status page, email alerts, and one webhook for Slack, Discord, Teams or your own endpoint. The one thing you lose is Freshping's free 1-minute interval: exit1.dev Free checks every 5 minutes, and 1-minute checks cost $4/mo.",
    bestKnownFor: "Freshping was best known for a free plan with 50 monitors and 1-minute checks.",
    verdict:
      "Freshping no longer runs, so the question is where to move. exit1.dev Free covers the same 50 monitors and adds TCP, UDP, ICMP and WebSocket checks, SSL monitoring and an API. Free checks run every 5 minutes. To get Freshping's 1-minute interval back, Indie is $4/mo for 100 monitors.",
    discontinuedNote:
      "Freshworks shut Freshping down on 6 March 2026. If your team still relies on old Freshping alerts, nothing is checking those URLs now.",
    free: {
      exit1Plan: "exit1.dev Free",
      competitorPlan: "Freshping Free (retired)",
      heading: "Free plans compared",
      subheading: "exit1.dev Free next to the Freshping free plan as it was before the shutdown.",
      rows: [
        { feature: "Status", exit1: "Running", competitor: "Shut down 6 March 2026" },
        { feature: "Monitors", exit1: "50", competitor: "50" },
        { feature: "Check interval", exit1: "5 min (1 min on Indie, $4/mo)", competitor: "1 min" },
        { feature: "Check types", exit1: EXIT1_FREE_PROTOCOLS, competitor: "Service ended" },
        { feature: "SSL certificate monitoring", exit1: true, competitor: "Service ended" },
        { feature: "Public status page", exit1: "1", competitor: "Service ended" },
        { feature: "REST API and MCP", exit1: true, competitor: "Service ended" },
      ],
    },
    paid: null,
    exit1Wins: [
      "It is running. Freshping stopped on 6 March 2026.",
      "The same 50 free monitors, with no credit card.",
      "TCP, UDP, ICMP and WebSocket checks next to HTTP.",
      "SSL monitoring, a status page, a REST API and MCP access on the free plan.",
    ],
    competitorWins: [
      "Freshping's free plan checked every minute. exit1.dev Free checks every 5 minutes, and 1-minute checks start at $4/mo.",
      "It lived inside the Freshworks suite, which was handy for teams already on Freshdesk or Freshservice.",
    ],
    faq: [
      {
        question: "What is the best free Freshping alternative?",
        answer:
          "exit1.dev is the closest free match on monitor count: 50 monitors, SSL monitoring, a status page, email alerts and one webhook for Slack, Discord, Teams or your own endpoint, with no credit card. Free checks run every 5 minutes. For Freshping's 1-minute interval, Indie is $4/mo for 100 monitors.",
      },
      {
        question: "Did Freshping shut down?",
        answer:
          "Yes. Freshworks announced the retirement in January 2026 and shut the service down on 6 March 2026. Paid subscribers kept access until their subscription ended, with no renewals after that date.",
      },
      {
        question: "How do I move my Freshping monitors to exit1.dev?",
        answer:
          "List the URLs you were monitoring, bulk import them into exit1.dev, reconnect your alert channels, and send a test alert. Most teams finish in under an hour. The migration checklist covers each step.",
      },
    ],
    relatedPost: {
      slug: "freshping-shutdown-migration-checklist",
      title: "Freshping shutdown: the 60-minute migration checklist",
    },
    pricingNote:
      "Freshping no longer has a pricing page to check. The shutdown date comes from the Freshworks retirement email as reposted by customers and from the ManageEngine Site24x7 blog, checked 2026-12-05. The 50-monitor, 1-minute free plan is how Freshping was sold before it closed.",
  },

  {
    slug: "statuscake",
    name: "StatusCake",
    seoTitle: "StatusCake Alternative: 50 Free Monitors | exit1.dev",
    seoDescription:
      "A StatusCake alternative with 50 free monitors where StatusCake Free gives 10. Paid: 1,000 monitors at 15-second checks for $24/mo. Honest side by side.",
    keywords:
      "statuscake alternative, statuscake alternatives, free statuscake alternative, statuscake vs exit1, statuscake pricing",
    heroSubtitle:
      "Five times the free monitors, and 1,000 on Pro for about the price of StatusCake Superior.",
    intro:
      "Looking for a StatusCake alternative? StatusCake bundles uptime with page speed, domain and server monitoring, and its free plan stops at 10 uptime monitors. exit1.dev Free gives you 50, with SSL monitoring on all of them. At about the same monthly price, exit1.dev Pro covers 1,000 monitors at 15-second checks where StatusCake Superior covers 100 at 1 minute. StatusCake still wins on page speed and SMS credits.",
    bestKnownFor: "StatusCake is best known for a broad toolkit: uptime, page speed, domain and server monitoring.",
    verdict:
      "StatusCake is a good generalist if you want page speed and server monitoring next to uptime. exit1.dev is the stronger choice for uptime monitoring itself: 50 free monitors against 10, and 1,000 monitors at 15-second checks on Pro for $24/mo. StatusCake Superior includes 100 monitors at 1-minute checks and 75 SMS credits.",
    free: {
      exit1Plan: "exit1.dev Free",
      competitorPlan: "StatusCake Free",
      heading: "Free plans compared",
      subheading: "What each gives you for $0.",
      rows: [
        { feature: "Uptime monitors", exit1: "50", competitor: "10" },
        { feature: "Check interval", exit1: "5 min", competitor: "5 min" },
        { feature: "SSL certificate monitoring", exit1: "On every HTTPS monitor", competitor: "1 SSL monitor" },
        { feature: "Domain monitoring", exit1: "Nano and up", competitor: "1 domain monitor" },
        { feature: "Page speed monitoring", exit1: false, competitor: "1 page speed monitor" },
      ],
    },
    paid: {
      exit1Plan: "exit1.dev Pro, $24/mo",
      competitorPlan: "StatusCake Superior, about $24/mo",
      heading: "Paid plans compared",
      subheading: "exit1.dev Pro ($24/mo, $20 annual) vs StatusCake Superior ($24.49/mo, $20.41 annual).",
      rows: [
        { feature: "Uptime monitors", exit1: "1,000", competitor: "100" },
        { feature: "Minimum check interval", exit1: "15 sec", competitor: "1 min" },
        { feature: "SSL certificate monitoring", exit1: "On every HTTPS monitor", competitor: "50 SSL monitors" },
        { feature: "Domain monitoring", exit1: true, competitor: "50 domain monitors" },
        { feature: "Page speed monitoring", exit1: false, competitor: "15 page speed monitors" },
        { feature: "SMS alerts", exit1: "50 / month", competitor: "75 credits" },
        { feature: "MCP server", exit1: "Hosted, read and write", competitor: "Self-run, read-only" },
      ],
    },
    exit1Wins: [
      "50 free uptime monitors against 10.",
      "1,000 monitors on Pro against 100 on Superior, at about the same price.",
      "15-second checks on Pro. Superior checks every minute, and StatusCake Business reaches 30 seconds.",
      "SSL monitoring on every HTTPS monitor, not a separate count of SSL monitors.",
      "A hosted MCP server that can create and change checks. StatusCake's official MCP server is read-only and you run it yourself.",
    ],
    competitorWins: [
      "Page speed monitoring. exit1.dev has none.",
      "Server monitoring on paid plans.",
      "75 SMS credits on Superior against our 50 on Pro.",
      "A long track record: StatusCake has been around far longer than exit1.dev.",
    ],
    faq: [
      {
        question: "What is a good free StatusCake alternative?",
        answer:
          "exit1.dev Free gives you 50 uptime monitors at 5-minute checks, with SSL monitoring, a status page, a webhook, and API and MCP access. StatusCake Free gives 10 uptime monitors at 5 minutes, plus one SSL, one domain and one page speed monitor.",
      },
      {
        question: "Is exit1.dev cheaper than StatusCake?",
        answer:
          "Per monitor, yes. exit1.dev Pro is $24/mo ($20 annual) for 1,000 monitors at 15-second checks. StatusCake Superior is $24.49/mo ($20.41 annual) for 100 monitors at 1-minute checks. exit1.dev also has cheaper steps below that: $4/mo for 100 monitors and $9/mo for 250.",
      },
      {
        question: "What does StatusCake do that exit1.dev does not?",
        answer:
          "Page speed monitoring and server monitoring, and Superior includes more SMS credits (75 against 50). If you want those in the same tool as your uptime checks, StatusCake is the better fit.",
      },
    ],
    relatedPost: {
      slug: "statuscake-vs-free-monitoring",
      title: "StatusCake vs free monitoring: is it worth paying?",
    },
    pricingNote:
      "StatusCake figures from statuscake.com/pricing, checked 2026-12-05. The page shows local currency in some regions; the US dollar prices quoted are its listed USD prices. MCP details from github.com/StatusCakeDev/statuscake-mcp.",
  },

  {
    slug: "hyperping",
    name: "Hyperping",
    seoTitle: "Hyperping Alternative: 1,000 Monitors for $24 | exit1.dev",
    seoDescription:
      "A Hyperping alternative at the same $24/mo: 1,000 monitors against 50, and 15-second checks. The free plan gives 50 monitors against 20, with MCP access.",
    keywords:
      "hyperping alternative, hyperping alternatives, free hyperping alternative, hyperping vs exit1, hyperping pricing",
    heroSubtitle:
      "The same $24/mo buys 1,000 monitors here and 50 on Hyperping Essentials.",
    intro:
      "Looking for a Hyperping alternative? Hyperping is a clean, well-designed monitor with a strong status page, and its Essentials plan is $24/mo for 50 monitors. exit1.dev Pro costs the same and includes 1,000 monitors, 15-second checks and 50 SMS a month. The free plans differ too: 50 monitors here, 20 there. Hyperping has browser checks, which exit1.dev does not.",
    bestKnownFor: "Hyperping is best known for clean status pages and a simple, focused product.",
    verdict:
      "Hyperping is a solid pick if you want browser checks or prefer its status page. For uptime monitoring by volume, exit1.dev gives you more at every step: 50 free monitors against 20, and at $24/mo 1,000 monitors against 50, with 15-second checks, 50 SMS and 10 team seats.",
    free: {
      exit1Plan: "exit1.dev Free",
      competitorPlan: "Hyperping Free",
      heading: "Free plans compared",
      subheading: "What each gives you for $0.",
      rows: [
        { feature: "Monitors", exit1: "50", competitor: "20" },
        { feature: "Check interval", exit1: "5 min", competitor: "5 min" },
        { feature: "Check types", exit1: EXIT1_FREE_PROTOCOLS, competitor: "HTTP, port, ping, keyword" },
        { feature: "Public status page", exit1: "1", competitor: "1 (basic)" },
        { feature: "MCP server", exit1: true, competitor: "Paid plans only" },
        { feature: "Seats", exit1: "1", competitor: "1" },
      ],
    },
    paid: {
      exit1Plan: "exit1.dev Pro, $24/mo",
      competitorPlan: "Hyperping Essentials, $24/mo",
      heading: "Paid plans compared",
      subheading: "exit1.dev Pro ($24/mo, $20 annual) vs Hyperping Essentials ($24/mo, billed $290 a year).",
      rows: [
        { feature: "Monitors included", exit1: "1,000", competitor: "50" },
        { feature: "Minimum check interval", exit1: "15 sec", competitor: "30 sec" },
        { feature: "SMS alerts", exit1: "50 / month", competitor: "20 credits" },
        { feature: "Status pages", exit1: "50", competitor: "1" },
        { feature: "Custom status page domain", exit1: true, competitor: "1" },
        { feature: "Seats", exit1: "10", competitor: "3, then $7/mo each" },
        { feature: "Browser checks", exit1: false, competitor: true },
        { feature: "MCP server", exit1: true, competitor: true },
      ],
    },
    exit1Wins: [
      "1,000 monitors on Pro against 50 on Essentials, at the same $24/mo.",
      "50 free monitors against 20.",
      "15-second checks on Pro against 30 seconds on Essentials.",
      "MCP access on the free plan. Hyperping includes MCP on paid plans.",
      "10 team seats on Pro against 3 on Essentials.",
    ],
    competitorWins: [
      "Browser checks on paid plans. exit1.dev does not run a browser.",
      "Status pages are the center of Hyperping's product, and it shows in the polish.",
      "Server monitoring agents and log management in the same product.",
    ],
    faq: [
      {
        question: "What is a cheaper Hyperping alternative?",
        answer:
          "exit1.dev costs the same $24/mo as Hyperping Essentials and includes 1,000 monitors against 50, so it is cheaper per monitor by a wide margin. Hyperping's next plan, Pro, is $74/mo on annual billing for 250 monitors. exit1.dev covers 250 monitors for $9/mo on Nano.",
      },
      {
        question: "How do the free plans compare?",
        answer:
          "Hyperping Free gives 20 monitors at 5-minute checks with one basic status page. exit1.dev Free gives 50 monitors at 5-minute checks with SSL monitoring, a status page, a webhook, a REST API and MCP access.",
      },
      {
        question: "When is Hyperping the better choice?",
        answer:
          "When you need browser checks, or when the status page is the main thing you are buying and you prefer Hyperping's design. exit1.dev has no browser checks.",
      },
    ],
    relatedPost: undefined,
    pricingNote:
      "Hyperping figures from hyperping.com/pricing, checked 2026-12-05. Essentials is listed at $290 a year, shown as $24/mo.",
  },

  // Self-hosted and code-first tools. AI assistants reach for these whenever
  // someone asks for a "cheap, simple, dev-minded" monitor, so each one gets
  // an honest hosted-vs-self-hosted page.
  {
    slug: "uptime-kuma",
    name: "Uptime Kuma",
    seoTitle: "Hosted Uptime Kuma Alternative, Free Plan | exit1.dev",
    seoDescription:
      "A hosted Uptime Kuma alternative: 50 monitors free, no server or Docker to maintain, a REST API and MCP. Kuma is still better for private networks.",
    keywords:
      "uptime kuma alternative, hosted uptime kuma alternative, uptime kuma alternatives, uptime kuma hosted, uptime kuma vs exit1",
    heroSubtitle:
      "The hosted option: 50 monitors free, with no server or Docker container to keep alive.",
    intro:
      "Looking for an Uptime Kuma alternative you do not have to host? Uptime Kuma is free, MIT licensed, and checks as often as every 20 seconds, but you pay with a server and the time to keep it running. exit1.dev is the hosted version of the same idea: 50 monitors free, a REST API, and an MCP server so Claude or Cursor can set the checks up for you. Kuma is still the better pick for services behind your firewall.",
    bestKnownFor: "Uptime Kuma is best known for open-source, self-hosted uptime monitoring with a friendly UI.",
    verdict:
      "Run Uptime Kuma if you want everything on your own box, need to watch services behind your firewall, or enjoy running your own tools. Pick exit1.dev if you want the monitor to live outside the infrastructure it watches, with nothing to patch or back up. A monitor on the same VPS as your app goes down with it. exit1.dev Free covers 50 monitors at 5-minute checks, Nano gets you 30-second checks for $9/mo, and Pro gets 15-second checks for $24/mo.",
    free: {
      exit1Plan: "exit1.dev Free",
      competitorPlan: "Uptime Kuma Self-hosted",
      heading: "Hosted vs self-hosted",
      subheading: "exit1.dev's free plan next to Uptime Kuma on your own server.",
      rows: [
        { feature: "Price", exit1: "$0", competitor: "$0 plus your server" },
        { feature: "Hosting", exit1: "Hosted for you", competitor: "You run it" },
        { feature: "Monitors", exit1: "50", competitor: "No limit" },
        { feature: "Check interval", exit1: "5 min (15 sec on Pro)", competitor: "20 sec" },
        { feature: "Check types", exit1: EXIT1_FREE_PROTOCOLS, competitor: "HTTP, TCP, ping, DNS, WebSocket, Docker, push" },
        { feature: "Monitors private services", exit1: false, competitor: true },
        { feature: "Runs outside your infrastructure", exit1: true, competitor: "Only if you host it elsewhere" },
        { feature: "Notification channels", exit1: "Email, plus 1 webhook for Slack, Discord, Teams or your own", competitor: "90+ services" },
        { feature: "Status pages", exit1: "1", competitor: "Multiple, with custom domains" },
        { feature: "MCP server", exit1: "Hosted, official", competitor: "Community projects" },
        { feature: "Updates and backups", exit1: "Handled for you", competitor: "Yours to do" },
      ],
    },
    paid: null,
    exit1Wins: [
      "Nothing to host. No Docker container, no upgrades, no database to back up.",
      "The monitor runs outside your infrastructure, so it still alerts when your server or your whole provider is down.",
      "A documented REST API on every plan.",
      "A hosted MCP server on every plan: your agent creates the checks and alerts, then fires a test alert.",
      "15-second checks on Pro, and a choice of US or EU check region from Nano.",
    ],
    competitorWins: [
      "Free with no monitor limit. You only pay for the server.",
      "20-second checks at no cost. exit1.dev needs Nano ($9/mo) for 30 seconds and Pro ($24/mo) for 15.",
      "It can reach services behind your firewall. exit1.dev only checks public endpoints.",
      "90+ notification services out of the box, and your monitoring history stays on your own server.",
    ],
    faq: [
      {
        question: "Is there a hosted alternative to Uptime Kuma?",
        answer:
          "Yes. exit1.dev is a hosted uptime monitor with a free plan: 50 monitors, 5-minute checks, HTTP, TCP, UDP, ICMP and WebSocket checks, SSL monitoring, a status page, a REST API and an MCP server. You sign up and add URLs. There is no server to run.",
      },
      {
        question: "Is Uptime Kuma really free?",
        answer:
          "The software is free and MIT licensed. You still need a server to run it on, plus the time to update it and back it up. exit1.dev Indie is $4/mo for 100 monitors at 1-minute checks with nothing to maintain.",
      },
      {
        question: "Does Uptime Kuma have an MCP server?",
        answer:
          "Not an official one that we could find. Community projects wrap Uptime Kuma for AI assistants. exit1.dev ships an official hosted MCP server at app.exit1.dev/mcp/v1 on every plan, Free included, plus the exit1-mcp npm package.",
      },
      {
        question: "Should I host my uptime monitor on the same server as my app?",
        answer:
          "No. If that server or its network goes down, the monitor goes down with it and nobody gets an alert. Run Uptime Kuma on a separate machine with a different provider, or use a hosted monitor like exit1.dev that checks from outside.",
      },
    ],
    relatedPost: undefined,
    pricingNote:
      "Uptime Kuma facts from the project README at github.com/louislam/uptime-kuma, checked 2026-12-05. MCP status last checked 2026-11-14.",
  },

  {
    slug: "gatus",
    name: "Gatus",
    seoTitle: "Hosted Gatus Alternative With a Free Plan | exit1.dev",
    seoDescription:
      "A hosted Gatus alternative: 50 monitors free, set up from a dashboard, REST API or MCP. Gatus.io starts at $10/mo for 30 endpoints. Honest comparison.",
    keywords:
      "gatus alternative, hosted gatus alternative, gatus alternatives, gatus.io pricing, gatus vs exit1",
    heroSubtitle:
      "Hosted checks with a free plan, where Gatus is a YAML file on a server you run.",
    intro:
      "Looking for a Gatus alternative you do not have to host? Gatus is an open-source health dashboard for people who like monitoring in version control: you describe endpoints in YAML and run the container. exit1.dev does the core job as a hosted service with 50 monitors free, and you create checks from the dashboard, the REST API, or an MCP server. If you want config as code in Git, Gatus is the better fit.",
    bestKnownFor: "Gatus is best known for config-as-code health checks with a built-in status page.",
    verdict:
      "Gatus fits if you want monitoring defined in Git and you are happy to host it. It is free and Apache-2.0 licensed. exit1.dev fits if you want the same checks without a server: Free covers 50 monitors, and Nano gives 250 monitors at 30-second checks for $9/mo. Gatus's own managed plan starts at $10/mo for 30 endpoints at 2-minute checks.",
    free: {
      exit1Plan: "exit1.dev Free",
      competitorPlan: "Gatus Self-hosted",
      heading: "Hosted vs self-hosted",
      subheading: "exit1.dev's free plan next to Gatus on your own server.",
      rows: [
        { feature: "Price", exit1: "$0", competitor: "$0 plus your server" },
        { feature: "Hosting", exit1: "Hosted for you", competitor: "You run it" },
        { feature: "Configuration", exit1: "Dashboard, REST API or MCP", competitor: "YAML file" },
        { feature: "Monitors", exit1: "50", competitor: "No limit" },
        { feature: "Check interval", exit1: "5 min (15 sec on Pro)", competitor: "You set it" },
        { feature: "Check types", exit1: EXIT1_FREE_PROTOCOLS, competitor: "HTTP, DNS, TCP, ICMP and more" },
        { feature: "Response validation (status, body, JSON)", exit1: true, competitor: true },
        { feature: "Monitors private services", exit1: false, competitor: true },
        { feature: "Status page", exit1: "1", competitor: "Built in" },
      ],
    },
    paid: {
      exit1Plan: "exit1.dev Nano, $9/mo",
      competitorPlan: "Gatus Standard (gatus.io), $10/mo",
      heading: "Hosted vs hosted",
      subheading: "exit1.dev Nano ($9/mo, $7 annual) vs the managed Gatus.io Standard plan ($10/mo, $108 a year).",
      rows: [
        { feature: "Monitors included", exit1: "250", competitor: "30 endpoints" },
        { feature: "Minimum check interval", exit1: "30 sec", competitor: "2 min" },
        { feature: "Status pages", exit1: "5", competitor: "1" },
        { feature: "Free plan", exit1: "50 monitors", competitor: "Explore only, no published page" },
        { feature: "Free trial", exit1: "7 days", competitor: "7 days" },
      ],
    },
    exit1Wins: [
      "Nothing to host or upgrade, and the checks run from outside your infrastructure.",
      "250 monitors at 30-second checks for $9/mo. Gatus.io Standard gives 30 endpoints at 2 minutes for $10/mo.",
      "A REST API and a hosted MCP server on every plan, so an agent can create checks and alerts for you.",
      "A dashboard for the people on your team who will never open a YAML file.",
    ],
    competitorWins: [
      "Monitoring as a YAML file in Git, reviewed and deployed like the rest of your config.",
      "Free and open source with no monitor limit when you host it yourself.",
      "Test suites that chain several endpoints and pass values between them.",
      "It can reach services behind your firewall. exit1.dev only checks public endpoints.",
    ],
    faq: [
      {
        question: "Is there a hosted alternative to Gatus?",
        answer:
          "Yes. exit1.dev is a hosted uptime monitor with a free plan of 50 monitors, plus a REST API and MCP server for people who want to script their setup. Gatus also sells its own managed service at gatus.io, starting at $10/mo for one status page with 30 endpoints at 2-minute checks.",
      },
      {
        question: "Can I keep monitoring as code with exit1.dev?",
        answer:
          "You can script it. Every plan includes the REST API with full create, update and delete for checks, so a deploy script or CI job can keep monitors in sync with your services. There is no YAML file format like Gatus has.",
      },
      {
        question: "When is Gatus the better choice?",
        answer:
          "When you want your monitoring config in Git, need to check services inside a private network, or want multi-step test suites. Gatus is free to self-host with no monitor limit.",
      },
    ],
    relatedPost: undefined,
    pricingNote:
      "Gatus.io plan figures from gatus.io/pricing, checked 2026-12-05. Self-hosted Gatus is free under the Apache-2.0 license (github.com/TwiN/gatus).",
  },

  {
    slug: "checkly",
    name: "Checkly",
    seoTitle: "Checkly Alternative for Uptime Monitoring | exit1.dev",
    seoDescription:
      "A Checkly alternative for teams that only need uptime: 50 monitors free against 10, and 1,000 for $24/mo against 50. Checkly keeps the Playwright checks.",
    keywords:
      "checkly alternative, checkly alternatives, cheaper checkly alternative, checkly pricing, checkly vs exit1",
    heroSubtitle:
      "Flat-priced uptime monitoring, where Checkly meters check runs and adds Playwright.",
    intro:
      "Looking for a Checkly alternative? Checkly is a synthetic monitoring platform built around Playwright: you write browser and API checks as code and pay by the number of check runs. exit1.dev does one job, uptime, SSL and API monitoring, at a flat price per plan. If you only need to know that your site and API are up, you get five times the free monitors here. If you need browser checks, stay with Checkly.",
    bestKnownFor: "Checkly is best known for Playwright-based synthetic monitoring as code.",
    verdict:
      "Checkly is the right tool when you need to script real user flows, like logging in and checking out, in a headless browser. For uptime and API checks, exit1.dev gives you more for the same money: 50 monitors free against Checkly's 10, and 1,000 monitors at 15-second checks on Pro for $24/mo against 50 uptime monitors at 1-minute checks on Checkly Starter.",
    free: {
      exit1Plan: "exit1.dev Free",
      competitorPlan: "Checkly Hobby",
      heading: "Free plans compared",
      subheading: "What each gives you for $0.",
      rows: [
        { feature: "Uptime monitors", exit1: "50", competitor: "10" },
        { feature: "Uptime check interval", exit1: "5 min", competitor: "2 min" },
        { feature: "API checks", exit1: "Included in the 50 monitors", competitor: "10,000 runs / month" },
        { feature: "Browser checks (Playwright)", exit1: false, competitor: "1,000 runs / month" },
        { feature: "Data retention", exit1: "60 days", competitor: "7 days raw, 30 days aggregated" },
        { feature: "Users", exit1: "1", competitor: "1" },
        { feature: "MCP server", exit1: true, competitor: true },
      ],
    },
    paid: {
      exit1Plan: "exit1.dev Pro, $24/mo",
      competitorPlan: "Checkly Starter, $24/mo",
      heading: "Paid plans compared",
      subheading: "exit1.dev Pro ($24/mo, $20 annual) vs Checkly Starter ($24/mo, billed annually).",
      rows: [
        { feature: "Uptime monitors", exit1: "1,000", competitor: "50" },
        { feature: "Minimum uptime check interval", exit1: "15 sec", competitor: "1 min" },
        { feature: "API check runs", exit1: "Not metered", competitor: "25,000 / month" },
        { feature: "Browser checks (Playwright)", exit1: false, competitor: "3,000 runs / month" },
        { feature: "Users", exit1: "10", competitor: "3" },
        { feature: "MCP server", exit1: true, competitor: true },
      ],
    },
    exit1Wins: [
      "50 uptime monitors on the free plan against Checkly's 10.",
      "1,000 monitors at 15-second checks on Pro for $24/mo. Checkly Starter gives 50 at 1 minute for the same price.",
      "Flat pricing. A check that runs every 15 seconds costs the same as one that runs every 5 minutes.",
      "10 team seats on Pro against 3 users on Starter.",
    ],
    competitorWins: [
      "Playwright browser checks for multi-step user flows. exit1.dev has no browser checks.",
      "Monitoring as code: checks live in your repo and deploy from the Checkly CLI in CI.",
      "A faster free interval: 2 minutes against our 5.",
    ],
    faq: [
      {
        question: "What is a cheaper Checkly alternative for uptime monitoring?",
        answer:
          "exit1.dev. Pro is $24/mo for 1,000 monitors at 15-second checks. Checkly Starter is $24/mo billed annually for 50 uptime monitors at 1-minute checks, plus metered API and browser check runs. If you need Playwright browser checks, Checkly is the one that has them.",
      },
      {
        question: "Does exit1.dev do browser or Playwright checks?",
        answer:
          "No. exit1.dev checks HTTP, TCP, UDP, ICMP and WebSocket endpoints and validates status codes, headers, body text and JSON. It does not run a browser. For scripted login or checkout flows, use Checkly.",
      },
      {
        question: "How do the free plans compare?",
        answer:
          "Checkly Hobby gives 10 uptime monitors at 2-minute checks, 10,000 API check runs and 1,000 browser check runs a month. exit1.dev Free gives 50 monitors at 5-minute checks with no run metering, plus SSL monitoring, a status page, the REST API and MCP access.",
      },
    ],
    relatedPost: undefined,
    pricingNote:
      "Checkly figures from checklyhq.com/pricing, checked 2026-12-05. Checkly's listed prices are for annual billing.",
  },

  {
    slug: "site24x7",
    name: "Site24x7",
    seoTitle: "Site24x7 Alternative: Simple Flat Pricing | exit1.dev",
    seoDescription:
      "A Site24x7 alternative for teams that only need uptime: 50 free monitors with email or Slack alerts and every protocol, then 250 for $9/mo. No add-on packs.",
    keywords:
      "site24x7 alternative, site24x7 alternatives, free site24x7 alternative, site24x7 pricing, site24x7 vs exit1",
    heroSubtitle:
      "Uptime monitoring without the plan matrix: four plans, one price each, no add-on packs.",
    intro:
      "Looking for a Site24x7 alternative? Site24x7 (from ManageEngine) is a full observability suite: websites, servers, networks, applications and real user monitoring, sold as plans plus add-on packs. If all you need is uptime, SSL and API monitoring, exit1.dev is much simpler. Both have 50 free monitors at 5-minute checks. exit1.dev Free adds one webhook for Slack, Discord, Teams or your own endpoint, where the Site24x7 free plan alerts by email only.",
    bestKnownFor: "Site24x7 is best known for all-in-one monitoring: websites, servers, networks and applications.",
    verdict:
      "Choose Site24x7 if you want one vendor for servers, networks, applications and websites, and you are fine with a plan matrix. Choose exit1.dev if you want uptime monitoring that takes a minute to price: 50 monitors free, 250 at 30-second checks for $9/mo, 1,000 at 15 seconds for $24/mo. Site24x7 Web Uptime is $10/mo for 25 websites at 1-minute checks.",
    free: {
      exit1Plan: "exit1.dev Free",
      competitorPlan: "Site24x7 Free",
      heading: "Free plans compared",
      subheading: "What each gives you for $0.",
      rows: [
        { feature: "Monitors", exit1: "50", competitor: "50" },
        { feature: "Check interval", exit1: "5 min", competitor: "5 min" },
        { feature: "Check types", exit1: EXIT1_FREE_PROTOCOLS, competitor: "HTTP, HTTPS, ping" },
        { feature: "SSL certificate check", exit1: true, competitor: true },
        { feature: "Alerts", exit1: "Email, plus 1 webhook for Slack, Discord, Teams or your own", competitor: "Email only" },
        { feature: "Public status page", exit1: "1", competitor: "1" },
      ],
    },
    paid: {
      exit1Plan: "exit1.dev Nano, $9/mo",
      competitorPlan: "Site24x7 Web Uptime, $10/mo",
      heading: "Paid plans compared",
      subheading: "exit1.dev Nano ($9/mo, $7 annual) vs Site24x7 Web Uptime ($10/mo, $9 annual).",
      rows: [
        { feature: "Monitors included", exit1: "250", competitor: "25 websites" },
        { feature: "Extra monitors", exit1: "1,000 on Pro, $24/mo", competitor: "$18/mo per 50" },
        { feature: "Minimum check interval", exit1: "30 sec", competitor: "1 min" },
        { feature: "Status pages", exit1: "5", competitor: "3" },
        { feature: "SMS alerts", exit1: "Pro only (50 / month)", competitor: true },
        { feature: "Data retention", exit1: "1 year (3 years on Pro)", competitor: "2 years" },
        { feature: "Users", exit1: "1 (10 on Pro)", competitor: "Up to 10" },
        { feature: "Server, network and app monitoring", exit1: false, competitor: "Other plans" },
      ],
    },
    exit1Wins: [
      "One webhook on the free plan, for Slack, Discord, Teams or your own endpoint. Site24x7 Free alerts by email only.",
      "TCP, UDP and WebSocket checks on the free plan.",
      "250 monitors at 30-second checks for $9/mo. Web Uptime is $10/mo for 25 websites at 1 minute.",
      "Four plans with one price each. No add-on packs to work out.",
      "A REST API and MCP server on every plan, Free included.",
    ],
    competitorWins: [
      "Far broader coverage: servers, networks, cloud, applications and real user monitoring in one suite.",
      "SMS alerts and up to 10 users on the $10 Web Uptime plan. exit1.dev has SMS and team seats on Pro only.",
      "2 years of data on Web Uptime against 1 year on Nano.",
      "More than 130 monitoring locations.",
    ],
    faq: [
      {
        question: "What is a simpler Site24x7 alternative for uptime monitoring?",
        answer:
          "exit1.dev. It only does uptime, SSL, domain and API monitoring, and it has four plans with flat prices: Free (50 monitors), Indie at $4/mo (100), Nano at $9/mo (250) and Pro at $24/mo (1,000). There are no monitor packs or add-ons to calculate.",
      },
      {
        question: "How do the free plans compare?",
        answer:
          "Both cover 50 monitors at 5-minute checks with one public status page. Site24x7 Free checks HTTP, HTTPS and ping and alerts by email. exit1.dev Free also checks TCP, UDP and WebSocket endpoints and alerts by email and one webhook, which can go to Slack, Discord or Teams, with API and MCP access.",
      },
      {
        question: "When is Site24x7 the better choice?",
        answer:
          "When you need more than uptime. Site24x7 monitors servers, networks, cloud services and applications and has real user monitoring. exit1.dev does none of that. If you want one tool for the whole stack, Site24x7 is the better fit.",
      },
    ],
    relatedPost: undefined,
    pricingNote:
      "Site24x7 figures from site24x7.com/site24x7-pricing.html and site24x7.com/free-website-monitoring-tool.html, checked 2026-12-05.",
  },

  {
    slug: "cronitor",
    name: "Cronitor",
    seoTitle: "Cronitor Alternative: 50 Free Monitors | exit1.dev",
    seoDescription:
      "A Cronitor alternative with flat pricing: 50 free monitors against 5, heartbeat and uptime checks included, 250 monitors for $9/mo. Cronitor bills $2 each.",
    keywords:
      "cronitor alternative, cronitor alternatives, free cronitor alternative, cronitor pricing, cronitor vs exit1",
    heroSubtitle:
      "Flat plans with 50 free monitors, where Cronitor gives 5 free and bills $2 per monitor.",
    intro:
      "Looking for a Cronitor alternative? Cronitor monitors cron jobs, heartbeats, websites and APIs, with 5 monitors free and $2 a month for each monitor after that. exit1.dev covers uptime, API and heartbeat checks on flat plans: 50 monitors free, 250 for $9/mo. Past a handful of monitors the flat price is much lower. Cronitor is still the deeper tool for cron jobs, and it is cheaper if you only need a few fast monitors.",
    bestKnownFor: "Cronitor is best known for cron job and heartbeat monitoring.",
    verdict:
      "Cronitor is the stronger pick if cron jobs are your main worry, or if you only need a handful of monitors with 30-second checks. exit1.dev is the better deal once you have more than a few: 50 free monitors against 5, and flat plans where 250 monitors cost $9/mo. At Cronitor's list price of $2 per monitor, 250 monitors would be $500/mo.",
    free: {
      exit1Plan: "exit1.dev Free",
      competitorPlan: "Cronitor Hacker",
      heading: "Free plans compared",
      subheading: "What each gives you for $0.",
      rows: [
        { feature: "Monitors", exit1: "50", competitor: "5" },
        { feature: "Fastest check interval", exit1: "5 min", competitor: "5 min" },
        { feature: "Uptime and API checks", exit1: true, competitor: true },
        { feature: "Heartbeat (cron) checks", exit1: true, competitor: true },
        { feature: "Alerts", exit1: "Email, plus 1 webhook for Slack, Discord, Teams or your own", competitor: "Email, Slack, Discord, Teams, webhooks" },
        { feature: "Public status page", exit1: "1", competitor: "1, with 50 subscribers" },
        { feature: "Users", exit1: "1", competitor: "1" },
      ],
    },
    paid: {
      exit1Plan: "exit1.dev Nano, $9/mo",
      competitorPlan: "Cronitor Business, $2 per monitor",
      heading: "Paid plans compared",
      subheading: "exit1.dev Nano ($9/mo flat, $7 annual) vs Cronitor Business ($2/mo for each monitor).",
      rows: [
        { feature: "Pricing model", exit1: "Flat price per plan", competitor: "$2/mo per monitor" },
        { feature: "Price for 50 monitors", exit1: "$9/mo", competitor: "$100/mo" },
        { feature: "Price for 250 monitors", exit1: "$9/mo", competitor: "$500/mo" },
        { feature: "Fastest check interval", exit1: "30 sec (15 sec on Pro)", competitor: "30 sec" },
        { feature: "SMS alerts", exit1: "Pro only (50 / month)", competitor: true },
        { feature: "Status pages", exit1: "5", competitor: "1, branded page $25/mo" },
        { feature: "Browser checks", exit1: false, competitor: "$1 per 1,000 runs" },
      ],
    },
    exit1Wins: [
      "50 free monitors against 5.",
      "Flat pricing. 250 monitors cost $9/mo on Nano. At $2 a monitor that is $500/mo on Cronitor Business.",
      "15-second checks on Pro. Cronitor's fastest listed interval is 30 seconds.",
      "5 status pages on Nano and 50 on Pro. Cronitor includes 1 and charges $25/mo for a branded page.",
      "An MCP server on every plan, so your agent can add a heartbeat for a new cron job.",
    ],
    competitorWins: [
      "Cron jobs are Cronitor's home turf, with more job-level detail than a plain heartbeat check.",
      "Cheaper for a few fast monitors: at $2 each, a handful with 30-second checks costs less than our $9 Nano plan.",
      "SMS alerts on the Business plan. exit1.dev has SMS on Pro only.",
      "Synthetic browser checks and web analytics as add-ons. exit1.dev has neither.",
    ],
    faq: [
      {
        question: "What is a cheaper Cronitor alternative?",
        answer:
          "exit1.dev, once you have more than a handful of monitors. Cronitor Business is $2/mo per monitor, so 50 monitors cost $100/mo. exit1.dev covers 50 monitors free, 100 for $4/mo, 250 for $9/mo and 1,000 for $24/mo. For a handful of monitors at 30-second checks, Cronitor can be cheaper.",
      },
      {
        question: "Does exit1.dev monitor cron jobs?",
        answer:
          "Yes, with heartbeat checks. exit1.dev gives each job a ping URL, and if the ping does not arrive within the interval the check goes down and you get an alert. Heartbeat checks are on every plan. Cronitor goes deeper on cron jobs specifically.",
      },
      {
        question: "How do the free plans compare?",
        answer:
          "Cronitor Hacker gives 5 monitors for one user, with 5-minute checks at the fastest, email and chat alerts and one status page. exit1.dev Free gives 50 monitors at 5-minute checks, with email alerts, one webhook for Slack, Discord or Teams, SSL monitoring, a status page, a REST API and MCP access.",
      },
    ],
    relatedPost: {
      slug: "cronjob-monitoring-playbook-free-scheduled-task-observability",
      title: "The cron job monitoring playbook",
    },
    pricingNote:
      "Cronitor figures from cronitor.io/pricing, checked 2026-12-05. exit1.dev heartbeat checks are documented at docs.exit1.dev/monitoring/heartbeats.",
  },

  {
    slug: "healthchecks-io",
    name: "Healthchecks.io",
    seoTitle: "Healthchecks.io Alternative With Uptime Checks | exit1.dev",
    seoDescription:
      "A Healthchecks.io alternative that watches cron jobs and websites in one place: 50 free monitors, heartbeat pings plus HTTP, TCP and SSL checks.",
    keywords:
      "healthchecks.io alternative, healthchecks alternative, healthchecks.io alternatives, healthchecks io vs exit1, cron monitoring alternative",
    heroSubtitle:
      "Cron heartbeats and website checks in one tool, where Healthchecks.io does heartbeats only.",
    intro:
      "Looking for a Healthchecks.io alternative? Healthchecks.io does one thing well: it listens for pings from your cron jobs and alerts when one goes missing. It does not check websites from the outside. exit1.dev does both: heartbeat checks for jobs, plus HTTP, TCP, UDP, ICMP, WebSocket and SSL checks for everything public, with 50 monitors free. If cron jobs are all you monitor, or you want to self-host, Healthchecks.io is the better pick.",
    bestKnownFor: "Healthchecks.io is best known for simple, open-source cron job monitoring.",
    verdict:
      "Stay with Healthchecks.io if you only monitor cron jobs, want open-source software you can self-host, or want phone call alerts. Move to exit1.dev if you want cron heartbeats and website uptime in one place: 50 monitors free against 20 jobs, and 1,000 monitors with SMS for $24/mo. Healthchecks.io Business is $20/mo for 100 jobs.",
    free: {
      exit1Plan: "exit1.dev Free",
      competitorPlan: "Healthchecks.io Hobbyist",
      heading: "Free plans compared",
      subheading: "What each gives you for $0.",
      rows: [
        { feature: "Monitors", exit1: "50", competitor: "20 jobs" },
        { feature: "Heartbeat (cron) checks", exit1: true, competitor: true },
        { feature: "Website and API uptime checks", exit1: true, competitor: false },
        { feature: "SSL certificate monitoring", exit1: true, competitor: false },
        { feature: "History", exit1: "60 days", competitor: "100 log entries per job" },
        { feature: "Open source, self-hostable", exit1: false, competitor: true },
      ],
    },
    paid: {
      exit1Plan: "exit1.dev Pro, $24/mo",
      competitorPlan: "Healthchecks.io Business, $20/mo",
      heading: "Paid plans compared",
      subheading: "exit1.dev Pro ($24/mo, $20 annual) vs Healthchecks.io Business ($20/mo, $16 annual).",
      rows: [
        { feature: "Monitors included", exit1: "1,000", competitor: "100 jobs" },
        { feature: "Website and API uptime checks", exit1: true, competitor: false },
        { feature: "SMS alerts", exit1: "50 / month", competitor: "50 SMS or WhatsApp credits" },
        { feature: "Phone call alerts", exit1: false, competitor: "20 credits" },
        { feature: "History", exit1: "3 years", competitor: "1,000 log entries per job" },
      ],
    },
    exit1Wins: [
      "Website, API, port and SSL checks next to heartbeat checks. Healthchecks.io only listens for pings.",
      "50 free monitors against 20 jobs.",
      "1,000 monitors on Pro for $24/mo. Healthchecks.io Business Plus is $80/mo for 1,000 jobs.",
      "Cheap steps in between: $4/mo for 100 monitors and $9/mo for 250.",
      "A hosted MCP server and REST API on every plan.",
    ],
    competitorWins: [
      "Open source under the BSD 3-clause license, and you can self-host it. exit1.dev is hosted only.",
      "Built only for cron jobs, so every feature serves that one job.",
      "Phone call alerts on Business. exit1.dev has no voice calls.",
      "A $5/mo Supporter plan, and a free Business plan for open-source projects and nonprofits.",
      "25+ notification integrations.",
    ],
    faq: [
      {
        question: "Is there a Healthchecks.io alternative that also monitors websites?",
        answer:
          "Yes. exit1.dev has heartbeat checks for cron jobs and also checks websites, APIs, ports and SSL certificates from the outside. Healthchecks.io listens for pings from your jobs and does not probe URLs. The exit1.dev free plan covers 50 monitors of any type.",
      },
      {
        question: "How do heartbeat checks work on exit1.dev?",
        answer:
          "You create a heartbeat check and get a unique ping URL. Your job calls that URL when it finishes. If no ping arrives within the interval you set, the check goes down and you get an alert. The shortest interval is 5 minutes on Free, 1 minute on Indie, 30 seconds on Nano and 15 seconds on Pro.",
      },
      {
        question: "When is Healthchecks.io the better choice?",
        answer:
          "When cron jobs are all you monitor, when you want to self-host an open-source tool, or when you need phone call alerts. Its free Hobbyist plan covers 20 jobs, and Business is $20/mo for 100 jobs with SMS, WhatsApp and phone credits.",
      },
    ],
    relatedPost: {
      slug: "cronjob-monitoring-playbook-free-scheduled-task-observability",
      title: "The cron job monitoring playbook",
    },
    pricingNote:
      "Healthchecks.io figures from healthchecks.io/pricing and github.com/healthchecks/healthchecks, checked 2026-12-05. exit1.dev heartbeat checks are documented at docs.exit1.dev/monitoring/heartbeats.",
  },

  {
    slug: "cronhub",
    name: "Cronhub",
    seoTitle: "Cronhub Alternative for Cron Job Alerts | exit1.dev",
    seoDescription:
      "Cronhub closed on 30 June 2026. exit1.dev can take over the monitoring half: your job calls an address, and you get an alert if the call does not come.",
    keywords:
      "cronhub alternative, cronhub alternatives, cronhub replacement, cronhub shutdown, cronhub shutting down, cron job monitoring",
    heroSubtitle:
      "Cronhub closed on 30 June 2026. We can take over the monitoring half.",
    intro:
      "Looking for a Cronhub alternative? Cronhub did two things: it started jobs on a schedule, and it told you when a job did not run. exit1.dev does the second. Your job calls a web address when it is done, and you get an alert if the call does not come. This is called a heartbeat check. It is on every plan, Free included, with up to 50 monitors. We do not run jobs for you.",
    bestKnownFor: "Cronhub was known for scheduling and monitoring cron jobs in one place.",
    discontinuedNote:
      "Cronhub closed on 30 June 2026 and said all data would be deleted after that date. If a script still calls a cronhub.io address, nobody is listening. If Cronhub started the job, the job no longer runs.",
    verdict:
      "Move to exit1.dev if you want to know when a job goes silent, and want your websites watched in the same place. If Cronhub also started your jobs, you need a scheduler too, for example cron on your own server. If you need cron expressions, a grace period or an alert when a job runs too long, a tool built only for cron jobs fits better. Look at Cronitor or Healthchecks.io.",
    free: null,
    paid: {
      exit1Plan: "exit1.dev Indie, $4/mo",
      competitorPlan: "Cronhub Developer (closed)",
      heading: "Plans compared",
      subheading: "exit1.dev Indie next to Cronhub's smallest paid plan, as it was listed in August 2025.",
      rows: [
        { feature: "Status", exit1: "Running", competitor: "Closed 30 June 2026" },
        { feature: "Price", exit1: "$4/mo", competitor: "$19/mo" },
        { feature: "Job monitors", exit1: "100", competitor: "10" },
        { feature: "Alert when a job does not call in", exit1: true, competitor: true },
        { feature: "Starts your jobs on a schedule", exit1: false, competitor: "5 schedulers" },
        { feature: "Alert when a job runs too long", exit1: false, competitor: true },
        { feature: "How a missed run is found", exit1: "A fixed interval", competitor: "The schedule of the job" },
        { feature: "Email and Slack alerts", exit1: true, competitor: true },
        { feature: "Webhooks", exit1: "3, Slack included", competitor: true },
        { feature: "SMS alerts", exit1: "Pro only (50 / month)", competitor: true },
        { feature: "Website, port and SSL checks", exit1: true, competitor: "Not on its page" },
      ],
    },
    exit1Wins: [
      "It is running. Cronhub stopped on 30 June 2026.",
      "Heartbeat checks on the Free plan, up to 50 monitors with no card.",
      "100 monitors for $4/mo, where Cronhub listed 10 for $19.",
      "Your websites, APIs, ports and SSL certificates are checked in the same place.",
      "Your job can send a status, a run time and a message with each call. You see them in the history.",
    ],
    competitorWins: [
      "It started jobs on a schedule. We do not.",
      "It knew the schedule of each job. We only know how long it is since the last call.",
      "It told you when a job ran longer than expected. We store the run time if you send it, but do not alert on it.",
      "SMS alerts on every paid plan. We have SMS on Pro only.",
    ],
    faq: [
      {
        question: "Is Cronhub closed?",
        answer:
          "Yes. The notice on cronhub.io said it would shut down on 30 June 2026, that paid subscriptions would be cancelled on 31 May 2026, and that all data would be deleted after 30 June. On 23 December 2026 the site no longer answered.",
      },
      {
        question: "What does a heartbeat check do?",
        answer:
          "You get a secret web address for each job. The job calls it when it has finished. If no call has come within the interval you chose, the check goes down and you get an alert. Before the first call the check stays quiet.",
      },
      {
        question: "Can exit1.dev run my jobs on a schedule?",
        answer:
          "No. We only listen for the call. If Cronhub started your jobs, you need something else to start them, such as cron on your own server or the scheduler your hosting has.",
      },
      {
        question: "Which intervals can I use for a cron job?",
        answer:
          "In the app: steps up to 24 hours, with 1, 2, 3, 6, 8 and 12 hours on the way. The shortest is 5 minutes on Free, 1 minute on Indie, 30 seconds on Nano and 15 seconds on Pro. The API takes any number of minutes above that, which you need for weekly jobs, or for a daily job that does not finish at the same time each day. There are no cron expressions. We look once per interval, give or take 20%, so the alert comes between 1 and 2.2 intervals after the last call. For a job that runs every 12 hours, that is 12 to 27 hours.",
      },
      {
        question: "When does another tool fit better?",
        answer:
          "When you need cron expressions, a grace period or alerts on slow runs. Cronitor and Healthchecks.io are built for cron jobs. We have a page on each, with prices.",
      },
    ],
    relatedPost: {
      slug: "cronjob-monitoring-playbook-free-scheduled-task-observability",
      title: "The cron job monitoring playbook",
    },
    pricingNote:
      "The closing date is from the notice on cronhub.io, archived 3 June 2026. Cronhub's prices and features are from its front page, archived 29 August 2025. exit1.dev heartbeat checks are documented at docs.exit1.dev/monitoring/heartbeats. Checked 2026-12-23.",
    sources: [
      { label: "Cronhub's notice", href: "https://web.archive.org/web/20260603170001/https://cronhub.io/" },
      { label: "Cronhub's prices", href: "https://web.archive.org/web/20250829213950/https://cronhub.io/" },
      { label: "Heartbeat docs", href: "https://docs.exit1.dev/monitoring/heartbeats" },
    ],
    move: {
      heading: "How to move from Cronhub",
      steps: [
        "Search your scripts and crontabs for cronhub.io. Each hit is a job that nobody watches now.",
        "In exit1.dev, open Checks, then Add Check, and choose Beat. Make one check per job and pick its interval. The app has steps up to 24 hours, such as 2, 6 and 12 hours. Set anything in between, or longer, through the API.",
        "Copy the address from the check and put it where the old Cronhub address was, at the end of the script. Call it only when the job went well.",
        "Open Emails, add your address and send a test email.",
        "Run each job once. The check starts watching at the first call.",
      ],
      note: "Did Cronhub start the job? Then set up a scheduler first.",
    },
    planCta: INDIE_CTA,
  },

  {
    slug: "instatus",
    name: "Instatus",
    seoTitle: "Instatus Alternative: Monitoring First | exit1.dev",
    seoDescription:
      "An Instatus alternative built around the monitoring: 50 free monitors against 15, and 1,000 for $24/mo with a status page. Instatus leads on on-call.",
    keywords:
      "instatus alternative, instatus alternatives, free instatus alternative, instatus pricing, instatus vs exit1",
    heroSubtitle:
      "More monitors at every price, where Instatus leads on status pages and on-call.",
    intro:
      "Looking for an Instatus alternative? Instatus started as a status page product and added monitoring and on-call around it. exit1.dev starts from the monitoring and includes status pages. That shows in the numbers: 50 free monitors here against 15, and 1,000 monitors on Pro for $24/mo against 50 on Instatus Pro for $20. Instatus gives you more for the status page itself: subscribers, on-call and bigger teams.",
    bestKnownFor: "Instatus is best known for fast, good-looking status pages.",
    verdict:
      "Pick Instatus if the status page is the product you are buying: it has subscriber lists, on-call schedules and room for a large team, and its free plan checks every 2 minutes. Pick exit1.dev if you need more monitors: 50 free against 15, and 1,000 at 15-second checks for $24/mo. Instatus Pro is $20/mo for 50 monitors, and its next step is $300/mo.",
    free: {
      exit1Plan: "exit1.dev Free",
      competitorPlan: "Instatus Starter",
      heading: "Free plans compared",
      subheading: "What each gives you for $0.",
      rows: [
        { feature: "Monitors", exit1: "50", competitor: "15" },
        { feature: "Check interval", exit1: "5 min", competitor: "2 min" },
        { feature: "Alerts", exit1: "Email, plus 1 webhook for Slack, Discord, Teams or your own", competitor: "Email" },
        { feature: "Public status page", exit1: "1", competitor: true },
        { feature: "Team members", exit1: "1", competitor: "5" },
        { feature: "On-call members", exit1: false, competitor: "2" },
      ],
    },
    paid: {
      exit1Plan: "exit1.dev Pro, $24/mo",
      competitorPlan: "Instatus Pro, $20/mo",
      heading: "Paid plans compared",
      subheading: "exit1.dev Pro ($24/mo, $20 annual) vs Instatus Pro ($20/mo, $15 on yearly billing).",
      rows: [
        { feature: "Monitors included", exit1: "1,000", competitor: "50" },
        { feature: "Minimum check interval", exit1: "15 sec", competitor: "30 sec" },
        { feature: "SMS alerts", exit1: "50 / month", competitor: true },
        { feature: "Custom status page domain", exit1: true, competitor: true },
        { feature: "Team members", exit1: "10", competitor: "50" },
        { feature: "On-call members", exit1: false, competitor: "20" },
        { feature: "Next plan up", exit1: "None needed up to 1,000 monitors", competitor: "Business, $300/mo for 1,000 monitors" },
      ],
    },
    exit1Wins: [
      "50 free monitors against 15.",
      "1,000 monitors on Pro for $24/mo. Instatus Pro covers 50, and 1,000 monitors needs Business at $300/mo.",
      "15-second checks on Pro against 30 seconds.",
      "One webhook on the free plan, for Slack, Discord, Teams or your own endpoint. Instatus Starter alerts by email.",
      "Small paid steps: $4/mo for 100 monitors and $9/mo for 250.",
    ],
    competitorWins: [
      "The status page is the core product: subscriber lists of 200 on free and 5,000 on Pro.",
      "On-call schedules on every plan. exit1.dev has no on-call.",
      "Bigger teams: 5 members on free and 50 on Pro, against 10 seats on exit1.dev Pro.",
      "A faster free interval: 2 minutes against our 5.",
      "A custom status page domain for $20/mo, a little less than exit1.dev Pro.",
    ],
    faq: [
      {
        question: "What is a good Instatus alternative with more monitors?",
        answer:
          "exit1.dev. The free plan covers 50 monitors against 15 on Instatus Starter. Pro is $24/mo for 1,000 monitors at 15-second checks, with 50 status pages and a custom domain. Instatus Pro is $20/mo for 50 monitors, and 1,000 monitors needs its $300/mo Business plan.",
      },
      {
        question: "Does exit1.dev have status pages like Instatus?",
        answer:
          "Yes. Every plan includes a public status page fed by your checks: 1 on Free and Indie, 5 on Nano, 50 on Pro. Branding starts on Indie and custom domains on Pro. Instatus goes further on the status page itself, with larger subscriber lists and on-call.",
      },
      {
        question: "When is Instatus the better choice?",
        answer:
          "When the status page and incident communication are the main thing you need, when you want on-call schedules in the same tool, or when you have a large team. Its free plan also checks every 2 minutes where ours checks every 5.",
      },
    ],
    relatedPost: undefined,
    pricingNote:
      "Instatus figures from instatus.com/pricing, checked 2026-12-05. Pro is listed at $20/mo, or $15/mo on yearly billing.",
  },

  {
    slug: "hetrixtools",
    name: "HetrixTools",
    seoTitle: "HetrixTools Alternative: 50 Free Monitors | exit1.dev",
    seoDescription:
      "A HetrixTools alternative with 50 free monitors against 15, and 250 monitors for $9/mo. HetrixTools wins on free 1-minute checks and blacklist monitoring.",
    keywords:
      "hetrixtools alternative, hetrixtools alternatives, free hetrixtools alternative, hetrixtools pricing, hetrixtools vs exit1",
    heroSubtitle:
      "More monitors per dollar, where HetrixTools wins on free 1-minute checks and blacklists.",
    intro:
      "Looking for a HetrixTools alternative? HetrixTools gives you 15 free uptime monitors with 1-minute checks from 4 locations, plus server agents and IP blacklist monitoring. exit1.dev gives you 50 free monitors at 5-minute checks, and paid plans with far more monitors per dollar: 250 for $9/mo where HetrixTools Professional gives 30 for $9.95. If free 1-minute checks or blacklist monitoring matter most, HetrixTools is the better pick.",
    bestKnownFor: "HetrixTools is best known for uptime monitoring paired with IP blacklist monitoring.",
    verdict:
      "HetrixTools is hard to beat if you have up to 15 sites and want 1-minute checks from several locations for free, or if you run mail servers and need blacklist monitoring. exit1.dev is the better fit once you outgrow 15 monitors: 50 free, 250 at 30-second checks for $9/mo, and 1,000 at 15 seconds for $24/mo. HetrixTools tops out at 200 monitors for $49.95/mo.",
    free: {
      exit1Plan: "exit1.dev Free",
      competitorPlan: "HetrixTools Free",
      heading: "Free plans compared",
      subheading: "What each gives you for $0.",
      rows: [
        { feature: "Uptime monitors", exit1: "50", competitor: "15" },
        { feature: "Check interval", exit1: "5 min", competitor: "1 min" },
        { feature: "Check locations", exit1: "1, plus a second to confirm failures", competitor: "4 of 12" },
        { feature: "SSL certificate monitoring", exit1: true, competitor: true },
        { feature: "Server monitoring agent", exit1: false, competitor: "15 servers" },
        { feature: "Blacklist monitoring", exit1: false, competitor: "32 monitors" },
        { feature: "SMS alerts", exit1: false, competitor: false },
        { feature: "Account condition", exit1: "None", competitor: "Log in every 90 days" },
      ],
    },
    paid: {
      exit1Plan: "exit1.dev Nano, $9/mo",
      competitorPlan: "HetrixTools Professional, $9.95/mo",
      heading: "Paid plans compared",
      subheading: "exit1.dev Nano ($9/mo, $7 annual) vs HetrixTools Professional ($9.95/mo, $99.95 a year).",
      rows: [
        { feature: "Uptime monitors", exit1: "250", competitor: "30" },
        { feature: "Minimum check interval", exit1: "30 sec", competitor: "1 min" },
        { feature: "Check locations", exit1: "US or EU, the other confirms failures", competitor: "6 of 12" },
        { feature: "SMS alerts", exit1: "Pro only (50 / month)", competitor: "25 credits / month" },
        { feature: "Server monitoring agent", exit1: false, competitor: "30 servers" },
        { feature: "Largest plan", exit1: "Pro: 1,000 monitors, $24/mo", competitor: "Enterprise: 200 monitors, $49.95/mo" },
      ],
    },
    exit1Wins: [
      "50 free monitors against 15.",
      "250 monitors for $9/mo on Nano. HetrixTools Professional is $9.95/mo for 30.",
      "30-second checks on Nano and 15-second on Pro. HetrixTools checks every minute on every plan.",
      "1,000 monitors for $24/mo. HetrixTools' largest plan is 200 monitors for $49.95/mo.",
      "A hosted MCP server and REST API on every plan, with UDP and WebSocket checks.",
    ],
    competitorWins: [
      "1-minute checks on the free plan. exit1.dev Free checks every 5 minutes.",
      "Checks from 4 locations on the free plan, and up to 12 on Enterprise.",
      "IP and domain blacklist monitoring, with 32 monitors free. exit1.dev has none.",
      "A server monitoring agent for every uptime monitor.",
      "SMS credits from the $9.95 plan. exit1.dev has SMS on Pro only.",
    ],
    faq: [
      {
        question: "What is a good HetrixTools alternative with more monitors?",
        answer:
          "exit1.dev. The free plan covers 50 monitors against 15, Nano is $9/mo for 250 monitors at 30-second checks, and Pro is $24/mo for 1,000 at 15 seconds. HetrixTools Professional is $9.95/mo for 30 monitors, and its largest plan covers 200 for $49.95/mo.",
      },
      {
        question: "How do the free plans compare?",
        answer:
          "HetrixTools Free gives 15 uptime monitors at 1-minute checks from 4 locations, plus 15 server monitors and 32 blacklist monitors. You need to log in at least once every 90 days. exit1.dev Free gives 50 monitors at 5-minute checks with email alerts, one webhook for Slack, Discord or Teams, a status page, a REST API and MCP access.",
      },
      {
        question: "When is HetrixTools the better choice?",
        answer:
          "When you have 15 sites or fewer and want free 1-minute checks from several locations, when you need blacklist monitoring for mail servers, or when you want a server agent in the same tool. exit1.dev does none of those three.",
      },
    ],
    relatedPost: undefined,
    pricingNote:
      "HetrixTools figures from hetrixtools.com/pricing/uptime-monitor and hetrixtools.com/pricing/blacklist-monitor, checked 2026-12-05.",
  },

  {
    slug: "pulsetic",
    name: "Pulsetic",
    seoTitle: "Pulsetic Alternative: 50 Free Monitors | exit1.dev",
    seoDescription:
      "A Pulsetic alternative with 50 free monitors against 10, and 250 monitors for the $9/mo that buys 10 on Pulsetic Solo. Pulsetic wins on free status pages.",
    keywords:
      "pulsetic alternative, pulsetic alternatives, free pulsetic alternative, pulsetic pricing, pulsetic vs exit1",
    heroSubtitle:
      "Five times the free monitors, where Pulsetic gives more status pages and phone alerts.",
    intro:
      "Looking for a Pulsetic alternative? Pulsetic is a tidy uptime monitor with good status pages: its free plan has 10 monitors and 3 status pages on your own domain. exit1.dev Free has 50 monitors and 1 status page. The gap widens on paid plans, where $9/mo buys 250 monitors here and 10 on Pulsetic Solo. Pulsetic includes SMS and call alerts from its cheapest paid plan, which exit1.dev does not.",
    bestKnownFor: "Pulsetic is best known for simple uptime monitoring with polished status pages.",
    verdict:
      "Pulsetic is the better pick if you want several status pages on your own domain for free, or phone call and SMS alerts on a $9 plan. exit1.dev is the better pick for monitor count: 50 free against 10, 250 at 30-second checks for $9/mo, and 1,000 at 15 seconds for $24/mo. Pulsetic Team is $19/mo for 50 monitors.",
    free: {
      exit1Plan: "exit1.dev Free",
      competitorPlan: "Pulsetic Free",
      heading: "Free plans compared",
      subheading: "What each gives you for $0.",
      rows: [
        { feature: "Monitors", exit1: "50", competitor: "10" },
        { feature: "Check interval", exit1: "5 min", competitor: "5 min" },
        { feature: "Check regions", exit1: "1, plus a second to confirm failures", competitor: "3" },
        { feature: "SSL, port and ICMP checks", exit1: true, competitor: true },
        { feature: "Status pages", exit1: "1", competitor: "3" },
        { feature: "Custom status page domain", exit1: "Pro only", competitor: true },
        { feature: "Uptime history", exit1: "60 days", competitor: "3 months" },
        { feature: "SMS or call alerts", exit1: false, competitor: false },
      ],
    },
    paid: {
      exit1Plan: "exit1.dev Nano, $9/mo",
      competitorPlan: "Pulsetic Solo, $9/mo",
      heading: "Paid plans compared",
      subheading: "exit1.dev Nano ($9/mo, $7 annual) vs Pulsetic Solo ($9/mo, $90 a year).",
      rows: [
        { feature: "Monitors included", exit1: "250", competitor: "10, then $0.20 each" },
        { feature: "Minimum check interval", exit1: "30 sec", competitor: "60 sec" },
        { feature: "SMS or call alerts", exit1: "Pro only (50 SMS / month)", competitor: "30 / month" },
        { feature: "Status pages", exit1: "5", competitor: "Unlimited" },
        { feature: "Uptime history", exit1: "1 year", competitor: "1 year" },
        { feature: "Next plan up", exit1: "Pro: 1,000 monitors, 15 sec, $24/mo", competitor: "Team: 50 monitors, 30 sec, $19/mo" },
      ],
    },
    exit1Wins: [
      "50 free monitors against 10.",
      "250 monitors for $9/mo on Nano. Pulsetic Solo includes 10 at the same price.",
      "30-second checks at $9/mo and 15-second at $24/mo. Pulsetic reaches 30 seconds on Team.",
      "1,000 monitors on Pro for $24/mo. Pulsetic Organization is $49/mo for 300.",
      "A hosted MCP server and REST API on every plan, with UDP and WebSocket checks.",
    ],
    competitorWins: [
      "3 status pages with a custom domain on the free plan. exit1.dev Free has 1, and custom domains need Pro.",
      "SMS and phone call alerts from $9/mo. exit1.dev has SMS on Pro only and no calls.",
      "Checks from 3 regions on the free plan.",
      "Free uptime history for 3 months against our 60 days.",
      "Unlimited status pages on every paid plan.",
    ],
    faq: [
      {
        question: "What is a good free Pulsetic alternative?",
        answer:
          "exit1.dev Free covers 50 monitors at 5-minute checks, with SSL monitoring, email alerts, one webhook for Slack, Discord or Teams, one status page, a REST API and MCP access. Pulsetic Free covers 10 monitors at 5 minutes from 3 regions, with 3 status pages and 3 months of history.",
      },
      {
        question: "Is exit1.dev cheaper than Pulsetic?",
        answer:
          "Per monitor, yes. $9/mo buys 250 monitors at 30-second checks on exit1.dev Nano and 10 monitors at 60 seconds on Pulsetic Solo, with extra monitors at $0.20 each. Pulsetic Team is $19/mo for 50 monitors. exit1.dev Pro is $24/mo for 1,000.",
      },
      {
        question: "When is Pulsetic the better choice?",
        answer:
          "When you want several status pages on your own domain without paying, or SMS and phone call alerts on a small plan. Pulsetic Solo includes 30 SMS or call alerts a month for $9. On exit1.dev, SMS starts on Pro at $24/mo.",
      },
    ],
    relatedPost: undefined,
    pricingNote:
      "Pulsetic figures from pulsetic.com/pricing, checked 2026-12-05. Team ($19) and Organization ($49) were shown as discounted from $39 and $69 on that date.",
  },
];

export function getCompetitor(slug: string): Competitor | undefined {
  return competitors.find((c) => c.slug === slug);
}

export const competitorSlugs = competitors.map((c) => c.slug);
