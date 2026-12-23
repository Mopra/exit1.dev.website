import Link from 'next/link';
import type { Metadata } from 'next';
import { Check, Minus } from 'lucide-react';
import { MonitorForm } from '@/components/MonitorForm';
import { PageHero } from '@/components/PageHero';
import { PageContainer, PageSection, PageShell, SectionContent } from '@/components/PageLayout';
import { AI_APPS_PROMPT, EXIT1_MCP_URL } from '@/lib/aiAppsPrompt';
import { CopySetupText } from './CopySetupText';

const title = 'Know When Your AI-Built App Is Down';
const description =
  'Built an app with Lovable, Bolt, Replit, v0, Base44 or Cursor? Paste one text into your AI tool, and it sets up an email for when the app stops working. Free, no card.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: 'https://exit1.dev/ai-apps' },
  openGraph: {
    title: `${title} | exit1.dev`,
    description,
    type: 'website',
    url: 'https://exit1.dev/ai-apps',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${title} | exit1.dev`,
    description,
  },
};

const CAMPAIGN = 'ai_apps';

const night = [
  {
    time: '03:12',
    text: 'Your app stops answering. You are asleep, and your AI tool is closed. Nobody is looking.',
  },
  {
    time: 'Within 5 minutes',
    text: 'exit1.dev opens your app, as it does all day, and gets an error. It tries again, and a second server on another continent tries too. One hiccup does not wake you.',
  },
  {
    time: 'A few minutes later',
    text: 'You get an email that says which app is down, and what the error was. On the free plan it usually comes within 10 minutes of the failure.',
  },
  {
    time: 'When it works again',
    text: 'You get a second email. It says the app is back.',
  },
];

// Done from start to end on Lovable's Free plan on 23 December 2026, with an
// exit1 account that existed already.
const lovableSteps = [
  {
    title: 'Open the form',
    text: 'In Lovable, choose Connectors in the left menu, then Add custom at the bottom, then MCP server.',
  },
  {
    title: 'Fill in two fields',
    text: 'Server name is exit1. Server URL is the address above. Leave the rest as it is, and press Add & authorize.',
  },
  {
    title: 'Say yes on our side',
    text: 'exit1.dev opens. Sign in, or choose Create a free account if you are new, and press Approve. Back in Lovable, exit1 now says Connected.',
  },
  {
    title: 'Paste the text in Chat',
    text: 'Open your project. Under the chat box, switch from Build to Chat, paste the text from step 2 below and send it. Lovable turns a long text into a small file in the chat. That is fine, it still reads it.',
  },
  {
    title: 'Answer, and allow each step',
    text: 'Lovable shows what it wants to watch and asks for the address of your app. Before it adds something, a small card asks for your OK. The big button says Always allow. For a yes to this one time only, press the arrow next to it and choose Allow once.',
  },
];

// Done from start to end on v0's Free plan on 23 December 2026, with an exit1
// account that existed already. The test mail was delivered.
const v0Steps = [
  {
    title: 'Open the form',
    text: 'In v0, choose Plugins in the left menu. Scroll down to MCP, and press Connect custom.',
  },
  {
    title: 'Fill it in, and choose OAuth',
    text: 'Name is exit1. URL is the address above. Authentication starts on None. Change it to OAuth, and press Authorize.',
  },
  {
    title: 'Say yes on our side',
    text: 'exit1.dev opens. Sign in, or choose Create a free account if you are new, and press Approve. Back in v0, exit1 now says Connected.',
  },
  {
    title: 'Paste the text in the chat',
    text: 'Open the chat of your app, paste the text from step 2 below and send it. v0 shows a long text as [Pasted 23 lines]. That is fine, it still reads it.',
  },
  {
    title: 'Answer its questions',
    text: 'v0 asks for the address of your app, shows what it wants to watch, and waits for your yes. Choose an answer and press Submit. At the end it sends you a test email.',
  },
];

// Read in each tool's own help pages on 23 December 2026.
const connect = [
  {
    name: 'Bolt',
    steps:
      'The plus sign in the chat box, Connectors, Manage connectors, Custom MCP server. Choose HTTP and MCP OAuth, then Connect. Turn it on for your project too.',
    href: 'https://support.bolt.new/building/using-bolt/connect-mcp',
  },
  {
    name: 'Replit',
    steps: 'Settings, Integrations, Your integrations, Add custom, Add personal MCP server.',
    href: 'https://docs.replit.com/build/connect-via-mcp',
  },
  {
    name: 'Base44',
    steps:
      'Connectors, Add custom MCP, sign in with OAuth. Then set its tools to Read & write. Needs their Builder plan or higher.',
    href: 'https://docs.base44.com/documentation/integrations/mcp-connections',
  },
  {
    name: 'Cursor, Claude Code, Codex',
    steps: 'One command or a few lines of settings. They are on our page for AI tools.',
    href: '/mcp',
  },
];

const notices = [
  'The app does not answer, or shows an error page',
  'The address is gone, for example because the app was unpublished',
  'Your own domain stops pointing to the app',
  'The security certificate is broken, or runs out soon',
  'The database is paused or broken. This one often needs a small extra address in your app, and the text above offers to make it',
];

const misses = [
  'A login or a payment that fails after the page has opened. exit1.dev sees that the page opens. It does not log in or pay',
  'A key that ran out, unless the extra address in your app uses that key',
  'Wrong numbers, missing data, or a button that does nothing',
  'Private data that is open to others. Use a security check for that',
];

const inlineLink =
  'text-foreground underline decoration-dotted underline-offset-4 hover:text-primary transition-colors';
const card = 'rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-6';

export default function AiAppsPage() {
  return (
    <PageShell>
      <PageContainer>
        <PageHero size="lg">
          <p className="mb-4 text-sm font-semibold uppercase tracking-wider text-foreground/50">
            For apps built with AI
          </p>
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold mb-6 leading-tight tracking-tight">
            Your app is live.
            <br />
            Who tells you when it isn&apos;t?
          </h1>
          <p className="text-xl sm:text-2xl text-foreground/70 leading-relaxed max-w-2xl">
            exit1.dev opens your app every 5 minutes, day and night, and emails you when it stops
            working. You don&apos;t have to set it up. Paste one text into the AI tool that built
            your app, and it does the work.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-4">
            <CopySetupText
              text={AI_APPS_PROMPT}
              label="Copy the text"
              target="prompt"
              medium="ai_apps_hero"
              campaign={CAMPAIGN}
            />
            <a href="#connect" className={inlineLink}>
              First time? Connect your tool first
            </a>
          </div>
          <p className="mt-6 text-base text-foreground/60">Free for up to 50 addresses. No card.</p>
        </PageHero>

        <PageSection className="py-12 sm:py-16">
          <SectionContent size="lg">
            <h2 className="text-2xl sm:text-3xl font-bold mb-6">
              What happens when your app goes down at night
            </h2>
            <ol className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {night.map((step) => (
                <li key={step.time} className={card}>
                  <h3 className="text-lg font-semibold mb-2">{step.time}</h3>
                  <p className="text-foreground/70 leading-relaxed">{step.text}</p>
                </li>
              ))}
            </ol>
            <p className="mt-6 text-foreground/70 leading-relaxed max-w-3xl">
              Without this, you find out when you open the app yourself, or when a user takes the
              trouble to write to you.
            </p>
          </SectionContent>
        </PageSection>

        <PageSection id="connect" className="py-12 sm:py-16 scroll-mt-24">
          <SectionContent size="lg">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3">1. Connect your tool, one time</h2>
            <p className="text-foreground/70 leading-relaxed mb-6 max-w-3xl">
              Your tool needs a link to exit1.dev. Add it under the name exit1 with the address
              below. A page opens where you sign in. New here? Choose Create a free account on that page, then say
              yes to the connection.
            </p>
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center gap-3">
              <code className="select-all break-all rounded-xl border border-foreground/10 bg-foreground/[0.03] px-4 py-3 font-mono text-sm text-foreground/80">
                {EXIT1_MCP_URL}
              </code>
              <CopySetupText
                text={EXIT1_MCP_URL}
                label="Copy the address"
                target="address"
                medium="ai_apps_connect"
                campaign={CAMPAIGN}
                variant="outline"
              />
            </div>
            <div className={`${card} mb-4`}>
              <h3 className="text-xl font-semibold mb-2">Lovable, step by step</h3>
              <p className="text-foreground/70 leading-relaxed mb-5 max-w-3xl">
                Tested with Lovable on 23 December 2026, on its Free plan, with a simple page without a
                database. Lovable says custom connections work on all its plans.
              </p>
              <ol className="space-y-4">
                {lovableSteps.map((step, i) => (
                  <li key={step.title} className="flex items-start gap-3">
                    <span className="text-foreground/40 font-semibold">{i + 1}.</span>
                    <p className="text-foreground/70 leading-relaxed max-w-3xl">
                      <strong className="text-foreground">{step.title}.</strong> {step.text}
                    </p>
                  </li>
                ))}
              </ol>
              <p className="mt-5 text-foreground/70 leading-relaxed max-w-3xl">
                Chat is covered by Lovable&apos;s free daily allowance first. Only the extra address
                for a database has to be built. Switch back to Build for that part. It uses build
                credits, and Free has 5 a day. Is MCP server grey? Then the owner of your workspace
                has turned it off.{' '}
                <a
                  href="https://docs.lovable.dev/integrations/custom-mcp"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={inlineLink}
                >
                  Lovable help
                </a>
              </p>
            </div>
            <div className={`${card} mb-4`}>
              <h3 className="text-xl font-semibold mb-2">v0, step by step</h3>
              <p className="text-foreground/70 leading-relaxed mb-5 max-w-3xl">
                Tested with v0 on 23 December 2026, on its Free plan, with a simple page without a
                database.
              </p>
              <ol className="space-y-4">
                {v0Steps.map((step, i) => (
                  <li key={step.title} className="flex items-start gap-3">
                    <span className="text-foreground/40 font-semibold">{i + 1}.</span>
                    <p className="text-foreground/70 leading-relaxed max-w-3xl">
                      <strong className="text-foreground">{step.title}.</strong> {step.text}
                    </p>
                  </li>
                ))}
              </ol>
              <p className="mt-5 text-foreground/70 leading-relaxed max-w-3xl">
                The whole chat took about 4 minutes and used less than 10 cents of the free credit. To
                find your app, v0 may look through the list of your Vercel projects.{' '}
                <a
                  href="https://v0.app/docs/MCP"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={inlineLink}
                >
                  v0 help
                </a>
              </p>
            </div>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {connect.map((tool) => (
                <li key={tool.name} className={card}>
                  <h3 className="text-lg font-semibold mb-2">{tool.name}</h3>
                  <p className="text-foreground/70 leading-relaxed mb-3">{tool.steps}</p>
                  {tool.href.startsWith('/') ? (
                    <Link href={tool.href} className={`text-sm ${inlineLink}`}>
                      See the steps
                    </Link>
                  ) : (
                    <a
                      href={tool.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`text-sm ${inlineLink}`}
                    >
                      {tool.name} help
                    </a>
                  )}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-foreground/70 leading-relaxed max-w-3xl">
              Lovable and v0 are tested from start to end. The short steps for Bolt, Replit and Base44 come
              from their own help pages, read on 23 December 2026, and I have not tried them yet. If one is
              different for you, write to{' '}
              <a href="mailto:connect@exit1.dev" className={inlineLink}>
                connect@exit1.dev
              </a>{' '}
              and I will help. I&apos;m Morten, and I make exit1.dev.
            </p>
          </SectionContent>
        </PageSection>

        <PageSection className="py-12 sm:py-16">
          <SectionContent size="lg">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3">2. Paste this text</h2>
            <p className="text-foreground/70 leading-relaxed mb-6 max-w-3xl">
              Open the project of your app and paste it into the chat. Your tool shows you what it
              wants to watch and waits for your yes. You don&apos;t need to understand every line.
            </p>
            <CopySetupText
              text={AI_APPS_PROMPT}
              label="Copy the text"
              target="prompt"
              medium="ai_apps_text"
              campaign={CAMPAIGN}
            />
            <pre className="mt-6 select-all whitespace-pre-wrap break-words rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-5 font-mono text-sm text-foreground/75 leading-relaxed">
              {AI_APPS_PROMPT}
            </pre>
            <p className="mt-4 text-foreground/70 leading-relaxed max-w-3xl">
              Your tool may charge its own credits for the chat, as it does for any message.
            </p>
          </SectionContent>
        </PageSection>

        <PageSection className="py-12 sm:py-16">
          <SectionContent size="lg">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className={card}>
                <h2 className="text-xl font-semibold mb-4">What you hear about</h2>
                <ul className="space-y-3 text-foreground/70">
                  {notices.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-success mt-0.5 flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className={card}>
                <h2 className="text-xl font-semibold mb-4">What it does not see</h2>
                <ul className="space-y-3 text-foreground/70">
                  {misses.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <Minus className="w-5 h-5 text-foreground/40 mt-0.5 flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="mt-6 text-foreground/70 leading-relaxed max-w-3xl">
              <strong className="text-foreground">Why the database is special.</strong> In many of
              these apps the front page still opens when the database is paused. It looks fine from
              outside, but nobody can log in. The small extra address reads one row from the
              database, so exit1.dev can tell. It does not keep a free database from being paused.
            </p>
          </SectionContent>
        </PageSection>

        <PageSection className="py-12 sm:py-16">
          <SectionContent size="lg">
            <h2 className="text-2xl sm:text-3xl font-bold mb-6">Good to know</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className={card}>
                <h3 className="text-lg font-semibold mb-2">Your tool may have this already</h3>
                <p className="text-foreground/70 leading-relaxed">
                  Do you pay for Replit and publish there? It has{' '}
                  <a
                    href="https://docs.replit.com/features/publishing/monitoring-a-deployment"
                    target="_blank"
                    rel="noopener noreferrer"
                    className={inlineLink}
                  >
                    its own email for when an app is down
                  </a>
                  . Turn that on first. Lovable and Base44 have monitoring on paid plans. It looks at
                  your code or at errors your visitors meet.
                </p>
              </div>
              <div className={card}>
                <h3 className="text-lg font-semibold mb-2">What it costs</h3>
                <p className="text-foreground/70 leading-relaxed">
                  Nothing for up to 50 addresses, looked at every 5 minutes, with email. New accounts
                  start with 7 days of a bigger plan, no card, and then go to Free by themselves. Text
                  messages are on Pro.{' '}
                  <Link href="/pricing" className={inlineLink}>
                    See the plans
                  </Link>
                  .
                </p>
              </div>
              <div className={card}>
                <h3 className="text-lg font-semibold mb-2">Each look is a visit</h3>
                <p className="text-foreground/70 leading-relaxed">
                  Every 5 minutes is 288 visits a day. Most hosting does not mind. If yours sleeps
                  when nobody is there, or charges per visit, choose every 15 or 30 minutes.
                </p>
              </div>
            </div>
          </SectionContent>
        </PageSection>

        <PageSection className="py-12 sm:py-16">
          <SectionContent size="lg">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3">Rather do it by hand?</h2>
            <p className="text-foreground/70 leading-relaxed mb-6 max-w-3xl">
              Type the address of your app and make a free account. The address is filled in for you.
            </p>
            <div className="max-w-2xl">
              <MonitorForm
                campaign={CAMPAIGN}
                medium="ai_apps_form"
                submitLabel="Watch my app"
                helperText={null}
              />
            </div>
          </SectionContent>
        </PageSection>
      </PageContainer>
    </PageShell>
  );
}
