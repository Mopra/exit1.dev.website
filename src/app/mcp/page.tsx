import React from 'react';
import { Metadata } from 'next';
import ProductPage from '@/components/ProductPage';
import StructuredData from '@/components/StructuredData';
import { CONNECT_CLIENTS, MCP_CONNECT_COMMANDS } from '@/lib/setupPrompt';
import {
  Bot,
  MessageSquare,
  BarChart3,
  ShieldCheck,
  Zap,
  Globe,
  Bell,
  Code,
  Search,
  Activity,
  Wrench,
} from 'lucide-react';

const OTHER_CLIENTS = CONNECT_CLIENTS.filter((client) => client.id !== 'claude-code');

const AGENT_SIGNUP_EXAMPLE = `POST https://app.exit1.dev/oauth/agent-signup
{"email": "you@example.com", "agent_name": "Claude Code"}`;

export const metadata: Metadata = {
  title: "Uptime Monitoring MCP Server for Claude, Cursor and Codex",
  description: "exit1.dev is an uptime monitor with a hosted MCP server on every plan, Free included. Claude, Cursor or Codex creates the monitors, wires up alerts and fires a real test alert. One command, no API key.",
  keywords: "uptime monitoring MCP server, uptime monitor with MCP, MCP uptime monitor, MCP, Model Context Protocol, MCP server, AI monitoring, Claude Code, Cursor, VS Code, Windsurf, Codex, Gemini, Goose, uptime monitoring AI, agent monitoring setup, conversational monitoring",
  openGraph: {
    title: "Uptime Monitoring MCP Server | exit1.dev",
    description: "One command connects Claude, Cursor or Codex to exit1.dev. Your assistant reads the repo, creates the monitors, configures alerts, and proves delivery works. On every plan, Free included.",
    type: "website",
    url: "https://exit1.dev/mcp",
  },
  twitter: {
    title: "Uptime Monitoring MCP Server | exit1.dev",
    description: "One command connects Claude, Cursor or Codex to exit1.dev. Your assistant reads the repo and sets the monitoring up for you.",
    card: "summary_large_image",
  },
  alternates: {
    canonical: "https://exit1.dev/mcp",
  },
};

const MCPPage = () => {
  const features = [
    {
      title: "It Sets Monitoring Up For You",
      description: "Point your assistant at a project and it reads the repo (deploy configs, env files, health route handlers), works out what should be monitored, and creates the checks. You approve the list; it does the typing.",
      icon: <Wrench className="w-6 h-6 text-foreground" />,
    },
    {
      title: "One Command, No API Key",
      description: "The hosted server uses OAuth. Run one line in your terminal, approve in the browser, done. Sign-up happens inline if you don't have an account yet. No dashboard visit and no key to paste.",
      icon: <Zap className="w-6 h-6 text-foreground" />,
    },
    {
      title: "15 Tools, Read And Write",
      description: "Eight read tools for uptime, history, stats and SLA reports. Seven write tools to create and update checks, pause them, set email recipients, and connect Slack, Discord or Teams. Delete is opt-in and never granted by default.",
      icon: <Bot className="w-6 h-6 text-foreground" />,
    },
    {
      title: "It Proves The Alert Works",
      description: "The setup playbook finishes by firing a real test alert, because a channel that was configured but never tested is the most common way monitoring silently fails. You see the alert arrive before you walk away.",
      icon: <Bell className="w-6 h-6 text-foreground" />,
    },
    {
      title: "Real Health Checks, Not 200-Checking",
      description: "Your assistant finds your /health endpoint and asserts on the response body with JSONPath, because a 200 with a dead database is still a 200. Plus DNS drift, domain expiry, TCP ports, ICMP and cron heartbeats.",
      icon: <ShieldCheck className="w-6 h-6 text-foreground" />,
    },
    {
      title: "Then Ask It Anything",
      description: "\"Is anything down?\" \"What's the uptime on my API this month?\" \"Show me the last ten failures.\" \"Compare response times for the last 7 and 30 days.\" No dashboard, no context switch.",
      icon: <MessageSquare className="w-6 h-6 text-foreground" />,
    },
  ];

  // Competitor facts below were checked against each vendor's own docs on
  // 2026-11-14, UptimeRobot's plans and Uptime Kuma again on 2027-01-01. Re-check before editing: this page used to claim nobody else
  // had an MCP server, and that stopped being true.
  const faq = [
    {
      question: "Which uptime monitors have an MCP server?",
      answer: "As of January 2027, exit1.dev, UptimeRobot, Better Stack, Hyperping, HetrixTools and Checkly have one. StatusCake ships a local, read-only one. Uptime Kuma has an early one in its 3.0 beta: read only, off by default and marked alpha. We found no official server for Pingdom or Gatus. exit1.dev includes MCP on every plan, Free included, and so does UptimeRobot. exit1.dev also lets your agent create the account, and its setup playbook ends by firing a real test alert.",
    },
    {
      question: "What does uptime monitoring with MCP cost on exit1.dev?",
      answer: "MCP is included on every plan. Free is $0 for 50 monitors at 5-minute checks. Indie is $4/month for 100 monitors at 1-minute checks. Nano is $9/month for 250 monitors at 30-second checks. Pro is $24/month for 1,000 monitors at 15-second checks. Every plan also includes the REST API.",
    },
    {
      question: "What is MCP?",
      answer: "MCP (Model Context Protocol) is an open standard that lets AI assistants connect to external tools and data. Exit1's MCP server gives your assistant both read and write access to your monitoring, so it can set monitoring up for you, then answer questions about it in plain language.",
    },
    {
      question: "How do I set it up?",
      answer: `For Claude Code, run one line in your terminal, in your project folder: ${MCP_CONNECT_COMMANDS}. Your browser opens, you sign in (or sign up, which happens inline), approve the permissions, and you're connected. Then start Claude Code. No API key and no Node.js install. Cursor, Codex, VS Code and Claude Desktop have their own short step, listed on this page.`,
    },
    {
      question: "Can my agent create the account for me?",
      answer: "Yes. An agent can sign you up with one call to POST https://app.exit1.dev/oauth/agent-signup, passing your email. It gets a token back and can create checks straight away, over the REST API or this MCP server. The exit1-mcp npm package does the same through its create_account tool. Checks run immediately, up to 5 of them and each at most every 15 minutes until you claim the account, but no alerts are sent until you open the email exit1 sends you and claim the account. That is also where you decide whether the agent keeps access. Unclaimed accounts are paused after 7 days and deleted after 30.",
    },
    {
      question: "Which AI assistants are supported?",
      answer: "Any client that supports remote MCP servers with OAuth can use the hosted server. By their own docs, that includes Claude Code, Claude Desktop, Cursor, VS Code with Copilot, Codex, Gemini CLI, Windsurf (now Devin Desktop) and ChatGPT. For a client without it, the npm package exit1-mcp gives the same tools on your own machine with an API key.",
    },
    {
      question: "Can it change or delete my monitors?",
      answer: "It can create, update and pause monitors, and configure alert channels. That is the point, and it is what lets an agent set monitoring up for you. Deleting is separate: the checks:delete scope is never granted unless a client explicitly asks for it, and the consent screen shows you every permission before you approve. You can revoke any connection at app.exit1.dev/mcp, which kills every token issued to that client within a minute.",
    },
    {
      question: "What can I ask my AI assistant?",
      answer: "\"Set up monitoring for this project.\" \"Is anything down right now?\" \"What's the uptime for my API over 30 days?\" \"Show the last 10 failures for production.\" \"Add a check on staging and send alerts to #ops in Slack.\" \"Monitor my nightly billing cron as a heartbeat, and add the ping to the script.\"",
    },
    {
      question: "Is MCP available on the free plan?",
      answer: "Yes. The hosted server has no plan requirement at all, and the local npm package needs an API key that every plan can mint, Free included. Normal plan limits still apply either way. Free covers 50 monitors at 5-minute intervals, DNS checks start on Indie, and domain expiry checks on Nano. Your assistant calls get_account first so it plans within whatever your plan allows.",
    },
    {
      question: "Do I need to install anything?",
      answer: "Not for the hosted server. It runs on our infrastructure and your client connects over HTTP. The local option needs Node.js 18+ and installs itself via npx, with no manual package install.",
    },
    {
      question: "What are the rate limits?",
      answer: "The hosted server allows at least 30 requests and 15 writes a minute per connection, and more requests on Pro. The npm package with an API key follows your plan's API limits. Those are lower, above all on Free, so use the hosted server to set up many checks at once. All numbers are in the API reference in our docs.",
    },
  ];

  const technicalDetails = {
    architecture:
      "Two transports, one identical tool surface. The hosted server is a stateless streamable-HTTP endpoint at app.exit1.dev/mcp/v1, authenticated with OAuth 2.1 (PKCE, dynamic client registration). Your client registers itself, so there is nothing to configure. The local option is the exit1-mcp npm package running on your machine over stdio with an API key. Every tool in both is a thin wrapper over the public REST API, so tier caps, scope checks, rate limits and URL validation are enforced server-side and cannot be bypassed through the MCP surface.",
    performance:
      "The hosted server needs no install. The first call after a quiet spell can take a little longer. The local package runs via npx and has a single runtime dependency, the official MCP SDK. If you let it create your account, it saves the login on your machine in ~/.exit1/credentials.json.",
    api:
      "15 tools. Read: get_account, list_checks, get_check, get_check_history, get_check_stats, get_status_page, get_sla_report (SLA reports are part of Pro), get_alert_settings. Write: create_check, update_check, toggle_check, delete_check, set_email_alerts, add_webhook_alert, send_test_alert. Plus a setup_monitoring prompt carrying the full playbook. The npm package has the same 15 from version 0.5.0, and one more, create_account, which only shows when you start it without a login or API key. Every tool is annotated with readOnlyHint, and delete_check with destructiveHint, so your client can warn you before it acts. Published as exit1-mcp on npm and as dev.exit1/exit1-mcp on the official MCP registry.",
  };

  const relatedFeatures = [
    {
      title: "API & Webhooks",
      description: "Full REST API access for programmatic integration. The MCP server is built on top of the same API.",
      href: "/api-webhooks",
      icon: <Code className="w-6 h-6 text-foreground" />,
    },
    {
      title: "Analytics & Reports",
      description: "Track uptime trends and response times. MCP lets you query the same data conversationally.",
      href: "/analytics",
      icon: <BarChart3 className="w-6 h-6 text-foreground" />,
    },
    {
      title: "Smart Alerting",
      description: "Email, SMS and webhooks. Your assistant can set up email and webhook alerts for you, and send a test to each.",
      href: "/alerting",
      icon: <Bell className="w-6 h-6 text-foreground" />,
    },
    {
      title: "Status Pages",
      description: "Public status pages for your customers. Query their current state via MCP.",
      href: "/status-pages",
      icon: <Globe className="w-6 h-6 text-foreground" />,
    },
    {
      title: "Live Checks",
      description: "Watch probes stream live in the browser while your AI assistant queries the same data via MCP.",
      href: "/live-checks",
      icon: <Activity className="w-6 h-6 text-foreground" />,
    },
    {
      title: "US & EU Monitoring",
      description: "Checks run from Frankfurt or Boston, and the other region confirms a failure before you are alerted.",
      href: "/global-monitoring",
      icon: <Search className="w-6 h-6 text-foreground" />,
    },
  ];

  return (
    <>
      <StructuredData
        type="Product"
        data={{
          name: "exit1.dev MCP Server",
          description:
            "Connect Claude, Cursor, VS Code, Windsurf, Codex, Gemini and more to exit1.dev over the Model Context Protocol. Your assistant reads the repo, creates the monitors, configures alerts, and answers uptime questions in plain language.",
          url: "https://exit1.dev/mcp",
          brand: {
            "@type": "Brand",
            name: "exit1.dev",
          },
          offers: {
            "@type": "Offer",
            price: "0",
            priceCurrency: "USD",
            availability: "https://schema.org/InStock",
          },
          category: "Uptime Monitoring",
          features: features.map((f) => f.title),
        }}
      />

      <StructuredData
        type="FAQPage"
        data={{
          mainEntity: faq.map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: item.answer,
            },
          })),
        }}
      />

      <ProductPage
        title="Set up monitoring from your editor"
        subtitle="One command. Your AI assistant does the rest."
        description="exit1.dev is an uptime monitor with an MCP server on every plan, Free included. Connect it to Claude, Cursor, Codex or any MCP client. Your assistant reads the repo, works out what should be monitored, creates the checks, configures alerts, and fires a real test alert to prove delivery works. Then you can just ask it about uptime."
        features={features}
        ctaText="Get started free"
        ctaHref="https://app.exit1.dev/sign-up"
        seoTitle="Uptime Monitoring MCP Server | exit1.dev"
        seoDescription="One command connects Claude, Cursor or Codex to exit1. Your assistant reads the repo, creates the monitors, configures alerts, and proves delivery works. No API key required."
        faq={faq}
        technicalDetails={technicalDetails}
        relatedFeatures={relatedFeatures}
        heroExtra={
          // The hosted one-liner is the whole pitch, so it goes above the fold
          // rather than behind a docs link. Visitors arriving from an MCP
          // directory already know what MCP is. They want the command.
          <section className="mx-auto w-full max-w-3xl px-4 pb-12 sm:px-6">
            <div className="rounded-xl border border-border/60 bg-card/50 p-4 sm:p-6">
              <p className="mb-3 text-sm text-muted-foreground">
                Claude Code: run this in your terminal, in your project folder, before you start it.
                Your browser opens to sign in. Then start Claude Code and ask it to set up monitoring.
              </p>
              <pre className="whitespace-pre-wrap break-words rounded-lg border border-border/60 bg-muted/40 p-3 text-left text-xs leading-relaxed sm:text-sm">
                <code>{MCP_CONNECT_COMMANDS}</code>
              </pre>
              <p className="mt-3 text-xs text-muted-foreground">
                OAuth in the browser, no API key. Sign-up happens inline if you don&rsquo;t have an
                account. This connects one project. To connect all of them, add{' '}
                <code className="font-mono">--scope user</code> after{' '}
                <code className="font-mono">mcp add</code>.
              </p>

              <div id="clients" className="mt-5 scroll-mt-24 space-y-2 text-left">
                {OTHER_CLIENTS.map((client) => (
                  <details key={client.id} className="rounded-lg border border-border/60 px-3 py-2">
                    <summary className="cursor-pointer text-sm font-medium text-foreground">{client.label}</summary>
                    <p className="mt-2 text-xs text-muted-foreground">{client.hint}</p>
                    <pre className="mt-2 mb-1 overflow-x-auto rounded-lg border border-border/60 bg-muted/40 p-3 text-xs leading-relaxed sm:text-sm">
                      <code>{client.snippet}</code>
                    </pre>
                  </details>
                ))}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Another client? Add https://app.exit1.dev/mcp/v1 as an HTTP MCP server with OAuth, or see{' '}
                <a
                  href="https://docs.exit1.dev/integrations/mcp"
                  className="underline underline-offset-4 hover:text-foreground"
                >
                  the docs, also for the npm package
                </a>
                .
              </p>
            </div>

            {/* Agent signup: the path for visitors with no account. Facts mirror
                docs.exit1.dev/integrations/agent-signup; don't embellish them. */}
            <div className="mt-4 rounded-xl border border-border/60 bg-card/50 p-4 sm:p-6">
              <h2 className="text-base font-semibold text-foreground">
                No account? Your agent can create one
              </h2>
              <p className="mt-2 mb-3 text-sm text-muted-foreground">
                It asks for your email and makes one call. The response carries a token it can use
                right away, over REST or this MCP server.
              </p>
              <pre className="overflow-x-auto rounded-lg border border-border/60 bg-muted/40 p-3 text-left text-xs leading-relaxed sm:text-sm">
                <code>{AGENT_SIGNUP_EXAMPLE}</code>
              </pre>
              <p className="mt-3 text-sm text-muted-foreground">
                With the npm package, start <code className="font-mono">exit1-mcp</code> without an
                API key and your agent gets a <code className="font-mono">create_account</code> tool
                that does the same.
              </p>
              <p className="mt-3 text-xs text-muted-foreground">
                Alerts start once you claim the account from the email exit1 sends you. That&rsquo;s
                also where you decide whether the agent keeps access. Until then the account holds 5
                checks and runs each at most every 15 minutes.{' '}
                <a
                  href="https://docs.exit1.dev/integrations/agent-signup"
                  className="underline underline-offset-4 hover:text-foreground"
                >
                  How agent signup works
                </a>
                .
              </p>
            </div>
          </section>
        }
      />
    </>
  );
};

export default MCPPage;
