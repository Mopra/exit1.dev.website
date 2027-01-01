import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, Check, Minus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHero } from '@/components/PageHero';
import { PageContainer, PageSection, PageShell, SectionContent } from '@/components/PageLayout';
import StructuredData from '@/components/StructuredData';
import { SwitchMailLink } from '@/components/SwitchMailLink';
import { buildBillingUrl, buildSignupUrl } from '@/lib/cta';

// What the import does is checked against these files in the app repo:
// src/lib/uptimerobot-import.ts, src/lib/site-list.ts and src/pages/Onboarding.tsx.
// Plan numbers come from TIER_LIMITS in functions/src/config.ts.

const title = 'Move from UptimeRobot: Steps and What Stays Behind';
const description =
  'Move your monitors from UptimeRobot to exit1.dev with a read-only key or a pasted list. The steps, the time it takes, and what does not come along.';
const url = 'https://exit1.dev/switch/uptimerobot';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: { title: `${title} | exit1.dev`, description, type: 'website', url },
  twitter: { card: 'summary_large_image', title: `${title} | exit1.dev`, description },
};

const CAMPAIGN = 'switch_uptimerobot';

const importSteps = [
  {
    title: 'Make a free account',
    text: 'It takes no card. When you are asked for your first site, choose Add later. In the next step, type your email address. It then gets an alert for every check, also the ones you add later.',
  },
  {
    title: 'Get a read-only key',
    text: 'In UptimeRobot, open Integrations & API, find the API section and create the read-only key. Their free plan has it too.',
  },
  {
    title: 'See your monitors',
    text: 'In exit1.dev, open Checks, then Bulk Import, then From UptimeRobot. Paste the key and press Show my monitors.',
  },
  {
    title: 'Choose and import',
    text: 'Each monitor shows how often it will run and what will be different. Tick the ones you want. Paused monitors are not ticked, because they start running here.',
  },
  {
    title: 'Set what stays behind',
    text: 'Add your keyword rules, and Slack, Teams or Discord under Webhooks. Then send a test email from the Emails page.',
  },
  {
    title: 'Run both for a few days',
    text: 'Keep UptimeRobot on until you trust the new alerts. Then pause it there.',
  },
];

const comesAlong = [
  'Website, API, ping, port and UDP monitors, with name and address',
  'Keyword monitors, as a plain website check',
  'How often to check, or the fastest your plan here allows',
  'The status codes that count as up',
  'Custom headers and basic logins',
];

const staysBehind = [
  'Keyword rules, rules for JSON answers and slow response alerts. Set them again on each check.',
  'Heartbeat monitors. Add them by hand, each gets a new address for your script.',
  'DNS monitors. Add them by hand, on a paid plan. Free does not have them.',
  'Website change and third party monitors. We do not have those.',
  'Who gets the alerts, and your Slack or other channels.',
  'History and uptime numbers. Save what you need first.',
  'Status pages, tags, groups and maintenance windows.',
];

const different = [
  'A redirect counts as up. An imported check does not follow it to the next page.',
  'A certificate that is not valid counts as down.',
  'A UDP port that does not answer counts as up. It is down only when the host reports the port as closed.',
  'Checks run from Frankfurt. On Nano and Pro you can choose Boston instead. When a check fails, the other city tests too before you get an alert.',
];

const plans = [
  { monitors: '50', plan: 'Free', every: '5 minutes', price: '$0' },
  { monitors: '100', plan: 'Indie', every: '1 minute', price: '$4' },
  { monitors: '250', plan: 'Nano', every: '30 seconds', price: '$9' },
  { monitors: '1,000', plan: 'Pro', every: '15 seconds', price: '$24' },
];

const faq = [
  {
    question: 'How long does it take to move from UptimeRobot?',
    answer:
      'Adding 50 monitors takes less than a minute. Making the key and picking your monitors takes a few more. Keyword rules take longest, because you set them one check at a time. Then let both tools run side by side for a few days.',
  },
  {
    question: 'Is it safe to paste my UptimeRobot key?',
    answer:
      'Use the read-only key. It cannot change anything in your UptimeRobot account. Your browser sends it straight to UptimeRobot to read the list. It never reaches our servers, and we do not store it. If a monitor has custom headers or a login, those are copied into your check here.',
  },
  {
    question: 'I have more than 50 monitors. What happens?',
    answer:
      'Every new account starts with 7 days of Nano, which holds 250, with no card. After that you are on Free, unless you pick a plan. Free keeps 50 running and pauses the rest. Nothing is deleted. Indie holds 100 for $4 a month and Pro holds 1,000. You can import up to 500 a day.',
  },
  {
    question: 'When should I stay with UptimeRobot?',
    answer:
      'If you need phone calls as alerts or a mobile app. UptimeRobot has both, and exit1.dev has neither. We read that on their site on 1 January 2027.',
  },
];

const inlineLink =
  'text-foreground underline decoration-dotted underline-offset-4 hover:text-primary transition-colors';
const card = 'rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-6';
const primaryButton =
  'rounded-full border border-transparent px-8 has-[>svg]:px-8 py-6 text-lg font-semibold bg-primary-fill text-primary-foreground hover:bg-primary-fill/90 cursor-pointer';
const outlineButton =
  'rounded-full px-8 py-6 text-lg font-semibold border-foreground/20 hover:bg-foreground/5 cursor-pointer';

export default function MoveFromUptimeRobotPage() {
  return (
    <PageShell>
      <StructuredData
        type="FAQPage"
        data={{
          mainEntity: faq.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: { '@type': 'Answer', text: item.answer },
          })),
        }}
      />
      <PageContainer className="text-pretty">
        <PageHero size="lg">
          <p className="mb-4 text-sm font-semibold uppercase tracking-wider text-foreground/50">
            Switching tools
          </p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6 leading-tight tracking-tight">
            Move from UptimeRobot to exit1.dev
          </h1>
          <p className="text-lg sm:text-xl text-foreground/70 leading-relaxed max-w-2xl">
            You don&apos;t have to type your monitors in again. Import them with a read-only key, or
            paste your list of sites when you sign up. 50 are added in less than a minute. A few
            things you set again by hand, and this page says which.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-4">
            <Button asChild size="lg" className={primaryButton}>
              <a href={buildSignupUrl({ campaign: CAMPAIGN, medium: 'switch_hero' })}>
                Create a free account
                <ArrowRight className="ml-2 w-5 h-5" />
              </a>
            </Button>
            <Button asChild variant="outline" size="lg" className={outlineButton}>
              <a href="#steps">See the steps</a>
            </Button>
          </div>
          <p className="mt-4 text-base text-foreground/60">
            50 monitors are free, checked every 5 minutes. No card.
          </p>
        </PageHero>

        <PageSection className="py-12 sm:py-16">
          <SectionContent size="lg">
            <h2 className="text-2xl sm:text-3xl font-bold mb-6">Two ways. Pick one.</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className={card}>
                <h3 className="text-lg font-semibold mb-2">Quickest: paste the list</h3>
                <p className="text-foreground/70 leading-relaxed">
                  Sign-up asks for your first site. Paste all of them there: one per line, with commas
                  between, or copied from a sheet with the names beside them. You see what was
                  understood before anything is added. Doubles are removed. Every site is checked
                  every 5 minutes to start with.
                </p>
                <p className="mt-3 text-foreground/70 leading-relaxed">
                  Ping, port and UDP monitors come along too, when you copy the row with the column
                  titles from your UptimeRobot sheet. Without it, a plain address is read as a website.
                  Keyword, API, heartbeat and DNS monitors do not come along this way.
                </p>
              </div>
              <div className={card}>
                <h3 className="text-lg font-semibold mb-2">Keep more settings: use the key</h3>
                <p className="text-foreground/70 leading-relaxed">
                  The import with a key also brings how often each monitor runs, its status codes,
                  custom headers and basic logins. Keyword and API monitors come along as plain checks,
                  without their rules. Heartbeat and DNS monitors you add by hand.
                </p>
              </div>
            </div>
          </SectionContent>
        </PageSection>

        <PageSection id="steps" className="py-12 sm:py-16 scroll-mt-20">
          <SectionContent size="lg">
            <h2 className="text-2xl sm:text-3xl font-bold mb-6">The steps with a key</h2>
            <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {importSteps.map((step, i) => (
                <li key={step.title} className={card}>
                  <h3 className="text-lg font-semibold mb-2">
                    <span className="text-foreground/40 mr-2">{i + 1}.</span>
                    {step.title}
                  </h3>
                  <p className="text-foreground/70 leading-relaxed">{step.text}</p>
                </li>
              ))}
            </ol>
            <p className="mt-6 text-foreground/70 leading-relaxed max-w-3xl">
              Rather not do it yourself?{' '}
              <SwitchMailLink
                medium="switch_steps"
                campaign={CAMPAIGN}
                tool="UptimeRobot"
                className={inlineLink}
              >
                Mail me your list
              </SwitchMailLink>{' '}
              and I set it up on your account, free. Leave keys and passwords out of the mail. I&apos;m
              Morten, and I make exit1.dev.
            </p>
          </SectionContent>
        </PageSection>

        <PageSection className="py-12 sm:py-16">
          <SectionContent size="lg">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className={card}>
                <h2 className="text-xl font-semibold mb-4">What comes along with the key</h2>
                <ul className="space-y-3 text-foreground/70">
                  {comesAlong.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-success mt-0.5 flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className={card}>
                <h2 className="text-xl font-semibold mb-4">What does not</h2>
                <ul className="space-y-3 text-foreground/70">
                  {staysBehind.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <Minus className="w-5 h-5 text-foreground/40 mt-0.5 flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="mt-6 text-foreground/70 leading-relaxed max-w-3xl">
              A monitor with a setting we can&apos;t read or don&apos;t support stays behind too. The
              list says why before you import.
            </p>
            <h2 className="mt-12 text-xl font-semibold mb-4">What works differently here</h2>
            <ul className="list-disc space-y-2 pl-5 text-foreground/70 leading-relaxed max-w-3xl">
              {different.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </SectionContent>
        </PageSection>

        <PageSection className="py-12 sm:py-16">
          <SectionContent size="lg">
            <h2 className="text-2xl sm:text-3xl font-bold mb-6">Which plan fits your list</h2>
            <div className="overflow-x-auto rounded-2xl border border-foreground/10 bg-foreground/[0.02]">
              <table className="w-full text-sm sm:text-base">
                <thead>
                  <tr className="border-b border-foreground/10 text-left">
                    <th scope="col" className="px-3 sm:px-5 py-3 font-semibold">Plan</th>
                    <th scope="col" className="px-3 sm:px-5 py-3 font-semibold">Monitors</th>
                    <th scope="col" className="px-3 sm:px-5 py-3 font-semibold">Checked every</th>
                    <th scope="col" className="px-3 sm:px-5 py-3 font-semibold">A month</th>
                  </tr>
                </thead>
                <tbody>
                  {plans.map((row) => (
                    <tr key={row.plan} className="border-b border-foreground/5 last:border-0">
                      <th scope="row" className="px-3 sm:px-5 py-3 text-left font-medium">{row.plan}</th>
                      <td className="px-3 sm:px-5 py-3 text-foreground/70">{row.monitors}</td>
                      <td className="px-3 sm:px-5 py-3 text-foreground/70">{row.every}</td>
                      <td className="px-3 sm:px-5 py-3 text-foreground/70">{row.price}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-6 text-foreground/70 leading-relaxed max-w-3xl">
              Every new account starts with 7 days of Nano, with no card. Indie has 7 free days too, and
              then costs $4 a month. Cancel before that and you pay nothing.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row gap-4">
              <Button asChild size="lg" className={primaryButton}>
                <a href={buildSignupUrl({ campaign: CAMPAIGN, medium: 'switch_plans' })}>
                  Create a free account
                </a>
              </Button>
              <Button asChild variant="outline" size="lg" className={outlineButton}>
                <a href={buildBillingUrl({ plan: 'indie', campaign: CAMPAIGN, medium: 'switch_plans' })}>
                  Try Indie free for 7 days
                </a>
              </Button>
            </div>
          </SectionContent>
        </PageSection>

        <PageSection className="py-12 sm:py-16">
          <SectionContent size="lg">
            <h2 className="text-2xl sm:text-3xl font-bold mb-6">Questions</h2>
            <dl className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {faq.map((item) => (
                <div key={item.question} className={card}>
                  <dt className="text-lg font-semibold mb-2">{item.question}</dt>
                  <dd className="text-foreground/70 leading-relaxed">{item.answer}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 text-foreground/70 leading-relaxed max-w-3xl">
              Still deciding? See{' '}
              <Link href="/compare/uptimerobot" className={inlineLink}>
                exit1.dev next to UptimeRobot
              </Link>
              , with prices and where they are better. Want a list to tick off? Use the{' '}
              <Link href="/blog/exit1-vs-uptimerobot-migration-checklist" className={inlineLink}>
                migration checklist
              </Link>
              . Leaving another tool? Read{' '}
              <Link href="/switch" className={inlineLink}>
                how we move you
              </Link>
              .
            </p>
            <p className="mt-4 text-sm text-foreground/60 leading-relaxed max-w-3xl">
              exit1.dev is not connected to UptimeRobot. Facts about it are from its{' '}
              <a href="https://uptimerobot.com/pricing/" target="_blank" rel="noopener noreferrer" className={inlineLink}>
                pricing page
              </a>{' '}
              and{' '}
              <a href="https://uptimerobot.com/api/v3/" target="_blank" rel="noopener noreferrer" className={inlineLink}>
                API page
              </a>
              , read on 1 January 2027.
            </p>
          </SectionContent>
        </PageSection>
      </PageContainer>
    </PageShell>
  );
}
