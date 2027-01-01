import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { ArrowLeft, ArrowRight, Check, Minus, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHero } from '@/components/PageHero';
import { MoveOffer } from '@/components/MoveOffer';
import { PageContainer, PageSection, PageShell, SectionContent } from '@/components/PageLayout';
import StructuredData from '@/components/StructuredData';
import { buildBillingUrl, buildSignupUrl } from '@/lib/cta';
import {
  competitors,
  getCompetitor,
  type Cell,
  type CompareTier,
  type Competitor,
  type FactList,
  type OpenAnswer,
  type PriceHistory,
} from '@/content/competitors';

export function generateStaticParams() {
  return competitors.map((c) => ({ competitor: c.slug }));
}

export const dynamicParams = false;

type Props = { params: Promise<{ competitor: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { competitor: slug } = await params;
  const c = getCompetitor(slug);
  if (!c) return {};

  const url = `https://exit1.dev/compare/${c.slug}`;
  return {
    // `absolute`: every competitor seoTitle already ends in "| exit1.dev",
    // so the root layout's "%s | exit1.dev" template would repeat the brand.
    title: { absolute: c.seoTitle },
    description: c.seoDescription,
    keywords: c.keywords,
    alternates: { canonical: url },
    // No `images` here on purpose: ./opengraph-image.tsx generates the card,
    // and listing an image would override it with the square logo.
    openGraph: {
      title: c.seoTitle,
      description: c.seoDescription,
      type: 'website',
      url,
    },
    twitter: {
      card: 'summary_large_image',
      title: c.seoTitle,
      description: c.seoDescription,
    },
  };
}

/** Tools that only watch cron jobs: a move means a new address in every script. */
const CRON_ONLY = new Set(['cronhub', 'healthchecks-io']);

function CellValue({ value }: { value: Cell }) {
  if (value === true) return <Check className="w-4 h-4 text-success mx-auto" />;
  if (value === false) return <Minus className="w-4 h-4 text-foreground/25 mx-auto" />;
  return <span className="text-sm text-foreground/85">{value}</span>;
}

function ComparisonTable({ tier, competitorName }: { tier: CompareTier; competitorName: string }) {
  return (
    <>
      {/* Desktop table */}
      <div className="hidden md:block overflow-x-auto rounded-2xl border border-foreground/10 bg-foreground/[0.02]">
        <table className="w-full">
          <thead>
            <tr className="border-b border-foreground/10">
              <th className="text-left py-5 px-5 font-semibold text-foreground/80 text-sm w-[40%]">
                Feature
              </th>
              <th className="py-5 px-4 text-center bg-success/[0.06]">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-xs uppercase tracking-wider text-foreground/60">exit1.dev</span>
                  <span className="text-sm font-semibold text-foreground">{tier.exit1Plan.replace('exit1.dev ', '')}</span>
                </div>
              </th>
              <th className="py-5 px-4 text-center">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-xs uppercase tracking-wider text-foreground/40">{competitorName}</span>
                  <span className="text-sm font-semibold text-foreground/70">
                    {tier.competitorPlan.replace(`${competitorName} `, '')}
                  </span>
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            {tier.rows.map((row, rIdx) => (
              <tr key={row.feature} className={rIdx === tier.rows.length - 1 ? '' : 'border-b border-foreground/5'}>
                <td className="py-3.5 px-5 text-sm text-foreground/75">{row.feature}</td>
                <td className="py-3.5 px-4 text-center bg-success/[0.06]">
                  <CellValue value={row.exit1} />
                </td>
                <td className="py-3.5 px-4 text-center">
                  <CellValue value={row.competitor} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile: two stacked cards */}
      <div className="md:hidden space-y-4">
        {(
          [
            { label: 'exit1.dev', plan: tier.exit1Plan.replace('exit1.dev ', ''), key: 'exit1' as const, hero: true },
            { label: competitorName, plan: tier.competitorPlan.replace(`${competitorName} `, ''), key: 'competitor' as const, hero: false },
          ]
        ).map((col) => (
          <div
            key={col.key}
            className={`rounded-xl border ${
              col.hero ? 'border-success/40 bg-success/[0.04]' : 'border-foreground/10 bg-foreground/[0.03]'
            } overflow-hidden`}
          >
            <div className="px-4 py-3 border-b border-foreground/10">
              <div className="text-[11px] uppercase tracking-wider text-foreground/50">{col.label}</div>
              <div className={`text-base font-semibold ${col.hero ? 'text-foreground' : 'text-foreground/80'}`}>
                {col.plan}
              </div>
            </div>
            <dl className="divide-y divide-foreground/5">
              {tier.rows.map((row) => (
                <div key={row.feature} className="flex items-center justify-between px-4 py-2.5 gap-4">
                  <dt className="text-xs text-foreground/60 flex-1">{row.feature}</dt>
                  <dd className="text-right">
                    <CellValue value={col.key === 'exit1' ? row.exit1 : row.competitor} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </>
  );
}

/** Where the competitor facts come from, with links when we have them. */
function SourceNote({ competitor, className = '' }: { competitor: Competitor; className?: string }) {
  if (!competitor.pricingNote) return null;
  return (
    <p className={`text-xs text-foreground/40 leading-relaxed ${className}`}>
      {competitor.pricingNote}
      {competitor.sources?.map((source) => (
        <span key={source.href}>
          {' '}
          <a
            href={source.href}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-dotted underline-offset-4 hover:text-foreground"
          >
            {source.label}
          </a>
          .
        </span>
      ))}
    </p>
  );
}

function PriceHistoryTable({ history }: { history: PriceHistory }) {
  return (
    <>
      <div className="mb-6">
        <h2 className="text-2xl sm:text-3xl font-bold">{history.heading}</h2>
        {history.subheading && <p className="text-foreground/60 text-sm mt-1">{history.subheading}</p>}
      </div>
      <div className="rounded-2xl border border-foreground/10 bg-foreground/[0.02]">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-foreground/10 text-foreground/70">
              <th className="text-left font-semibold py-4 px-4 sm:px-5">Plan</th>
              {history.dates.map((date) => (
                <th key={date} className="text-right font-semibold py-4 px-3 sm:px-5">{date}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {history.rows.map((row) => (
              <tr key={row.plan} className="border-b border-foreground/5 last:border-0">
                <td className="py-3.5 px-4 sm:px-5 text-foreground/75">{row.plan}</td>
                <td className="py-3.5 px-3 sm:px-5 text-right text-foreground/70">{row.before}</td>
                <td className="py-3.5 px-3 sm:px-5 text-right font-semibold text-foreground">{row.after}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-sm text-foreground/60 leading-relaxed">{history.note}</p>
    </>
  );
}

function OpenAnswers({ answers }: { answers: OpenAnswer[] }) {
  return (
    <div className="space-y-10">
      {answers.map((item) => (
        <div key={item.question}>
          <h2 className="text-2xl sm:text-3xl font-bold mb-4">{item.question}</h2>
          <div className="space-y-4 text-base sm:text-lg text-foreground/70 leading-relaxed">
            {item.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function FactRows({ list }: { list: FactList }) {
  return (
    <>
      <h2 className="text-2xl sm:text-3xl font-bold">{list.heading}</h2>
      {list.intro && <p className="text-foreground/60 text-sm mt-1">{list.intro}</p>}
      <dl className="mt-6 rounded-2xl border border-foreground/10 bg-foreground/[0.02] divide-y divide-foreground/5">
        {list.rows.map((row) => (
          <div key={row.label} className="px-5 py-4 md:grid md:grid-cols-[minmax(0,2fr)_minmax(0,5fr)] md:gap-6">
            <dt className="text-sm sm:text-base font-semibold text-foreground/90">{row.label}</dt>
            <dd className="mt-1 md:mt-0 text-sm sm:text-base text-foreground/70 leading-relaxed">
              {row.tool && (
                <>
                  {row.slug ? (
                    <Link href={`/compare/${row.slug}`} className="font-semibold text-primary hover:underline interactive cursor-pointer">
                      {row.tool}
                    </Link>
                  ) : (
                    <strong className="text-foreground">{row.tool}</strong>
                  )}
                  {'. '}
                </>
              )}
              {row.text}
            </dd>
          </div>
        ))}
      </dl>
      {list.note && <p className="mt-4 text-sm text-foreground/60 leading-relaxed">{list.note}</p>}
    </>
  );
}

function WinsList({ title, items, tone }: { title: string; items: string[]; tone: 'exit1' | 'competitor' }) {
  const accent = tone === 'exit1' ? 'text-success' : 'text-foreground/60';
  return (
    <div className="rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-6 sm:p-7 h-full">
      <h3 className="text-lg font-semibold mb-4">{title}</h3>
      <ul className="space-y-3 text-sm sm:text-base text-foreground/70">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-3">
            <Check className={`w-5 h-5 mt-0.5 flex-shrink-0 ${accent}`} />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function CompareCompetitorPage({ params }: Props) {
  const { competitor: slug } = await params;
  const c: Competitor | undefined = getCompetitor(slug);
  if (!c) notFound();

  // The open answers are visible on the page too, so they belong in the FAQ markup.
  const questions = [
    ...(c.answers ?? []).map((item) => ({ question: item.question, answer: item.paragraphs.join(' ') })),
    ...c.faq,
  ];

  const ctaHref = (medium: string) => {
    const campaign = `compare_${c.slug}`;
    return c.planCta
      ? buildBillingUrl({ plan: c.planCta.plan, campaign, medium })
      : buildSignupUrl({ campaign, medium });
  };

  return (
    <PageShell>
      <StructuredData
        type="FAQPage"
        data={{
          mainEntity: questions.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: { '@type': 'Answer', text: item.answer },
          })),
        }}
      />
      <StructuredData
        type="BreadcrumbList"
        data={{
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Compare', item: 'https://exit1.dev/compare' },
            {
              '@type': 'ListItem',
              position: 2,
              name: `${c.name} alternative`,
              item: `https://exit1.dev/compare/${c.slug}`,
            },
          ],
        }}
      />

      <PageContainer>
        <PageHero size="lg">
          <div className="mb-6 sm:mb-8">
            <Link
              href="/compare"
              className="inline-flex items-center text-foreground/70 hover:text-foreground transition-colors duration-200 mb-4 sm:mb-6 text-sm sm:text-base cursor-pointer interactive"
            >
              <ArrowLeft className="mr-2 w-3 h-3 sm:w-4 sm:h-4" />
              All comparisons
            </Link>
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold mb-6 leading-tight tracking-tight">
            {c.name} <span className="text-primary">alternative</span>
          </h1>

          <p className="mb-4 text-sm font-semibold uppercase tracking-wider text-foreground/50">
            exit1.dev vs {c.name}, side by side
          </p>

          <p className="text-xl sm:text-2xl text-foreground/70 leading-relaxed max-w-2xl">
            {c.heroSubtitle}
          </p>

          <p className="mt-6 text-base sm:text-lg text-foreground/60 leading-relaxed max-w-2xl">
            {c.intro}
          </p>

          <div className="mt-8 flex flex-col sm:flex-row gap-4">
            <Button
              asChild
              size="lg"
              className="rounded-full px-8 py-6 text-lg font-semibold bg-primary-fill text-primary-foreground hover:bg-primary-fill/90 cursor-pointer"
            >
              <a href={ctaHref('compare_hero')}>
                {c.planCta?.label ?? 'Start monitoring free'}
                <ArrowRight className="ml-2 w-5 h-5" />
              </a>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="rounded-full px-8 py-6 text-lg font-semibold border-foreground/20 hover:bg-foreground/5 cursor-pointer"
            >
              <Link href="/pricing">See all plans</Link>
            </Button>
          </div>
          {c.planCta && (
            <p className="mt-4 text-sm text-foreground/70 max-w-2xl">{c.planCta.note}</p>
          )}
          <p className="mt-4 text-sm text-foreground/50">{c.bestKnownFor}</p>
        </PageHero>

        {/* Shutdown warning (Freshping, Cronhub) */}
        {c.discontinuedNote && (
          <PageSection className="pt-4 pb-8">
            <SectionContent size="lg">
              <div className="rounded-2xl border border-warning/30 bg-warning/[0.06] p-5 sm:p-6 flex items-start gap-4">
                <AlertTriangle className="w-6 h-6 text-warning flex-shrink-0 mt-0.5" />
                <p className="text-sm sm:text-base text-foreground/80">{c.discontinuedNote}</p>
              </div>
            </SectionContent>
          </PageSection>
        )}

        {c.timeline && (
          <PageSection className="pt-2 pb-8">
            <SectionContent size="lg">
              <FactRows list={c.timeline} />
            </SectionContent>
          </PageSection>
        )}

        {c.answers && (
          <PageSection className="pt-2 pb-8">
            <SectionContent size="md">
              <OpenAnswers answers={c.answers} />
            </SectionContent>
          </PageSection>
        )}

        {/* Verdict */}
        <PageSection className="pt-6 pb-10">
          <SectionContent size="md">
            <div className="rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-6 sm:p-8">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-foreground/50 mb-3">
                The short version
              </h2>
              <p className="text-lg sm:text-xl text-foreground/80 leading-relaxed">{c.verdict}</p>
            </div>
          </SectionContent>
        </PageSection>

        {/* No free tier callout (Pingdom) */}
        {!c.free && !c.discontinuedNote && (
          <PageSection className="pt-2 pb-8">
            <SectionContent size="lg">
              <div className="rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-5 sm:p-6 text-sm text-foreground/70">
                <strong className="text-foreground">{c.name} has no free plan.</strong> exit1.dev&apos;s
                free plan covers 50 monitors, HTTP, TCP, UDP, ICMP and WebSocket checks, SSL monitoring and API access, with no credit card.
              </div>
            </SectionContent>
          </PageSection>
        )}

        {/* Free tier table */}
        {c.free && (
          <PageSection className="pt-2 pb-12">
            <SectionContent size="lg">
              <div className="mb-6">
                <h2 className="text-2xl sm:text-3xl font-bold">{c.free.heading}</h2>
                {c.free.subheading && (
                  <p className="text-foreground/60 text-sm mt-1">{c.free.subheading}</p>
                )}
              </div>
              <ComparisonTable tier={c.free} competitorName={c.name} />
            </SectionContent>
          </PageSection>
        )}

        {/* Paid tier table */}
        {c.paid && (
          <PageSection className="pt-4 pb-12">
            <SectionContent size="lg">
              <div className="mb-6">
                <h2 className="text-2xl sm:text-3xl font-bold">{c.paid.heading}</h2>
                {c.paid.subheading && (
                  <p className="text-foreground/60 text-sm mt-1">{c.paid.subheading}</p>
                )}
              </div>
              <ComparisonTable tier={c.paid} competitorName={c.name} />
              <SourceNote competitor={c} className="mt-4" />
            </SectionContent>
          </PageSection>
        )}

        {!c.paid && c.pricingNote && (
          <PageSection className="pt-0 pb-8">
            <SectionContent size="lg">
              <SourceNote competitor={c} />
            </SectionContent>
          </PageSection>
        )}

        {c.priceHistory && (
          <PageSection className="pt-4 pb-12">
            <SectionContent size="lg">
              <PriceHistoryTable history={c.priceHistory} />
            </SectionContent>
          </PageSection>
        )}

        {/* Honest wins/losses */}
        <PageSection className="pt-4 pb-12">
          <SectionContent size="lg">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <WinsList title={`Where exit1.dev wins`} items={c.exit1Wins} tone="exit1" />
              <WinsList title={c.lossesTitle ?? `Where ${c.name} wins`} items={c.competitorWins} tone="competitor" />
            </div>
          </SectionContent>
        </PageSection>

        {c.fits && (
          <PageSection className="pt-4 pb-12">
            <SectionContent size="lg">
              <FactRows list={c.fits} />
            </SectionContent>
          </PageSection>
        )}

        {/* We move you */}
        <PageSection className="pt-4 pb-12">
          <SectionContent size="lg">
            <MoveOffer
              medium="compare"
              campaign={`compare_${c.slug}`}
              tool={c.name}
              cronJobs={CRON_ONLY.has(c.slug)}
            />
          </SectionContent>
        </PageSection>

        {/* How to move */}
        {c.move && (
          <PageSection className="pt-4 pb-12">
            <SectionContent size="md">
              <h2 className="text-2xl sm:text-3xl font-bold mb-6">{c.move.heading}</h2>
              {c.move.intro && (
                <p className="mb-6 text-base sm:text-lg text-foreground/70 leading-relaxed">{c.move.intro}</p>
              )}
              <ol className="list-decimal space-y-3 pl-6 text-sm sm:text-base text-foreground/75 leading-relaxed marker:text-foreground/50">
                {c.move.steps.map((step) => (
                  <li key={step} className="pl-2 break-words">{step}</li>
                ))}
              </ol>
              {c.move.note && (
                <p className="mt-6 text-sm sm:text-base text-foreground/60 leading-relaxed break-words">{c.move.note}</p>
              )}
              {c.move.guide && (
                <p className="mt-4 text-sm sm:text-base">
                  <Link href={c.move.guide.href} className="text-primary hover:underline interactive cursor-pointer">
                    {c.move.guide.label}
                  </Link>
                </p>
              )}
            </SectionContent>
          </PageSection>
        )}

        {/* FAQ */}
        <PageSection className="pt-4 pb-12">
          <SectionContent size="md">
            <h2 className="text-2xl sm:text-3xl font-bold mb-6">
              {c.name} alternative: common questions
            </h2>
            <div className="space-y-3">
              {c.faq.map((item, i) => (
                <details
                  key={i}
                  className="group rounded-xl border border-foreground/10 bg-foreground/[0.03] px-5 py-4"
                >
                  <summary className="cursor-pointer list-none font-semibold text-foreground/90 flex items-center justify-between gap-4 interactive">
                    {item.question}
                    <ArrowRight className="w-4 h-4 text-foreground/40 transition-transform group-open:rotate-90 flex-shrink-0" />
                  </summary>
                  <p className="mt-3 text-sm sm:text-base text-foreground/70 leading-relaxed">
                    {item.answer}
                  </p>
                </details>
              ))}
            </div>
          </SectionContent>
        </PageSection>

        {/* Cross-link + CTA */}
        <PageSection className="pt-4 pb-20">
          <SectionContent size="lg">
            <div className="rounded-2xl border border-success/30 bg-success/[0.04] p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row items-start gap-5">
                <div className="flex-1">
                  <h3 className="text-xl sm:text-2xl font-bold mb-2">
                    {c.planCta?.heading ?? 'Try exit1.dev free, no credit card'}
                  </h3>
                  <p className="text-foreground/70 text-sm sm:text-base">
                    {c.planCta?.note ??
                      "50 monitors, HTTP, TCP, UDP, ICMP and WebSocket checks, SSL monitoring and email alerts on the free plan. Scale to 1,000 monitors and 15-second checks on Pro whenever you're ready."}
                  </p>
                  {c.relatedPost && (
                    <p className="mt-3 text-sm">
                      <Link
                        href={`/blog/${c.relatedPost.slug}`}
                        className="text-primary hover:underline interactive cursor-pointer"
                      >
                        Related guide: {c.relatedPost.title}
                      </Link>
                    </p>
                  )}
                </div>
                <Button
                  asChild
                  size="lg"
                  className="rounded-full px-8 py-6 text-lg font-semibold bg-primary-fill text-primary-foreground hover:bg-primary-fill/90 cursor-pointer"
                >
                  <a href={ctaHref('compare_footer')}>
                    {c.planCta?.label ?? 'Get started free'}
                    <ArrowRight className="ml-2 w-5 h-5" />
                  </a>
                </Button>
              </div>
            </div>

            {/* Other comparisons */}
            <div className="mt-10">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground/50 mb-4">
                More alternatives compared
              </h3>
              <div className="flex flex-wrap gap-2.5">
                {competitors
                  .filter((other) => other.slug !== c.slug)
                  .map((other) => (
                    <Link
                      key={other.slug}
                      href={`/compare/${other.slug}`}
                      className="rounded-full border border-foreground/15 bg-foreground/[0.03] px-4 py-1.5 text-sm text-foreground/75 hover:bg-foreground/[0.06] hover:text-foreground transition-colors cursor-pointer interactive"
                    >
                      {other.name} alternative
                    </Link>
                  ))}
              </div>
            </div>
          </SectionContent>
        </PageSection>
      </PageContainer>
    </PageShell>
  );
}
