import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, Check, Mail, Minus, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHero } from '@/components/PageHero';
import { PageContainer, PageSection, PageShell, SectionContent } from '@/components/PageLayout';
import { SwitchMailLink } from '@/components/SwitchMailLink';
import { buildSignupUrl } from '@/lib/cta';
import { SWITCH_EMAIL, switchMailTemplate } from '@/lib/switchMail';
import { competitors } from '@/content/competitors';

const title = 'We Move You: Switch Uptime Monitor Without the Work';
const description =
  'Switching to exit1.dev? Send your list of sites, and the maker sets them up on your account. Free, on any plan. Or paste the whole list yourself when you sign up.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: 'https://exit1.dev/switch' },
  openGraph: {
    title: `${title} | exit1.dev`,
    description,
    type: 'website',
    url: 'https://exit1.dev/switch',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${title} | exit1.dev`,
    description,
  },
};

const CAMPAIGN = 'switch';

const whatToSend = [
  'The addresses of your sites. A list in the mail, a CSV file or an export from your old tool all work.',
  'A name for each site, if you want one.',
  'The tool you leave. No list at hand? Tell me the tool, and I tell you how to get your list out.',
  'How often each site should be checked, and any text that must be on the page.',
];

const whatHappens = [
  {
    title: 'Make a free account',
    text: 'It takes no credit card. Then mail me from the same address, so I know the account is yours.',
  },
  {
    title: 'I set up your sites',
    text: 'I add them to your account and write back when they run. Usually within a day. I am one person, so it is slower on busy days, and over Christmas and New Year.',
  },
  {
    title: 'You turn on the alerts',
    text: 'Open Emails, add your address and send a test email. Slack, Discord and Teams go under Webhooks.',
  },
  {
    title: 'Run both for a few days',
    text: 'Keep your old tool on until you trust the new one. Then turn it off.',
  },
];

const comesAlong = [
  'Websites, APIs, ping, TCP and UDP ports, and WebSockets',
  'Names and how often to check, down to the fastest your plan allows',
  'Status codes that count as up',
  'Text that must be on the page, when I set it up or you use a CSV file. The UptimeRobot import does not copy keyword rules',
];

const staysBehind = [
  'History and uptime numbers. Save the reports you need first.',
  'Status pages of your old tool. You make a new one here.',
  'Who gets the alerts. You add addresses and channels yourself.',
  'Scripted browser tests. exit1.dev does not have them.',
];

const doItYourself = [
  {
    title: 'While you sign up',
    text: 'Sign-up asks for your first site. Paste all of them there: lines, commas, or a column from a sheet with the names beside it. Ping, port and UDP monitors from an UptimeRobot sheet come along too, when you copy the row with the column titles. 50 sites are added in less than a minute.',
    href: buildSignupUrl({ campaign: 'switch', medium: 'switch_paste' }),
    link: 'Sign up and paste your list',
  },
  {
    title: 'From UptimeRobot',
    text: 'Make a read-only API key in UptimeRobot and paste it into Bulk Import. You see your monitors in a list and choose which to bring. Keyword rules are not copied, so you set those again. The key goes from your browser to UptimeRobot, and we never store it.',
    href: '/switch/uptimerobot',
    link: 'Steps, and what stays behind',
  },
  {
    title: 'From a CSV file',
    text: 'Choose your file in the CSV Upload tab. Only the address is required. There is a template with the right columns to download.',
    href: 'https://docs.exit1.dev/monitoring/bulk-operations#csv-import',
    link: 'CSV columns',
  },
  {
    title: 'From a pasted list, later',
    text: 'For ping, ports and WebSockets too. One address per line. Add a comma and a name if you like. A preview shows what will be made before you import.',
    href: 'https://docs.exit1.dev/monitoring/bulk-operations#paste-a-list',
    link: 'How to write the list',
  },
];

const inlineLink =
  'text-foreground underline decoration-dotted underline-offset-4 hover:text-primary transition-colors';

export default function SwitchPage() {
  const signupHref = (medium: string) => buildSignupUrl({ campaign: CAMPAIGN, medium });

  return (
    <PageShell>
      <PageContainer className="text-pretty">
        <PageHero size="lg">
          <p className="mb-4 text-sm font-semibold uppercase tracking-wider text-foreground/50">
            We move you
          </p>
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold mb-6 leading-tight tracking-tight">
            Send me your sites.
            <br />
            I set them up.
          </h1>
          <p className="text-xl sm:text-2xl text-foreground/70 leading-relaxed max-w-2xl">
            Switching to exit1.dev should not cost you an afternoon. Mail me your list, or tell me
            which tool you leave, and I add your sites to your account. It costs nothing, on any
            plan, also Free.
          </p>
          <p className="mt-6 text-base sm:text-lg text-foreground/60 leading-relaxed max-w-2xl">
            I&apos;m Morten. I make exit1.dev, and I read these mails myself.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-4">
            <Button
              asChild
              size="lg"
              className="rounded-full border border-transparent px-8 has-[>svg]:px-8 py-6 text-lg font-semibold bg-primary-fill text-primary-foreground hover:bg-primary-fill/90 cursor-pointer"
            >
              <SwitchMailLink medium="switch_hero" campaign={CAMPAIGN}>
                <Mail className="mr-2 w-5 h-5" />
                Mail me your list
              </SwitchMailLink>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="rounded-full px-8 has-[>svg]:px-8 py-6 text-lg font-semibold border-foreground/20 hover:bg-foreground/5 cursor-pointer"
            >
              <a href={signupHref('switch_hero')}>
                Create a free account
                <ArrowRight className="ml-2 w-5 h-5" />
              </a>
            </Button>
          </div>
          <p className="mt-6 text-base text-foreground/60 leading-relaxed max-w-2xl">
            Want it done now? Create the account and paste your whole list while you sign up. Coming
            from UptimeRobot? See{' '}
            <Link href="/switch/uptimerobot" className={inlineLink}>
              the steps and what stays behind
            </Link>
            .
          </p>
        </PageHero>

        <PageSection className="py-12 sm:py-16">
          <SectionContent size="lg">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold mb-6">What to send</h2>
                <ul className="space-y-3 text-foreground/75 leading-relaxed">
                  {whatToSend.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-success mt-0.5 flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-6 rounded-2xl border border-warning/30 bg-warning/[0.06] p-5 flex items-start gap-4">
                  <ShieldAlert className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
                  <p className="text-sm sm:text-base text-foreground/80 leading-relaxed">
                    <strong className="text-foreground">Never mail passwords or API keys.</strong> I
                    don&apos;t need them, and I will not ask for them. Does a site need a login or a
                    secret address? Leave that out, and add it in the app yourself.
                  </p>
                </div>
              </div>
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold mb-6">The mail</h2>
                <p className="text-foreground/75 leading-relaxed mb-4">
                  The button opens this in your mail app. You can also copy it and send it to{' '}
                  <SwitchMailLink medium="switch_template" campaign={CAMPAIGN} className={inlineLink}>
                    {SWITCH_EMAIL}
                  </SwitchMailLink>
                  .
                </p>
                <pre className="select-all whitespace-pre-wrap rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-5 font-mono text-sm text-foreground/75 leading-relaxed">
                  {switchMailTemplate() + 'https://example.com, My site'}
                </pre>
              </div>
            </div>
          </SectionContent>
        </PageSection>

        <PageSection className="py-12 sm:py-16">
          <SectionContent size="lg">
            <h2 className="text-2xl sm:text-3xl font-bold mb-6">What happens then</h2>
            <ol className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {whatHappens.map((step, i) => (
                <li
                  key={step.title}
                  className="rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-6"
                >
                  <h3 className="text-lg font-semibold mb-2">
                    <span className="text-foreground/40 mr-2">{i + 1}.</span>
                    {step.title}
                  </h3>
                  <p className="text-foreground/70 leading-relaxed">{step.text}</p>
                </li>
              ))}
            </ol>
            <p className="mt-6 text-foreground/70 leading-relaxed max-w-3xl">
              Free holds 50 monitors, Indie 100, Nano 250 and Pro 1,000. Every new account starts with
              7 days of Nano, no card needed, and then goes to Free. Monitors above the limit are
              paused then, never deleted.{' '}
              <Link href="/pricing" className={inlineLink}>
                See the plans
              </Link>
              .
            </p>
          </SectionContent>
        </PageSection>

        <PageSection className="py-12 sm:py-16">
          <SectionContent size="lg">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-6 sm:p-7">
                <h2 className="text-xl font-semibold mb-4">What comes along</h2>
                <ul className="space-y-3 text-foreground/70">
                  {comesAlong.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-success mt-0.5 flex-shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-6 sm:p-7">
                <h2 className="text-xl font-semibold mb-4">What cannot come along</h2>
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
              Do you watch cron jobs? I can make the checks, but each one gets a new address. You put
              that in your script yourself.
            </p>
          </SectionContent>
        </PageSection>

        <PageSection className="py-12 sm:py-16">
          <SectionContent size="lg">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3">Rather do it yourself?</h2>
            <p className="text-foreground/70 leading-relaxed mb-6 max-w-3xl">
              Paste your sites while you sign up. Or open Checks, then Bulk Import, any time later. It
              is on every plan, and you can add up to 500 checks a day.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {doItYourself.map((route) => (
                <div
                  key={route.title}
                  className="flex flex-col rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-6"
                >
                  <h3 className="text-lg font-semibold mb-2">{route.title}</h3>
                  <p className="text-foreground/70 leading-relaxed mb-4">{route.text}</p>
                  <a
                    href={route.href}
                    {...(route.href.startsWith('https://docs.') && { target: '_blank', rel: 'noopener noreferrer' })}
                    className={`mt-auto self-start text-sm ${inlineLink}`}
                  >
                    {route.link}
                  </a>
                </div>
              ))}
            </div>
            <Button
              asChild
              size="lg"
              className="mt-8 rounded-full border border-transparent px-8 has-[>svg]:px-8 py-6 text-lg font-semibold bg-primary-fill text-primary-foreground hover:bg-primary-fill/90 cursor-pointer"
            >
              <a href={signupHref('switch_diy')}>
                Create a free account
                <ArrowRight className="ml-2 w-5 h-5" />
              </a>
            </Button>
          </SectionContent>
        </PageSection>

        <PageSection className="py-12 sm:py-16">
          <SectionContent size="lg">
            <h2 className="text-2xl sm:text-3xl font-bold mb-3">Which tool do you leave?</h2>
            <p className="text-foreground/70 leading-relaxed mb-6 max-w-3xl">
              Each page puts exit1.dev next to that tool, and says where the other one is better.
            </p>
            <div className="flex flex-wrap gap-2.5">
              {competitors.map((c) => (
                <Link
                  key={c.slug}
                  href={`/compare/${c.slug}`}
                  className="rounded-full border border-foreground/15 bg-foreground/[0.03] px-4 py-1.5 text-sm text-foreground/75 hover:bg-foreground/[0.06] hover:text-foreground transition-colors cursor-pointer interactive"
                >
                  {c.name}
                </Link>
              ))}
            </div>
          </SectionContent>
        </PageSection>
      </PageContainer>
    </PageShell>
  );
}
