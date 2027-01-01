import Link from 'next/link';
import { ArrowLeft, ArrowRight, Check, Minus, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHero } from '@/components/PageHero';
import { MoveOffer } from '@/components/MoveOffer';
import { PageContainer, PageSection, PageShell, SectionContent } from '@/components/PageLayout';
import { Metadata } from 'next';
import { competitors } from '@/content/competitors';

export const metadata: Metadata = {
  // `absolute`: the brand is already in the title, so the template would repeat it.
  title: { absolute: 'Uptime Monitor Alternatives Compared | exit1.dev' },
  description:
    'exit1.dev next to UptimeRobot, Better Stack, Pingdom, StatusCake and 12 more, plus Hyperping vs UptimeRobot. Free against free, paid against paid.',
  alternates: { canonical: 'https://exit1.dev/compare' },
  openGraph: {
    title: 'Uptime Monitor Alternatives Compared | exit1.dev',
    description:
      'exit1.dev next to UptimeRobot, Better Stack, Hyperping, Pingdom and more, free plan against free plan and paid against paid.',
    url: 'https://exit1.dev/compare',
  },
};

type Cell = string | boolean;
type Row = { feature: string; values: Cell[] };

type Column = {
  key: string;
  product: string;
  plan: string;
  price: string;
  highlight?: 'exit1' | 'hero';
  note?: string;
};

const freeColumns: Column[] = [
  { key: 'exit1', product: 'exit1.dev', plan: 'Free', price: '$0', highlight: 'exit1' },
  { key: 'ur', product: 'UptimeRobot', plan: 'Free', price: '$0' },
  { key: 'bs', product: 'Better Stack', plan: 'Free', price: '$0' },
  { key: 'hp', product: 'Hyperping', plan: 'Free', price: '$0' },
];

const freeRows: Row[] = [
  { feature: 'Monitors', values: ['50', '50', '10', '20'] },
  { feature: 'Check interval', values: ['5 min', '5 min', '3 min', '5 min'] },
  { feature: 'HTTP / TCP / UDP / ICMP / WebSocket', values: [true, 'HTTP, port, ping', 'See their site', 'HTTP, port, ping'] },
  { feature: 'Public status page', values: ['1', '1', '1', '1'] },
  { feature: 'Slack / Discord / Teams', values: ['One of them', 'Discord only', 'Slack only', 'All three'] },
  { feature: 'MCP server', values: [true, true, 'Yes, plans not stated', 'Paid plans only'] },
];

const paidColumns: Column[] = [
  {
    key: 'exit1',
    product: 'exit1.dev',
    plan: 'Pro',
    price: '$24/mo',
    note: '$20/mo annual',
    highlight: 'hero',
  },
  { key: 'ur', product: 'UptimeRobot', plan: 'Team', price: '€41/mo', note: '€35 annual' },
  { key: 'bs', product: 'Better Stack', plan: 'Responder', price: '$34/mo', note: '$29 annual' },
  { key: 'hp', product: 'Hyperping', plan: 'Essentials', price: '$29/mo', note: '$24 annual' },
];

const paidRows: Row[] = [
  { feature: 'Monitors included', values: ['1,000', '100', '10 (add-ons extra)', '50'] },
  { feature: 'Minimum check interval', values: ['15 sec', '30 sec', '30 sec', '30 sec'] },
  { feature: 'SMS alerts', values: ['50 / month', '30 SMS or voice credits', 'Unlimited', '20 credits'] },
  { feature: 'Phone call alerts', values: [false, 'From the same credits', 'Unlimited', true] },
  { feature: 'MCP server', values: [true, true, true, true] },
  { feature: 'Status pages', values: ['50', '100', '1, then $15/mo each', '1'] },
];

const duelColumns: Column[] = [
  { key: 'hp', product: 'Hyperping', plan: 'Free', price: 'then from $29/mo' },
  { key: 'ur', product: 'UptimeRobot', plan: 'Free', price: 'then from $13/mo' },
  { key: 'exit1', product: 'exit1.dev', plan: 'Free', price: 'then from $4/mo', highlight: 'exit1' },
];

const duelRows: Row[] = [
  { feature: 'Free monitors', values: ['20', '50', '50'] },
  { feature: 'Free check interval', values: ['5 min', '5 min', '5 min'] },
  { feature: 'SSL monitoring on Free', values: [true, false, true] },
  { feature: 'Slack and Teams on Free', values: [true, false, 'One of them'] },
  { feature: 'API on Free', values: [false, true, true] },
  { feature: 'Paid plan with 50 monitors', values: ['$29/mo', '$28/mo', '$4/mo, with 100'] },
  { feature: 'Check interval on that plan', values: ['30 sec', '1 min', '1 min'] },
  { feature: 'Phone call alerts', values: ['From $29/mo', 'With credits, 10 or 20 on Solo', false] },
];

const duelPicks = [
  {
    name: 'Hyperping',
    slug: 'hyperping',
    text: 'Pick it for a small team that needs phone calls and on-call. Essentials has both, plus browser checks and 30-second checks. Its free plan fits up to 20 sites.',
  },
  {
    name: 'UptimeRobot',
    slug: 'uptimerobot',
    text: 'Pick it for more free monitors, an app for iOS and Android, and an API on the free plan. You pay for SSL checks, Slack and Teams.',
  },
];

function CellValue({ value }: { value: Cell }) {
  if (value === true) {
    return <Check className="w-4 h-4 text-success mx-auto" />;
  }
  if (value === false) {
    return <Minus className="w-4 h-4 text-foreground/25 mx-auto" />;
  }
  return <span className="text-sm text-foreground/85">{value}</span>;
}

function ColumnHeader({ column }: { column: Column }) {
  const isHero = column.highlight === 'hero';
  const isExit1 = column.highlight === 'exit1';
  const highlightClass = isHero
    ? 'text-warning'
    : isExit1
      ? 'text-foreground'
      : 'text-foreground/70';
  return (
    <div className="flex flex-col items-center gap-0.5">
      <span className={`text-xs uppercase tracking-wider ${column.highlight ? 'text-foreground/60' : 'text-foreground/40'}`}>
        {column.product}
      </span>
      <span className={`text-sm font-semibold ${highlightClass}`}>{column.plan}</span>
      <span className="text-xs text-foreground/50 font-normal">{column.price}</span>
      {column.note && <span className="text-[10px] text-foreground/40">{column.note}</span>}
    </div>
  );
}

function ComparisonTable({
  columns,
  rows,
}: {
  columns: Column[];
  rows: Row[];
}) {
  const heroIdx = columns.findIndex((c) => c.highlight === 'hero');
  return (
    <>
      {/* Desktop table */}
      <div className="hidden md:block overflow-x-auto rounded-2xl border border-foreground/10 bg-foreground/[0.02]">
        <table className="w-full">
          <thead>
            <tr className="border-b border-foreground/10">
              <th className="text-left py-5 px-5 font-semibold text-foreground/80 text-sm w-[32%]">
                Feature
              </th>
              {columns.map((col, idx) => (
                <th
                  key={col.key}
                  className={`py-5 px-4 text-center ${
                    idx === heroIdx ? 'bg-warning/[0.06]' : ''
                  }`}
                >
                  <ColumnHeader column={col} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rIdx) => (
              <tr
                key={row.feature}
                className={rIdx === rows.length - 1 ? '' : 'border-b border-foreground/5'}
              >
                <td className="py-3.5 px-5 text-sm text-foreground/75">{row.feature}</td>
                {row.values.map((value, cIdx) => (
                  <td
                    key={cIdx}
                    className={`py-3.5 px-4 text-center ${
                      cIdx === heroIdx ? 'bg-warning/[0.06]' : ''
                    }`}
                  >
                    <CellValue value={value} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile: per-column cards, each listing all features */}
      <div className="md:hidden space-y-4">
        {columns.map((col) => {
          const isHero = col.highlight === 'hero';
          return (
            <div
              key={col.key}
              className={`rounded-xl border ${
                isHero ? 'border-warning/40 bg-warning/[0.04]' : 'border-foreground/10 bg-foreground/[0.03]'
              } overflow-hidden`}
            >
              <div className="px-4 py-3 border-b border-foreground/10 flex items-baseline justify-between gap-3">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-foreground/50">
                    {col.product}
                  </div>
                  <div
                    className={`text-base font-semibold ${
                      isHero ? 'text-warning' : 'text-foreground'
                    }`}
                  >
                    {col.plan}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm text-foreground/80">{col.price}</div>
                  {col.note && <div className="text-[10px] text-foreground/40">{col.note}</div>}
                </div>
              </div>
              <dl className="divide-y divide-foreground/5">
                {rows.map((row) => {
                  const idx = columns.indexOf(col);
                  return (
                    <div
                      key={row.feature}
                      className="flex items-center justify-between px-4 py-2.5 gap-4"
                    >
                      <dt className="text-xs text-foreground/60 flex-1">{row.feature}</dt>
                      <dd className="text-right">
                        <CellValue value={row.values[idx]} />
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>
          );
        })}
      </div>
    </>
  );
}

export default function ComparePage() {
  return (
    <PageShell>
      <PageContainer>
        <PageHero size="lg">
          <div className="mb-6 sm:mb-8">
            <Link
              href="/pricing"
              className="inline-flex items-center text-foreground/70 hover:text-foreground transition-colors duration-200 mb-4 sm:mb-6 text-sm sm:text-base cursor-pointer interactive"
            >
              <ArrowLeft className="mr-2 w-3 h-3 sm:w-4 sm:h-4" />
              Back to Pricing
            </Link>
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold mb-6 leading-tight tracking-tight">
            Compare uptime monitors
          </h1>

          <p className="text-xl sm:text-2xl text-foreground/70 leading-relaxed max-w-2xl">
            Looking for an alternative to the monitor you use now? Free plans next to free plans,
            similarly priced paid plans next to each other, so you can tell who wins.
          </p>
        </PageHero>

        {/* Free tier comparison */}
        <PageSection className="pt-8 pb-12">
          <SectionContent size="lg">
            <div className="mb-6 flex items-baseline justify-between flex-wrap gap-3">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold">Free tier</h2>
                <p className="text-foreground/60 text-sm mt-1">
                  What you get without paying a cent.
                </p>
              </div>
              <p className="text-xs text-foreground/40">
                Pingdom has no free plan, only a free trial.
              </p>
            </div>

            <ComparisonTable columns={freeColumns} rows={freeRows} />

            <p className="mt-4 text-xs text-foreground/40">
              UptimeRobot matches the 50-monitor count, but its free plan has no SSL expiry
              tracking, and keyword matching in place of real response validation. UptimeRobot was
              checked on 2026-12-23, Better Stack and Hyperping on 2026-12-29, each on its own site.
            </p>
          </SectionContent>
        </PageSection>

        {/* Paid tier comparison: the upsell */}
        <PageSection className="pt-12 pb-12">
          <SectionContent size="lg">
            <div className="mb-6">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-warning/30 bg-warning/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-warning mb-3">
                <Sparkles className="w-3 h-3" />
                Best value
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold">Similarly priced paid plans</h2>
              <p className="text-foreground/60 text-sm mt-1">
                The tier where most teams land. exit1.dev Pro next to a similarly priced plan
                from each competitor. Each price is in the currency that vendor lists.
              </p>
            </div>

            <ComparisonTable columns={paidColumns} rows={paidRows} />

            <div className="mt-6 rounded-xl border border-foreground/10 bg-foreground/[0.03] p-5 text-sm text-foreground/70">
              <strong className="text-foreground">A fair comparison note:</strong> Better Stack&apos;s
              responder license includes just 10 monitors at its base price. Each extra 50 adds
              $21 to $25 a month. UptimeRobot Team includes 30 SMS and voice credits, once, and its
              prices are the euro amounts its pricing page shows to EU visitors. Hyperping Essentials
              includes 20 SMS, phone call alerts and an on-call schedule. exit1.dev has no calls and
              no on-call. exit1.dev Pro bundles 50 SMS and 1,000 monitors at $24/mo. All four have
              an MCP server. UptimeRobot&apos;s is on every plan, Free included. Better Stack does not
              say which plans include its own.
            </div>
          </SectionContent>
        </PageSection>

        {/* Two rivals against each other: people search for this pair */}
        <PageSection className="pt-8 pb-12">
          <SectionContent size="lg">
            <div className="mb-6">
              <h2 id="hyperping-vs-uptimerobot" className="text-2xl sm:text-3xl font-bold">
                Hyperping vs UptimeRobot
              </h2>
              <p className="text-foreground/60 text-sm mt-1">
                UptimeRobot has the larger free plan. Hyperping gives more on its first paid plan
                with 50 monitors, for about the same price.
              </p>
            </div>

            <ComparisonTable columns={duelColumns} rows={duelRows} />

            <p className="mt-4 text-xs text-foreground/40">
              US prices on monthly billing. UptimeRobot&apos;s are from 7 December 2026, and its $13
              plan has 10 monitors. Hyperping was checked on 2026-12-29.
            </p>

            <div className="mt-6 space-y-3 text-sm sm:text-base text-foreground/70 leading-relaxed">
              {duelPicks.map((pick) => (
                <p key={pick.slug}>
                  <Link
                    href={`/compare/${pick.slug}`}
                    className="font-semibold text-primary hover:underline interactive cursor-pointer"
                  >
                    {pick.name}
                  </Link>
                  . {pick.text}
                </p>
              ))}
              <p>
                <strong className="text-foreground">exit1.dev</strong>. This is us. We fit if you want
                50 free monitors with SSL checks, or 100 checked every minute for $4 a month. We have no
                phone calls, no on-call and no mobile app, so pick one of the other two for those.
              </p>
            </div>
          </SectionContent>
        </PageSection>

        {/* Scaling beyond */}
        <PageSection className="pt-8 pb-12">
          <SectionContent size="lg">
            <div className="rounded-2xl border border-success/30 bg-success/[0.04] p-6 sm:p-8">
              <div className="flex items-start gap-4 flex-col sm:flex-row">
                <div className="flex-1">
                  <h3 className="text-xl font-bold mb-2">Running 500+ monitors?</h3>
                  <p className="text-foreground/70 text-sm">
                    exit1.dev Pro is $24/month (or $20 billed annually) for 1,000 monitors,
                    15-second checks, and 3-year retention, and it starts with a 7-day
                    free trial. For comparison: Hyperping Business is $299/month ($249 billed annually)
                    for 1,000 monitors, and UptimeRobot Scale is €179/month for 500.
                  </p>
                </div>
                <Button
                  asChild
                  variant="outline"
                  className="rounded-full border-success/40 text-success hover:bg-success/10 hover:text-success"
                >
                  <Link href="/pricing">
                    See all plans
                    <ArrowRight className="ml-2 w-4 h-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </SectionContent>
        </PageSection>

        {/* We move you */}
        <PageSection className="pt-8 pb-12">
          <SectionContent size="lg">
            <MoveOffer medium="compare" campaign="compare_index" />
          </SectionContent>
        </PageSection>

        {/* One focused "<competitor> alternative" page per competitor */}
        <PageSection className="pt-8 pb-12">
          <SectionContent size="lg">
            <div className="mb-6">
              <h2 className="text-2xl sm:text-3xl font-bold">Alternatives, one by one</h2>
              <p className="text-foreground/60 text-sm mt-1">
                Each page puts exit1.dev next to a single competitor, free plan and paid plan,
                and says where the competitor is the better pick.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {competitors.map((c) => (
                <Link
                  key={c.slug}
                  href={`/compare/${c.slug}`}
                  className="group rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-5 hover:bg-foreground/[0.06] hover:border-foreground/20 transition-colors cursor-pointer interactive"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-lg font-semibold">
                      {c.name} <span className="text-foreground/40">alternative</span>
                    </h3>
                    <ArrowRight className="w-4 h-4 text-foreground/40 group-hover:translate-x-0.5 transition-transform flex-shrink-0" />
                  </div>
                  <p className="text-sm text-foreground/60 mt-2 leading-relaxed">{c.heroSubtitle}</p>
                </Link>
              ))}
            </div>
          </SectionContent>
        </PageSection>

        {/* Bottom line */}
        <PageSection className="pt-4 pb-20">
          <SectionContent size="lg">
            <div className="rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-6 sm:p-8">
              <h2 className="text-xl sm:text-2xl font-semibold mb-5">The bottom line</h2>
              <ul className="space-y-3.5 text-foreground/70 text-sm sm:text-base">
                <li className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-success mt-0.5 flex-shrink-0" />
                  <span>
                    <strong className="text-foreground">exit1.dev Free</strong> includes UDP and WebSocket
                    checks on top of HTTP, TCP and ICMP, plus SSL monitoring. UptimeRobot and
                    Hyperping check HTTP, port, ping and keywords for free, and Hyperping also SSL.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-warning mt-0.5 flex-shrink-0" />
                  <span>
                    <strong className="text-foreground">exit1.dev Pro at $24/mo</strong> is the cheapest
                    plan in this comparison that ships with 15-second checks, 1,000 monitors, 50 SMS
                    and an MCP server, all bundled with no add-ons.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-warning mt-0.5 flex-shrink-0" />
                  <span>
                    <strong className="text-foreground">1,000 monitors</strong> on Pro vs. 10 to 100 on the
                    similarly priced tier from competitors.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-warning mt-0.5 flex-shrink-0" />
                  <span>
                    <strong className="text-foreground">MCP on every plan</strong>, Free included. Claude,
                    Cursor or Windsurf can create your checks and alerts, then fire a test alert
                    to prove delivery works. UptimeRobot also has MCP on its free plan.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="w-5 h-5 text-foreground/70 mt-0.5 flex-shrink-0" />
                  <span>
                    <strong className="text-foreground">Where others win:</strong> Better Stack ships
                    unlimited SMS at its paid tier and real on-call scheduling. Hyperping has phone
                    calls, on-call and browser checks. We have none of those.
                  </span>
                </li>
              </ul>
            </div>
          </SectionContent>
        </PageSection>
      </PageContainer>
    </PageShell>
  );
}
