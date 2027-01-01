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
//   Free:  50 monitors, 5-min checks, every check type but DNS, SSL, 1 webhook in total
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
// README on 2026-12-05 (UptimeRobot, Pingdom and Cronhub on 2026-12-23; Better
// Stack, Freshping, StatusCake, Hyperping and HetrixTools on 2026-12-29). A
// second round on 2027-01-01 corrected single facts on most pages. Every
// entry's pricingNote names the source. A claim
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

/** A question answered in the open, high on the page. Also goes into the FAQ markup, so do not repeat it in `faq`. */
export interface OpenAnswer {
  question: string;
  paragraphs: string[];
}

/** A short list of rows with a label: dates, or which tool fits which need. */
export interface FactList {
  heading: string;
  intro?: string;
  rows: {
    label: string;
    /** Tool this row recommends. Links to its comparison page when `slug` is set. */
    tool?: string;
    slug?: string;
    text: string;
  }[];
  note?: string;
}

/** The "How to move" section. */
export interface MoveGuide {
  heading: string;
  intro?: string;
  steps: string[];
  /** What does not come along. */
  note?: string;
  /** A page with the whole move, when there is one. */
  guide?: { href: string; label: string };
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
  /** Title above competitorWins, for a tool that is closed. */
  lossesTitle?: string;
  /** Key dates, for a tool that is closing. */
  timeline?: FactList;
  answers?: OpenAnswer[];
  /** Which alternative fits which need. Only tools whose facts are in this file. */
  fits?: FactList;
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

// Steps every move guide shares. Checked against src/lib/bulk-import.ts in the app repo.
const MOVE_PASTE =
  "Write one line per monitor: the address, a comma, then the name. Start a ping monitor with ping:// and a port monitor with tcp://, like tcp://db.example.com:5432. In exit1.dev, open Checks, then Bulk Import, and paste the list.";
const MOVE_INTERVAL =
  "New checks run every 5 minutes. On a paid plan, select them all, choose Edit Settings and set a shorter interval.";
const MOVE_ALERTS =
  "Open Emails, add your address and send a test email. Add Slack, Teams or Discord under Webhooks.";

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
      "Both free plans give you 50 monitors at 5-minute checks, so the choice comes down to what each monitor can do. exit1.dev Free includes SSL monitoring, UDP and WebSocket checks, and one Slack, Teams or webhook destination. UptimeRobot has SSL, UDP, Slack and Teams from Solo and webhooks from Team. On paid plans, exit1.dev Pro is $24/mo for 1,000 monitors at 15-second checks, and UptimeRobot Team is €41/mo for 100 monitors at 30 seconds. UptimeRobot keeps free logs longer and includes voice calls.",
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
        { feature: "Response validation (JSON, text)", exit1: true, competitor: "Keyword only" },
        { feature: "Webhooks", exit1: "1, for Slack, Teams, Discord or your own", competitor: "Team and up" },
        { feature: "Slack / Teams", exit1: "Uses the 1 webhook", competitor: "Solo and up" },
        { feature: "Discord", exit1: "Uses the 1 webhook", competitor: true },
        { feature: "Heartbeat (cron) checks", exit1: true, competitor: "Solo and up" },
        { feature: "API access", exit1: true, competitor: true },
        { feature: "MCP server", exit1: true, competitor: true },
        { feature: "Public status page", exit1: "1", competitor: "1" },
        { feature: "Log retention", exit1: "60 days", competitor: "3 months" },
      ],
    },
    paid: {
      exit1Plan: "exit1.dev Pro, $24/mo",
      competitorPlan: "UptimeRobot Team, €41/mo",
      heading: "Paid plans compared",
      subheading: "Monthly billing: exit1.dev Pro $24, UptimeRobot Team €41. Yearly billing: $20 against €35 a month.",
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
      "1,000 monitors on Pro ($24/mo) against 100 on UptimeRobot Team (€41/mo), with 15-second checks against 30.",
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
      "UptimeRobot figures from uptimerobot.com/pricing, checked 2026-12-23. Euro prices are the ones shown to EU visitors that day. US prices are from archived copies of the same page, 12 February and 7 December 2026. UptimeRobot's MCP server is on every plan, Free included, as read on uptimerobot.com/mcp on 2027-01-02.",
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
        "In UptimeRobot, open Integrations & API and create the read-only API key.",
        "In exit1.dev, open Checks, then Bulk Import, then From UptimeRobot, and paste the key.",
        "Choose which monitors to bring. The Free plan has room for 50 checks and Indie for 100.",
        "Open Emails, add your address and send a test email. Add Slack, Teams or Discord under Webhooks.",
        "Run both tools for a few days. Then pause UptimeRobot.",
      ],
      note: "Before you import, you see what does not come along: keyword rules, heartbeat and DNS monitors, history, alert contacts, tags, status pages and maintenance windows. You can add 500 checks a day. Stuck? Write to connect@exit1.dev and we move the monitors for you.",
      guide: { href: "/switch/uptimerobot", label: "All steps, how long it takes, and what stays behind" },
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
        { feature: "Monitors", exit1: "50", competitor: "10, plus 10 heartbeats" },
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
        { feature: "Extra heartbeats", exit1: "Count as monitors", competitor: "$20/mo per 10 ($17 annual)" },
        { feature: "Minimum check interval", exit1: "15 sec", competitor: "30 sec" },
        { feature: "SMS alerts", exit1: "50 / month", competitor: "Unlimited" },
        { feature: "Phone call alerts", exit1: false, competitor: "Unlimited" },
        { feature: "On-call scheduling", exit1: false, competitor: true },
        { feature: "Incident management", exit1: false, competitor: true },
        { feature: "Playwright checks in a real browser", exit1: false, competitor: true },
        { feature: "Status pages", exit1: "50", competitor: "1, then $15/mo each" },
        { feature: "Status page on your own domain", exit1: true, competitor: true },
        { feature: "Remove the vendor's name from the page", exit1: "Included", competitor: "$250/mo per page ($208 annual)" },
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
      "Playwright checks in a real Chrome browser. exit1.dev does not run a browser.",
      "A faster free interval: 3 minutes against our 5.",
      "Logs, traces and error tracking in the same product, if you want one vendor for all of it.",
    ],
    fits: {
      heading: "Which Better Stack alternative fits you?",
      intro: "It depends on which part of Better Stack you use.",
      rows: [
        { label: "Many monitors, a flat price", tool: "exit1.dev", text: "1,000 monitors at 15-second checks for $24/mo. No on-call and no phone calls." },
        { label: "On-call and phone calls, a smaller setup", tool: "Hyperping", slug: "hyperping", text: "Essentials is $29/mo with 50 monitors, phone call alerts and one on-call schedule. Better Stack includes 10 monitors for $34, but its calls and SMS are unlimited." },
        { label: "The status page comes first", tool: "Instatus", slug: "instatus", text: "Pro is $20/mo with 50 monitors, a page on your own domain and 20 on-call members." },
        { label: "Browser checks written as code", tool: "Checkly", slug: "checkly", text: "Built around Playwright. Its free plan has 1,000 browser runs a month." },
        { label: "Your own server", tool: "Uptime Kuma", slug: "uptime-kuma", text: "Free and open source, with no monitor limit. You keep the server running." },
      ],
      note: "Do you use Better Stack for logs, traces or error tracking? Then you need a different kind of tool. exit1.dev has none of those.",
    },
    faq: [
      {
        question: "What is a cheaper Better Stack alternative?",
        answer:
          "exit1.dev, if you mostly need monitors. Pro is $24/mo for 1,000 monitors at 15-second checks. A Better Stack responder license is $34/mo ($29 annual) with 10 monitors, and each extra 50 monitors is $25/mo ($21 annual), so 60 monitors already cost about $59/mo.",
      },
      {
        question: "How do the free plans compare?",
        answer:
          "Better Stack Free covers 10 monitors and 10 heartbeats at 3-minute checks with email and Slack alerts and one status page. exit1.dev Free covers 50 monitors at 5-minute checks with email alerts and one webhook that can go to Slack, Discord or Teams, plus SSL monitoring, a status page and API access.",
      },
      {
        question: "Does exit1.dev have on-call scheduling like Better Stack?",
        answer:
          "No. exit1.dev sends alerts by email, SMS, webhook, Slack, Discord and Teams, and has no rotations or escalation policies. If on-call is your priority, Better Stack is the better choice, or you can route exit1.dev webhooks into the on-call tool you already use.",
      },
    ],
    relatedPost: undefined,
    pricingNote:
      "Better Stack figures from betterstack.com/pricing and betterstack.com/uptime, checked 2026-12-29. Its MCP server is documented at betterstack.com/docs. Better Stack does not say which plans include it.",
    sources: [
      { label: "Better Stack pricing", href: "https://betterstack.com/pricing" },
      { label: "Better Stack uptime", href: "https://betterstack.com/uptime" },
    ],
    move: {
      heading: "How to move from Better Stack",
      intro: "Only a few monitors? Copy the addresses by hand and start at step 2.",
      steps: [
        "Get your monitors from the Better Stack API with your API token as a bearer token: GET https://incidents.betterstack.com/api/v6/monitors?per_page=250. More than one page? Follow the address in pagination.next.",
        MOVE_PASTE,
        MOVE_INTERVAL,
        MOVE_ALERTS,
        "Run both tools for a few days. Then cancel Better Stack.",
      ],
      note: "On-call schedules, incidents, Playwright checks, status pages and history do not come along. A heartbeat is made by hand and gets a new address, which you put in your script.",
    },
  },

  {
    slug: "freshping",
    name: "Freshping",
    seoTitle: "Freshping Alternative: Free and Still Running | exit1.dev",
    seoDescription:
      "Freshping closed its free accounts on 6 March 2026. What you can still export, which tools can replace it, and a free plan with 50 monitors.",
    keywords:
      "freshping alternative, freshping alternatives, freshping replacement, freshping shutdown, free freshping alternative",
    heroSubtitle:
      "Freshping's free accounts closed on 6 March 2026. Here is a free plan with 50 monitors that still runs.",
    intro:
      "Looking for a Freshping alternative? Freshworks has retired Freshping and names no replacement. exit1.dev has a free plan with 50 monitors, SSL monitoring, a status page, email alerts, and one webhook for Slack, Discord, Teams or your own endpoint. Free checks run every 5 minutes, and 1-minute checks cost $4/mo. Below are the dates, what you can still export, and what you lose if you pick us.",
    bestKnownFor: "Freshping was best known for its free plan.",
    verdict:
      "Free Freshping accounts are gone, and paid ones end with their term, so the question is where to move. exit1.dev Free covers 50 monitors at 5-minute checks. Indie is $4/mo for 100 monitors checked every minute. If you need free 1-minute checks or several free status pages, another tool fits better, and we name them below.",
    discontinuedNote:
      "Did you have a free Freshping account? Nothing is checking those sites now.",
    timeline: {
      heading: "When Freshping closes for you",
      intro: "It depends on whether you paid.",
      rows: [
        { label: "6 March 2026", text: "Free accounts were disabled. No paid plan renews on or after this date." },
        { label: "4 June 2026", text: "The last day a free account could export its data." },
        { label: "The end of your paid term", text: "A paid plan renewed before 6 March 2026 keeps running until its term ends. Then the account is disabled." },
        { label: "90 days after that", text: "The last day to export from a paid account. Then the data is deleted." },
      ],
    },
    answers: [
      {
        question: "Can I still export my Freshping data?",
        paragraphs: [
          "Yes, if you had a paid plan and it ended less than 90 days ago, or is still running. No, if you had a free account: that export closed on 4 June 2026.",
          "An owner or admin starts the export from the banner in Freshping or from Account Settings. The download link comes within 48 hours and works for 60 days. Checks, status pages and integrations come as XML files. Incidents, uptime and users come as CSV files.",
        ],
      },
    ],
    free: {
      exit1Plan: "exit1.dev Free",
      competitorPlan: "Freshping Free (closed)",
      heading: "Free plans compared",
      subheading: "exit1.dev Free next to the Freshping free plan as it was.",
      rows: [
        { feature: "Status", exit1: "Running", competitor: "Closed 6 March 2026" },
        { feature: "Monitors", exit1: "50", competitor: "50" },
        { feature: "Check interval", exit1: "5 min (1 min on Indie, $4/mo)", competitor: "1 min" },
        { feature: "Check types", exit1: `${EXIT1_FREE_PROTOCOLS} (DNS from Indie)`, competitor: "HTTP, TCP, UDP, ICMP, WebSocket, DNS" },
        { feature: "Public status pages", exit1: "1", competitor: "Up to 5" },
        { feature: "Status page on your own domain", exit1: "Pro only", competitor: true },
        { feature: "REST API", exit1: true, competitor: true },
      ],
    },
    paid: null,
    exit1Wins: [
      "It is running, and it takes new accounts.",
      "50 free monitors, with no credit card.",
      "SSL monitoring, a REST API and an MCP server for AI assistants on the free plan.",
      "1-minute checks for $4/mo, with 100 monitors.",
    ],
    lossesTitle: "What you lose with exit1.dev",
    competitorWins: [
      "Free status pages. Freshping gave up to five, also on your own domain. exit1.dev Free has one, and your own domain needs Pro.",
      "Speed on the free plan. Freshping checked every minute, and exit1.dev Free checks every 5 minutes.",
      "DNS checks on the free plan. Ours start on Indie.",
      "The integrations with other Freshworks products.",
      "Your history. It does not come along to exit1.dev.",
    ],
    fits: {
      heading: "Other Freshping alternatives",
      intro: "exit1.dev is not the best fit for everyone. These do something better.",
      rows: [
        { label: "Free 1-minute checks", tool: "HetrixTools", slug: "hetrixtools", text: "15 free monitors, checked every minute from 4 locations. You must log in every 90 days." },
        { label: "50 free monitors and a mobile app", tool: "UptimeRobot", slug: "uptimerobot", text: "Checks every 5 minutes and keeps free logs for 3 months. SSL checks need a paid plan." },
        { label: "Several free status pages", tool: "Pulsetic", slug: "pulsetic", text: "3 status pages on your own domain, but only 10 monitors." },
        { label: "Your own server", tool: "Uptime Kuma", slug: "uptime-kuma", text: "Free and open source, with no monitor limit and very fast checks if your server can keep up. You keep the server running." },
      ],
    },
    faq: [
      {
        question: "What is the best free Freshping alternative?",
        answer:
          "It depends on what you miss. For 50 free monitors with SSL monitoring, exit1.dev fits, and it checks every 5 minutes. For free 1-minute checks, HetrixTools has 15 monitors. For several free status pages, Pulsetic has 3.",
      },
      {
        question: "Did Freshping shut down?",
        answer:
          "For free accounts, yes, on 6 March 2026. A paid plan renewed before that date runs until its term ends and cannot be renewed.",
      },
      {
        question: "How do I move my Freshping monitors to exit1.dev?",
        answer:
          "Make a list of the addresses and paste it into Bulk Import. Our import does not read Freshping's XML files, so copy the addresses out of them. Then add your alerts and send a test. The migration checklist has each step.",
      },
    ],
    relatedPost: {
      slug: "freshping-shutdown-migration-checklist",
      title: "Freshping migration: the 60-minute checklist",
    },
    pricingNote:
      "Dates and export rules from Freshworks' own Freshping FAQ, checked 2026-12-29. The status page count is from a Freshping help page of 2021. The old free plan of 50 monitors checked every minute is from Freshping's page in the Freshworks marketplace, read 2027-01-02.",
    sources: [
      { label: "Freshping FAQ", href: "https://support.freshping.io/support/solutions/articles/50000011808" },
      { label: "Freshping status page help", href: "https://support.freshping.io/support/solutions/articles/237632" },
      { label: "Freshping in the Freshworks marketplace", href: "https://www.freshworks.com/apps/freshping_-free_website_monitoring/" },
    ],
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
        { feature: "Domain monitoring", exit1: "Nano and up", competitor: "1 domain, checked every 7 days" },
        { feature: "Page speed monitoring", exit1: false, competitor: "1 page speed monitor" },
        { feature: "Status page", exit1: "1", competitor: "Public reporting page, last 7 days" },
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
        { feature: "Domain monitoring", exit1: true, competitor: "50 domains, checked every 7 days" },
        { feature: "Page speed monitoring", exit1: false, competitor: "15 page speed monitors" },
        { feature: "SMS alerts", exit1: "50 / month", competitor: "75 credits" },
        { feature: "Status pages", exit1: "50", competitor: "Public reporting pages, last 7 days. Full status pages are a separate product" },
        { feature: "MCP server", exit1: "Hosted, read and write", competitor: "Self-run, read-only" },
      ],
    },
    exit1Wins: [
      "50 free uptime monitors against 10.",
      "1,000 monitors on Pro against 100 on Superior, at about the same price.",
      "15-second checks on Pro. Superior checks every minute, and StatusCake Business reaches 30 seconds.",
      "SSL monitoring on every HTTPS monitor, not a separate count of SSL monitors.",
      "A full status page on every plan. StatusCake has simple public reporting pages with the last 7 days, and sells its full status pages as a separate product.",
      "A hosted MCP server that can create and change checks. StatusCake's official MCP server is read-only and you run it yourself.",
    ],
    competitorWins: [
      "Page speed monitoring. exit1.dev has none.",
      "Server monitoring on paid plans.",
      "Domain monitoring on the free plan, for 1 domain. Ours starts on Nano.",
      "75 SMS credits on Superior against our 50 on Pro.",
      "A long track record: StatusCake has been around far longer than exit1.dev.",
    ],
    fits: {
      heading: "Which StatusCake alternative fits you?",
      intro: "Start with what you use StatusCake for.",
      rows: [
        { label: "Uptime and SSL for many sites", tool: "exit1.dev", text: "50 monitors free, 100 checked every minute for $4/mo, 1,000 for $24/mo. No page speed and no server monitoring." },
        { label: "Server monitoring next to uptime", tool: "HetrixTools", slug: "hetrixtools", text: "15 uptime and 15 server monitors free, with uptime checked every minute." },
        { label: "Page speed and real visitors", tool: "Pingdom", slug: "pingdom", text: "Page speed analysis and scripted checks, from $18/mo with 10 uptime checks. Real user monitoring is sold separately. No free plan." },
        { label: "A mobile app and phone calls", tool: "UptimeRobot", slug: "uptimerobot", text: "50 monitors free and an app on every plan. Its Team plan includes 30 SMS or voice credits." },
        { label: "On-call and incidents", tool: "Better Stack", slug: "better-stack", text: "Schedules, unlimited SMS and phone calls for $34/mo per responder, with 10 monitors included." },
      ],
    },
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
      "StatusCake plan limits from statuscake.com/pricing, checked 2026-12-29. The page showed Danish kroner that day, so the US dollar prices are the ones it listed on 2026-12-05. MCP details from github.com/StatusCakeDev/statuscake-mcp. Reporting pages checked 2027-01-02.",
    sources: [
      { label: "StatusCake pricing", href: "https://www.statuscake.com/pricing/" },
      { label: "StatusCake status pages", href: "https://www.statuscake.com/status-page/" },
      { label: "StatusCake public reporting pages", href: "https://www.statuscake.com/public-status-page/" },
      { label: "StatusCake API", href: "https://developers.statuscake.com/api/" },
    ],
    move: {
      heading: "How to move from StatusCake",
      intro: "Only a few tests? Copy the addresses by hand and start at step 3.",
      steps: [
        "Get your tests from the StatusCake API with your API token as a bearer token: GET https://api.statuscake.com/v1/uptime?limit=100&page=1. It lists 100 at a time. More than 100? Ask for page 2 too.",
        "Take website_url and name from each test.",
        MOVE_PASTE,
        MOVE_INTERVAL,
        MOVE_ALERTS,
        "Run both tools for a few days. Then cancel StatusCake.",
      ],
      note: "StatusCake can also export its test settings to a CSV file, but its guide lists no column with the tested address. History, contact groups, page speed and server monitoring do not come along.",
    },
  },

  {
    slug: "hyperping",
    name: "Hyperping",
    seoTitle: "Hyperping Alternative and Free Plan Compared | exit1.dev",
    seoDescription:
      "Hyperping has a free plan with 20 monitors. exit1.dev Free has 50. Paid: 1,000 monitors for $24 a month against 50 for $29. Honest side by side.",
    keywords:
      "hyperping alternative, hyperping alternatives, free hyperping alternative, hyperping free plan, hyperping vs exit1, hyperping pricing",
    heroSubtitle:
      "1,000 monitors for $24 a month here. 50 for $29 on Hyperping Essentials.",
    intro:
      "Looking for a Hyperping alternative? Hyperping puts uptime, status pages, browser checks and on-call in one product. Essentials has 50 monitors at 30-second checks and costs $29 a month, or $24 a month if you pay for a year. exit1.dev Pro has 1,000 monitors at 15-second checks and costs $24 a month, or $20 paid yearly. Hyperping has phone calls, on-call and browser checks, which exit1.dev does not.",
    bestKnownFor: "Hyperping is best known for clean status pages and a simple, focused product.",
    verdict:
      "Hyperping is the better pick if you need phone call alerts, an on-call schedule, browser checks or checks from many regions. exit1.dev is the better pick for many monitors: 50 free against 20, and 1,000 on Pro against 50 on Essentials, for less money on both monthly and yearly billing.",
    answers: [
      {
        question: "Does Hyperping have a free plan?",
        paragraphs: [
          "Yes, Hyperping has a free plan with 20 monitors, checked every 5 minutes. It covers HTTP, port, ping and keyword checks, SSL monitoring, one basic status page, one server agent and one seat. Alerts go to email, Slack, Teams, Discord and Telegram.",
          "It has no API, no MCP server and no SMS. It is enough if you have up to 20 sites, a check every 5 minutes is fine and you work alone. It is also the better free plan if you want alerts in more than one chat tool: exit1.dev Free has 50 monitors, an API and MCP, but only one webhook.",
        ],
      },
    ],
    free: {
      exit1Plan: "exit1.dev Free",
      competitorPlan: "Hyperping Free",
      heading: "Free plans compared",
      subheading: "What each gives you for $0.",
      rows: [
        { feature: "Monitors", exit1: "50", competitor: "20" },
        { feature: "Check interval", exit1: "5 min", competitor: "5 min" },
        { feature: "Check types", exit1: EXIT1_FREE_PROTOCOLS, competitor: "HTTP, port, ping, keyword" },
        { feature: "SSL certificate monitoring", exit1: true, competitor: true },
        { feature: "Chat alerts", exit1: "1 webhook, for Slack, Discord or Teams", competitor: "Slack, Teams, Discord, Telegram" },
        { feature: "Public status page", exit1: "1", competitor: "1 (basic)" },
        { feature: "Server agent", exit1: false, competitor: "1" },
        { feature: "API", exit1: true, competitor: "Paid plans only" },
        { feature: "MCP server", exit1: true, competitor: "Paid plans only" },
        { feature: "Seats", exit1: "1", competitor: "1" },
      ],
    },
    paid: {
      exit1Plan: "exit1.dev Pro, $24/mo",
      competitorPlan: "Hyperping Essentials, $29/mo",
      heading: "Paid plans compared",
      subheading: "Monthly billing: exit1.dev Pro $24, Hyperping Essentials $29. Yearly billing: $20 against $24 a month.",
      rows: [
        { feature: "Monitors included", exit1: "1,000", competitor: "50" },
        { feature: "Minimum check interval", exit1: "15 sec", competitor: "30 sec" },
        { feature: "Check regions", exit1: "Frankfurt and Boston", competitor: "18" },
        { feature: "SMS alerts", exit1: "50 / month", competitor: "20 credits" },
        { feature: "Phone call alerts", exit1: false, competitor: true },
        { feature: "On-call", exit1: false, competitor: "1 schedule" },
        { feature: "Browser checks", exit1: false, competitor: "3" },
        { feature: "Status pages", exit1: "50", competitor: "1" },
        { feature: "Custom status page domain", exit1: true, competitor: true },
        { feature: "Seats", exit1: "10", competitor: "3, then $7/mo each" },
        { feature: "MCP server", exit1: true, competitor: true },
      ],
    },
    exit1Wins: [
      "1,000 monitors on Pro against 50 on Essentials, for $5 less a month.",
      "50 free monitors against 20.",
      "15-second checks on Pro against 30 seconds on Essentials.",
      "API and MCP access on the free plan. Hyperping has both on paid plans only.",
      "10 team seats and 50 status pages on Pro, against 3 seats and 1 page on Essentials.",
    ],
    competitorWins: [
      "Phone call alerts on every paid plan. exit1.dev has SMS on Pro and no calls.",
      "On-call, with 1 schedule on Essentials. exit1.dev has none.",
      "Browser checks on paid plans. exit1.dev does not run a browser.",
      "Checks from 18 regions. We check from Frankfurt and Boston.",
      "Server agents, also one on the free plan, and logs in the same product.",
    ],
    faq: [
      {
        question: "What is a cheaper Hyperping alternative?",
        answer:
          "exit1.dev. On monthly billing, Pro is $24 for 1,000 monitors and Hyperping Essentials is $29 for 50. For 250 monitors, Hyperping Pro is $89 a month and exit1.dev Nano is $9. On yearly billing the same two cost $74 and $7 a month. Hyperping's price also includes phone calls, on-call and browser checks, which we do not have.",
      },
      {
        question: "When is Hyperping the better choice?",
        answer:
          "When someone must be woken by a phone call, when you share an on-call schedule, when you need browser checks, or when you want checks from many regions. exit1.dev has none of those.",
      },
    ],
    relatedPost: undefined,
    pricingNote:
      "Hyperping figures from hyperping.com/pricing, checked 2026-12-29. Essentials is $290 a year, shown as $24 a month. The prices for monthly billing are from Hyperping's own blog, same day.",
    sources: [
      { label: "Hyperping pricing", href: "https://hyperping.com/pricing" },
      { label: "Hyperping on monthly prices", href: "https://hyperping.com/blog/betterstack-pricing" },
      { label: "Hyperping API", href: "https://hyperping.com/docs/api/monitors" },
    ],
    move: {
      heading: "How to move from Hyperping",
      intro: "On the free plan there is no API, so copy your addresses by hand and start at step 3.",
      steps: [
        "In Hyperping, open Project settings, then the Developers tab, and create a read-only API key.",
        "Get your monitors with the key as a bearer token: GET https://api.hyperping.io/v1/monitors. If you log in at eu.hyperping.io, try api.eu.hyperping.io instead.",
        MOVE_PASTE,
        MOVE_INTERVAL,
        MOVE_ALERTS,
        "Run both tools for a few days. Then cancel Hyperping.",
      ],
      note: "Browser checks, on-call, server agents, status pages and history do not come along.",
    },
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
      "Looking for an Uptime Kuma alternative you do not have to host? Uptime Kuma is free, MIT licensed, and can check as often as every second (it warns below 20 seconds), but you pay with a server and the time to keep it running. exit1.dev is the hosted version of the same idea: 50 monitors free, a REST API, and an MCP server so Claude or Cursor can set the checks up for you. Kuma is still the better pick for services behind your firewall.",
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
        { feature: "Check interval", exit1: "5 min (15 sec on Pro)", competitor: "Down to 1 sec (20 sec or more advised)" },
        { feature: "Check types", exit1: EXIT1_FREE_PROTOCOLS, competitor: "HTTP, TCP, ping, DNS, WebSocket, Docker, push" },
        { feature: "Monitors private services", exit1: false, competitor: true },
        { feature: "Runs outside your infrastructure", exit1: true, competitor: "Only if you host it elsewhere" },
        { feature: "Notification channels", exit1: "Email, plus 1 webhook for Slack, Discord, Teams or your own", competitor: "90+ services" },
        { feature: "Status pages", exit1: "1", competitor: "Multiple, with custom domains" },
        { feature: "MCP server", exit1: "Hosted, official", competitor: "Alpha, in the 3.0 beta" },
        { feature: "Updates and backups", exit1: "Handled for you", competitor: "Yours to do" },
      ],
    },
    paid: null,
    exit1Wins: [
      "Nothing to host. No Docker container, no upgrades, no database to back up.",
      "The monitor runs outside your infrastructure, so it still alerts when your server or your whole provider is down.",
      "A documented REST API on every plan.",
      "A hosted MCP server on every plan: your agent creates the checks and alerts, then fires a test alert.",
      "A choice of US or EU check region from Nano.",
    ],
    competitorWins: [
      "Free with no monitor limit. You only pay for the server.",
      "Checks every 20 seconds or faster at no cost. exit1.dev needs Nano ($9/mo) for 30 seconds and Pro ($24/mo) for 15.",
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
          "Not in the stable version yet. The 3.0 beta has an early one: read-only, off by default and marked alpha. Community projects also wrap Uptime Kuma for AI assistants. exit1.dev ships an official hosted MCP server at app.exit1.dev/mcp/v1 on every plan, Free included, plus the exit1-mcp npm package.",
      },
      {
        question: "Should I host my uptime monitor on the same server as my app?",
        answer:
          "No. If that server or its network goes down, the monitor goes down with it and nobody gets an alert. Run Uptime Kuma on a separate machine with a different provider, or use a hosted monitor like exit1.dev that checks from outside.",
      },
    ],
    relatedPost: undefined,
    pricingNote:
      "Uptime Kuma facts from the project README at github.com/louislam/uptime-kuma, checked 2026-12-05. The shortest interval is from the source code of version 2.5.14, and the MCP status from the 3.0 beta releases, both checked 2027-01-01.",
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
      "A dashboard instead of a YAML file. Pro has 10 team seats.",
    ],
    competitorWins: [
      "Monitoring as a YAML file in Git, reviewed and deployed like the rest of your config.",
      "Free and open source with no monitor limit when you host it yourself.",
      "Test suites (alpha) that chain several endpoints and pass values between them. On gatus.io they start on Premium.",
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
          "When you want your monitoring config in Git, need to check services inside a private network, or want multi-step test suites, which Gatus has in alpha. Gatus is free to self-host with no monitor limit.",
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
      "A Checkly alternative for teams that only need uptime: 50 monitors free against 10, and 1,000 on Pro against 50 on Starter. Checkly keeps the Playwright checks.",
    keywords:
      "checkly alternative, checkly alternatives, cheaper checkly alternative, checkly pricing, checkly vs exit1",
    heroSubtitle:
      "Flat-priced uptime monitoring, where Checkly meters check runs and adds Playwright.",
    intro:
      "Looking for a Checkly alternative? Checkly is a synthetic monitoring platform built around Playwright: you write browser and API checks as code and pay for those by the number of runs. Uptime monitors are sold by count. exit1.dev does one job, uptime, SSL and API monitoring, at a flat price per plan. If you only need to know that your site and API are up, you get five times the free monitors here. If you need browser checks, stay with Checkly.",
    bestKnownFor: "Checkly is best known for Playwright-based synthetic monitoring as code.",
    verdict:
      "Checkly is the right tool when you need to script real user flows, like logging in and checking out, in a headless browser. For uptime and API checks, exit1.dev gives you more monitors for less money: 50 monitors free against Checkly's 10, and 1,000 monitors at 15-second checks on Pro for $20 a month against 50 uptime monitors at 1-minute checks on Checkly Starter for $24, both paid yearly.",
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
      exit1Plan: "exit1.dev Pro, $20/mo",
      competitorPlan: "Checkly Starter, $24/mo",
      heading: "Paid plans compared",
      subheading: "Both paid yearly: exit1.dev Pro $20 a month ($24 paid monthly), Checkly Starter $24 a month.",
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
      "1,000 monitors at 15-second checks on Pro for $20/mo paid yearly. Checkly Starter gives 50 at 1 minute for $24.",
      "API checks are not metered. On Checkly, API checks use up a monthly number of runs, so checking more often uses them up faster.",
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
          "exit1.dev. Paid yearly, Pro is $20 a month for 1,000 monitors at 15-second checks. Checkly Starter is $24 a month for 50 uptime monitors at 1-minute checks, plus metered API and browser check runs. If you need Playwright browser checks, Checkly is the one that has them.",
      },
      {
        question: "Does exit1.dev do browser or Playwright checks?",
        answer:
          "No. exit1.dev checks HTTP, TCP, UDP, ICMP and WebSocket endpoints and validates status codes, body text and JSON. It does not run a browser. For scripted login or checkout flows, use Checkly.",
      },
      {
        question: "How do the free plans compare?",
        answer:
          "Checkly Hobby gives 10 uptime monitors at 2-minute checks, 10,000 API check runs and 1,000 browser check runs a month. exit1.dev Free gives 50 monitors at 5-minute checks with no run metering. Both free plans include SSL monitoring, one status page and MCP access.",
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
      "A Site24x7 alternative for teams that only need uptime: 50 free monitors with email or Slack alerts, then 250 for $9/mo. No add-on packs.",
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
        { feature: "SMS alerts", exit1: "Pro only (50 / month)", competitor: "Its own pages disagree" },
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
      "Up to 10 users on the $10 Web Uptime plan, and maybe SMS: one Site24x7 page lists it, another says email only. exit1.dev has SMS and team seats on Pro only.",
      "2 years of data on Web Uptime against 1 year on Nano.",
      "More than 130 monitoring locations to choose from. Web Uptime checks every minute from one of them.",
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
      "Site24x7 figures from site24x7.com/site24x7-pricing.html and site24x7.com/free-website-monitoring-tool.html, checked 2026-12-05. SMS and locations checked again 2027-01-01.",
  },

  {
    slug: "cronitor",
    name: "Cronitor",
    seoTitle: "Cronitor Alternative: 50 Free Monitors | exit1.dev",
    seoDescription:
      "A Cronitor (now Monitor.io) alternative with flat pricing: 50 free monitors against 5, heartbeats included, and 250 monitors for $9/mo, not $2 each.",
    keywords:
      "cronitor alternative, cronitor alternatives, free cronitor alternative, cronitor pricing, cronitor vs exit1",
    heroSubtitle:
      "Flat plans with 50 free monitors. Monitor.io (formerly Cronitor) has 5 on its free plan and bills $2 per monitor on the paid one.",
    intro:
      "Looking for a Cronitor alternative? Cronitor changed its name to Monitor.io in December 2026. It monitors cron jobs, heartbeats, websites and APIs, with a free plan for 5 monitors and a paid plan at $2 a month for each monitor. exit1.dev covers uptime, API and heartbeat checks on flat plans: 50 monitors free, 250 for $9/mo. Past a handful of monitors the flat price is much lower. Monitor.io is still the deeper tool for cron jobs, and it is cheaper if you only need a few fast monitors.",
    bestKnownFor: "Monitor.io (formerly Cronitor) is best known for cron job and heartbeat monitoring.",
    verdict:
      "Monitor.io (formerly Cronitor) is the stronger pick if cron jobs are your main worry, or if you only need a handful of monitors with 30-second checks. exit1.dev is the better deal once you have more than a few: 50 free monitors against 5, and flat plans where 250 monitors cost $9/mo. At Monitor.io's list price of $2 per monitor, 250 monitors would be $500/mo.",
    free: {
      exit1Plan: "exit1.dev Free",
      competitorPlan: "Monitor.io Hacker",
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
      competitorPlan: "Monitor.io Business, $2 per monitor",
      heading: "Paid plans compared",
      subheading: "exit1.dev Nano ($9/mo flat, $7 annual) vs Monitor.io Business ($2/mo for each monitor).",
      rows: [
        { feature: "Pricing model", exit1: "Flat price per plan", competitor: "$2/mo per monitor" },
        { feature: "Price for 50 monitors", exit1: "$9/mo", competitor: "$100/mo" },
        { feature: "Price for 250 monitors", exit1: "$9/mo", competitor: "$500/mo" },
        { feature: "Fastest check interval", exit1: "30 sec (15 sec on Pro)", competitor: "30 sec" },
        { feature: "SMS alerts", exit1: "Pro only (50 / month)", competitor: true },
        { feature: "Status pages", exit1: "5", competitor: "1, branded page $25/mo" },
        { feature: "Browser checks", exit1: false, competitor: "$1 per 1,000 runs" },
        { feature: "MCP server", exit1: true, competitor: true },
      ],
    },
    exit1Wins: [
      "50 free monitors against 5.",
      "Flat pricing. 250 monitors cost $9/mo on Nano. At $2 a monitor that is $500/mo on Monitor.io Business.",
      "15-second checks on Pro. Monitor.io's fastest listed interval is 30 seconds.",
      "5 status pages on Nano and 50 on Pro. Monitor.io includes 1 and charges $25/mo for a branded page.",
    ],
    lossesTitle: "Where Monitor.io (formerly Cronitor) wins",
    competitorWins: [
      "Cron jobs are its home turf, with more job-level detail than a plain heartbeat check.",
      "Cheaper for a few fast monitors: at $2 each, a handful with 30-second checks costs less than our $9 Nano plan.",
      "SMS alerts and unlimited users on the Business plan. exit1.dev has SMS and team seats on Pro only.",
      "Web analytics and error tracking, with 100,000 events free, and browser checks as an add-on. exit1.dev has none of them.",
    ],
    faq: [
      {
        question: "What is a cheaper Cronitor alternative?",
        answer:
          "exit1.dev, once you have more than a handful of monitors. The Business plan of Monitor.io (formerly Cronitor) is $2/mo per monitor, so 50 monitors cost $100/mo. exit1.dev covers 50 monitors free, 100 for $4/mo, 250 for $9/mo and 1,000 for $24/mo. For a handful of monitors at 30-second checks, Monitor.io can be cheaper.",
      },
      {
        question: "Does exit1.dev monitor cron jobs?",
        answer:
          "Yes, with heartbeat checks. exit1.dev gives each job a ping URL, and if the ping is more than 20% late the check goes down and you get an alert. Heartbeat checks are on every plan. Monitor.io (formerly Cronitor) goes deeper on cron jobs specifically.",
      },
      {
        question: "How do the free plans compare?",
        answer:
          "The free Hacker plan of Monitor.io (formerly Cronitor) gives 5 monitors for one user, with 5-minute checks at the fastest, email and chat alerts and one status page. exit1.dev Free gives 50 monitors at 5-minute checks, with email alerts, one webhook for Slack, Discord or Teams, SSL monitoring, a status page, a REST API and MCP access.",
      },
    ],
    relatedPost: {
      slug: "cronjob-monitoring-playbook-free-scheduled-task-observability",
      title: "The cron job monitoring playbook",
    },
    pricingNote:
      "Figures from monitor.io/pricing, checked 2027-01-02. Cronitor changed its name to Monitor.io in December 2026, with the same company and plans. exit1.dev heartbeat checks are documented at docs.exit1.dev/monitoring/heartbeats.",
    sources: [
      { label: "Monitor.io pricing", href: "https://monitor.io/pricing" },
      { label: "About the new name", href: "https://monitor.io/docs/monitor-io" },
    ],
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
      "A hosted MCP server on every plan.",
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
          "You create a heartbeat check and get a unique ping URL. Your job calls that URL when it finishes. If no ping arrives within the interval you set plus 20%, the check goes down and you get an alert. The shortest interval is 5 minutes on Free, 1 minute on Indie, 30 seconds on Nano and 15 seconds on Pro.",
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
      "Move to exit1.dev if you want to know when a job goes silent, and want your websites watched in the same place. If Cronhub also started your jobs, you need a scheduler too, for example cron on your own server. If you need cron expressions, a grace period of your own choice or an alert when a job runs too long, a tool built only for cron jobs fits better. Look at Monitor.io (formerly Cronitor) or Healthchecks.io.",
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
      "Your job can send a status, a run time and a message with each call. The check's card shows the ones from the last call.",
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
          "In the app: steps up to 24 hours, with 1, 2, 3, 6, 8 and 12 hours on the way. The shortest is 5 minutes on Free, 1 minute on Indie, 30 seconds on Nano and 15 seconds on Pro. The API takes any number of minutes above that, which you need for weekly jobs, or for a daily job that does not finish at the same time each day. There are no cron expressions. A call may come 20% late, so the alert comes about 1.2 intervals after the last call. For a job that runs every 12 hours, that is about 14.5 hours.",
      },
      {
        question: "When does another tool fit better?",
        answer:
          "When you need cron expressions, a grace period of your own choice or alerts on slow runs. Monitor.io (formerly Cronitor) and Healthchecks.io started with cron jobs and go deeper on them. We have a page on each, with prices.",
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
        { feature: "Alerts", exit1: "Email, plus 1 webhook for Slack, Discord, Teams or your own", competitor: "Email, push, webhooks, Slack, Teams, Discord, Google Chat" },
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
        { feature: "SMS alerts", exit1: "50 / month", competitor: "Through your own provider, such as Twilio" },
        { feature: "Browser checks", exit1: false, competitor: "10" },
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
      "Small paid steps: $4/mo for 100 monitors and $9/mo for 250.",
    ],
    competitorWins: [
      "The status page is the core product: subscriber lists of 200 on free and 5,000 on Pro.",
      "On-call schedules on every plan. exit1.dev has no on-call.",
      "Bigger teams: 5 members on free and 50 on Pro, against 10 seats on exit1.dev Pro.",
      "A faster free interval: 2 minutes against our 5.",
      "More alert channels for free: Slack, Teams, Discord, Google Chat, push and webhooks. exit1.dev Free has email and one webhook.",
      "Browser checks: 1 on the free plan and 10 on Pro. exit1.dev does not run a browser.",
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
          "Yes. Every plan includes a public status page fed by your checks: 1 on Free and Indie, 5 on Nano, 50 on Pro. Branding starts on Indie and custom domains on Pro. Instatus goes further on the status page itself, with on-call and with subscriber lists, which exit1.dev does not have.",
      },
      {
        question: "When is Instatus the better choice?",
        answer:
          "When the status page and incident communication are the main thing you need, when you want on-call schedules in the same tool, or when you have a large team. Its free plan also checks every 2 minutes where ours checks every 5.",
      },
    ],
    relatedPost: undefined,
    pricingNote:
      "Instatus figures from instatus.com/pricing, checked 2026-12-05. Alert channels, SMS and browser checks checked 2027-01-02. Pro is listed at $20/mo, or $15/mo on yearly billing.",
  },

  {
    slug: "hetrixtools",
    name: "HetrixTools",
    seoTitle: "HetrixTools Alternative and Free Plan Compared | exit1.dev",
    seoDescription:
      "HetrixTools is free for 15 monitors at 1-minute checks. exit1.dev is free for 50 at 5 minutes, and $9/mo for 250. What each costs and which one fits you.",
    keywords:
      "hetrixtools alternative, hetrixtools free, hetrixtools alternatives, free hetrixtools alternative, hetrixtools pricing, hetrixtools vs exit1",
    heroSubtitle:
      "More monitors per dollar, where HetrixTools wins on free 1-minute checks and blacklists.",
    intro:
      "Looking for a HetrixTools alternative? HetrixTools pairs uptime checks with server agents and blacklist monitoring. exit1.dev does uptime, SSL and API checks, and gives you far more monitors per dollar: 50 free, and 250 for $9/mo where HetrixTools Professional gives 30 for $9.95. If free 1-minute checks or blacklist monitoring matter most, HetrixTools is the better pick.",
    bestKnownFor: "HetrixTools is best known for uptime monitoring paired with IP blacklist monitoring.",
    verdict:
      "Stay with HetrixTools if you have up to 15 sites or need blacklists. exit1.dev is the better fit once you outgrow 15 monitors and can do without them: 50 free, 250 at 30-second checks for $9/mo, and 1,000 at 15 seconds for $24/mo.",
    answers: [
      {
        question: "Is HetrixTools free?",
        paragraphs: [
          "Yes, HetrixTools has a free plan with 15 uptime monitors, checked every minute from 4 of its 12 locations. It also has 15 server monitors, 32 blacklist monitors, SSL checks, public status pages, and API and MCP access.",
          "There are two limits to know. You must log in at least once every 90 days, and the free plan has no SMS or phone credits. They cost $0.10 each.",
        ],
      },
      {
        question: "What does HetrixTools cost?",
        paragraphs: [
          "Professional is $9.95 a month or $99.95 a year, for 30 uptime monitors, 6 locations and 25 SMS credits a month. Enterprise is $49.95 a month, for 200 monitors and all 12 locations. It is the largest listed plan, but you can add monitors to any paid plan at the same rate.",
          "Blacklist monitoring is priced separately. Above the 32 free monitors, it starts at $9.95 a month for 256.",
        ],
      },
      {
        question: "When should you keep HetrixTools?",
        paragraphs: [
          "Keep it if you run mail servers and need blacklist monitoring, if you want a server agent in the same tool, or if you have up to 15 sites and want free 1-minute checks. exit1.dev does none of those three.",
        ],
      },
    ],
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
        { feature: "Domain expiry alerts", exit1: "Nano and up", competitor: true },
        { feature: "Server monitoring agent", exit1: false, competitor: "15 servers" },
        { feature: "Blacklist monitoring", exit1: false, competitor: "32 monitors" },
        { feature: "Public status pages", exit1: "1", competitor: true },
        { feature: "API and MCP server", exit1: true, competitor: true },
        { feature: "SMS alerts", exit1: false, competitor: "$0.10 per credit" },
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
        { feature: "Largest listed plan", exit1: "Pro: 1,000 monitors, $24/mo", competitor: "Enterprise: 200 monitors, $49.95/mo, more can be added" },
      ],
    },
    exit1Wins: [
      "50 free monitors against 15.",
      "250 monitors for $9/mo on Nano. HetrixTools Professional is $9.95/mo for 30.",
      "30-second checks on Nano and 15-second on Pro. HetrixTools checks every minute on every plan.",
      "1,000 monitors for $24/mo on Pro. HetrixTools Enterprise is $49.95/mo for 200.",
    ],
    competitorWins: [
      "1-minute checks on the free plan. exit1.dev Free checks every 5 minutes.",
      "Checks from 4 locations on the free plan, and up to 12 on Enterprise.",
      "IP and domain blacklist monitoring, with 32 monitors free. exit1.dev has none.",
      "A server monitoring agent for every uptime monitor.",
      "SMS and phone call alerts on every plan, with credits included from $9.95. exit1.dev has SMS on Pro only and no calls.",
    ],
    faq: [
      {
        question: "What is a good HetrixTools alternative with more monitors?",
        answer:
          "exit1.dev. The free plan covers 50 monitors against 15, Nano is $9/mo for 250 monitors at 30-second checks, and Pro is $24/mo for 1,000 at 15 seconds. HetrixTools Professional is $9.95/mo for 30 monitors.",
      },
      {
        question: "Do both have an API and an MCP server?",
        answer:
          "Yes. HetrixTools includes its v3 API and an official hosted MCP server on every plan, also Free. exit1.dev also has both on every plan, with 1 API key on Free.",
      },
    ],
    relatedPost: undefined,
    pricingNote:
      "HetrixTools figures from its two pricing pages, checked 2026-12-29.",
    sources: [
      { label: "Uptime pricing", href: "https://hetrixtools.com/pricing/uptime-monitor/" },
      { label: "Blacklist pricing", href: "https://hetrixtools.com/pricing/blacklist-monitor/" },
      { label: "HetrixTools API", href: "https://docs.hetrixtools.com/api/v3/" },
    ],
    move: {
      heading: "How to move from HetrixTools",
      intro: "We found no export button for monitors in HetrixTools. With 15 or 30 monitors, copying them by hand is quick. With more, use the API.",
      steps: [
        "In HetrixTools, open API & MCP, then API Keys, and create a key.",
        "Get your monitors with the key as a bearer token: GET https://api.hetrixtools.com/v3/uptime-monitors?per_page=200&page=1. You need the name and the target of each one.",
        MOVE_PASTE,
        MOVE_INTERVAL,
        MOVE_ALERTS,
        "Run both tools for a few days before you stop HetrixTools. You can also keep it for blacklists only.",
      ],
      note: "Blacklist monitors, server agents, keywords, contact lists, status pages and history do not come along.",
    },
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
