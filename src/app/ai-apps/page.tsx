import Link from 'next/link';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Check, Minus } from 'lucide-react';
import { MonitorForm } from '@/components/MonitorForm';
import { PageHero } from '@/components/PageHero';
import { PageContainer, PageSection, PageShell, SectionContent } from '@/components/PageLayout';
import { AI_APPS_PROMPT, EXIT1_MCP_URL } from '@/lib/aiAppsPrompt';
import { CopySetupText } from './CopySetupText';

const title = 'Know When Your AI-Built App Is Down';
const description =
  'Built an app with Lovable, Bolt, v0 or Cursor? Paste one text into your AI tool, and it sets up an email for when the app stops working. Free, no card.';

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

// Done from start to end on Bolt's Free plan on 24 December 2026, with an exit1
// account that existed already. Turning the connector on from Bolt's start page
// did not carry over to the project, so step 4 has to be done inside it.
const boltSteps = [
  {
    title: 'Open the form',
    text: 'In Bolt, choose Connectors in the left menu, and press Custom.',
  },
  {
    title: 'Fill it in, and choose MCP OAuth',
    text: 'Name is exit1. URL is the address above. Transport Type stays on HTTP. Authentication starts on None. Change it to MCP OAuth, and press Add MCP server.',
  },
  {
    title: 'Say yes on our side',
    text: 'exit1.dev opens. If it does not, click exit1 in the list and press Connect. Sign in, or choose Create a free account if you are new, and press Approve. Back in Bolt, exit1 now says Connected.',
  },
  {
    title: 'Turn it on inside your project',
    text: 'Open the project of your app. Press the plus sign in the chat box, choose Connectors, and turn on exit1. Without this, Bolt cannot add anything.',
  },
  {
    title: 'Paste the text in the chat',
    text: 'Paste the text from step 2 below and send it. Bolt shows a long text as a small box that says Pasted. That is fine, it still reads it.',
  },
  {
    title: 'Answer its questions',
    text: 'Bolt asks for the address of your app, shows what it wants to watch, and waits for your yes. A ready answer such as "Yes create the check" only fills the chat box, so press send after it. At the end it sends you a test email.',
  },
];

// Replit and Base44: seen in a Free account on 24 December 2026. Replit connects,
// but its chat asked for a paid plan. Base44 has no custom MCP button on Free.
const connect = [
  {
    name: 'Replit',
    steps:
      'Integrations in the left menu, Your integrations, Add custom, Add personal MCP server. Type the name and the address, press Test & save, then Authorize exit1, then Approve on our page. This part I tested on 24 December 2026, and it works. The rest I could not test: my free account has to choose a paid plan before it can chat, from $20 a month.',
    href: 'https://docs.replit.com/build/connect-via-mcp',
  },
  {
    name: 'Base44',
    steps:
      'Only on their Builder plan or higher. On the Free plan there is no button for it, so I have not tested it. Their help page says: Connectors, Add custom MCP, OAuth, Sign in and add. Then set its tools to Read & write. On a smaller plan, add your app by hand at the bottom of this page.',
    href: 'https://docs.base44.com/documentation/integrations/mcp-connections',
  },
  {
    name: 'Cursor, Claude Code, Codex',
    steps: 'One command or a few lines of settings. They are on our page for AI tools.',
    href: '/mcp#clients',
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

function TestedTool({
  name,
  tested,
  steps,
  help,
  children,
}: {
  name: string;
  tested: string;
  steps: { title: string; text: string }[];
  help: string;
  children: ReactNode;
}) {
  return (
    <div className={`${card} mb-4`}>
      <h3 className="text-xl font-semibold mb-2">{name}, step by step</h3>
      <p className="text-foreground/70 leading-relaxed mb-5 max-w-3xl">{tested}</p>
      <ol className="space-y-4">
        {steps.map((step, i) => (
          <li key={step.title} className="flex items-start gap-3">
            <span className="text-foreground/40 font-semibold">{i + 1}.</span>
            <p className="text-foreground/70 leading-relaxed max-w-3xl">
              <strong className="text-foreground">{step.title}.</strong> {step.text}
            </p>
          </li>
        ))}
      </ol>
      <p className="mt-5 text-foreground/70 leading-relaxed max-w-3xl">
        {children}{' '}
        <a href={help} target="_blank" rel="noopener noreferrer" className={inlineLink}>
          {name} help
        </a>
      </p>
    </div>
  );
}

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
            <TestedTool
              name="Lovable"
              tested="Tested with Lovable on 23 December 2026, on its Free plan, with a simple page without a database. Lovable says custom connections work on all its plans."
              steps={lovableSteps}
              help="https://docs.lovable.dev/integrations/custom-mcp"
            >
              Chat is covered by Lovable&apos;s free daily allowance first. Only the extra address for a
              database has to be built. Switch back to Build for that part. It uses build credits, and
              Free has 5 a day. Is MCP server grey? Then the owner of your workspace has turned it off.
            </TestedTool>
            <TestedTool
              name="v0"
              tested="Tested with v0 on 23 December 2026, on its Free plan, with a simple page without a database."
              steps={v0Steps}
              help="https://v0.app/docs/MCP"
            >
              The whole chat took about 4 minutes and used less than 10 cents of the free credit. To
              find your app, v0 may look through the list of your Vercel projects.
            </TestedTool>
            <TestedTool
              name="Bolt"
              tested="Tested with Bolt on 24 December 2026, on its Free plan, with a simple page without a database."
              steps={boltSteps}
              help="https://support.bolt.new/building/using-bolt/connect-mcp"
            >
              The chat took about 5 minutes. It uses your Bolt tokens, and the free plan has a daily
              limit. Start with a fresh day if you have built a lot today.
            </TestedTool>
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
              Lovable, v0 and Bolt are tested from start to end. If a step looks different for you, write
              to{' '}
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
                  Nothing for up to 50 addresses, looked at every 5 minutes, with email. An account you
                  make yourself starts with 7 days of a bigger plan, no card, and then goes to Free by
                  itself. Text messages are on Pro.{' '}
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
