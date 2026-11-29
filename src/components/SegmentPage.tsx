import React from "react";
import Link from "next/link";
import { ArrowRight, Check, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { FeatureGridItem } from "@/components/FeatureGridItem";
import { InsetCard } from "@/components/InsetCard";
import { PageHero } from "@/components/PageHero";
import { PageContainer, PageSection, PageShell, SectionContent } from "@/components/PageLayout";
import { RelatedFeatures, type RelatedFeature } from "@/components/RelatedFeatures";
import StructuredData from "@/components/StructuredData";
import { buildBillingUrl, buildSignupUrl, type PaidPlanKey } from "@/lib/cta";

// Shared template for the audience pages (/agencies, /saas, /msp). Each page
// speaks to one customer segment: the problem they have, how exit1 handles it,
// the plan that fits, and the docs to read next. Plan numbers on these pages
// must match PricingCards.tsx and TIER_LIMITS in the app's functions/src/config.ts.

export interface SegmentPoint {
  title: string;
  description: string;
  icon?: React.ReactNode;
}

export interface SegmentDocLink {
  title: string;
  description: string;
  href: string;
}

export interface SegmentPlan {
  key: PaidPlanKey;
  name: string;
  price: string;
  summary: string;
  highlights: string[];
  note?: string;
}

export interface SegmentFaq {
  question: string;
  answer: string;
}

interface SegmentPageProps {
  /** Route slug, used for the canonical URL and UTM campaign names. */
  slug: string;
  eyebrow: string;
  title: string;
  description: string;
  ctaText: string;
  problemTitle: string;
  problemIntro: string;
  problems: SegmentPoint[];
  solutionTitle: string;
  solutionIntro: string;
  solutions: SegmentPoint[];
  /** Optional section between the solution grid and the plan, for a segment-specific detail. */
  extra?: React.ReactNode;
  plan: SegmentPlan;
  docs: SegmentDocLink[];
  faq: SegmentFaq[];
  relatedFeatures: RelatedFeature[];
}

export function SegmentPage({
  slug,
  eyebrow,
  title,
  description,
  ctaText,
  problemTitle,
  problemIntro,
  problems,
  solutionTitle,
  solutionIntro,
  solutions,
  extra,
  plan,
  docs,
  faq,
  relatedFeatures,
}: SegmentPageProps) {
  const campaign = `segment_${slug.replace(/[^a-z0-9]+/g, "_")}`;
  const heroCtaHref = buildSignupUrl({ campaign, medium: "segment_hero" });
  const planCtaHref = buildBillingUrl({ plan: plan.key, medium: "segment_plan", campaign });
  const freeCtaHref = buildSignupUrl({ campaign, medium: "segment_plan" });

  return (
    <>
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

      <PageShell>
        <main>
          <PageContainer>
            <PageHero id="overview" className="scroll-mt-20" contentClassName="text-center">
              <p className="text-sm text-foreground/50 uppercase tracking-wide font-medium mb-4">
                {eyebrow}
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6 tracking-tight">
                {title}
              </h1>
              <p className="text-lg sm:text-xl text-foreground/70 mb-10 max-w-3xl mx-auto leading-relaxed">
                {description}
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button
                  asChild
                  size="lg"
                  className="rounded-full px-8 py-6 text-lg font-semibold bg-primary-fill text-primary-foreground hover:bg-primary-fill/90 cursor-pointer"
                >
                  <a href={heroCtaHref}>
                    {ctaText}
                    <ArrowRight className="ml-2 w-5 h-5" />
                  </a>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="rounded-full px-8 py-6 text-lg font-semibold border-foreground/20 hover:bg-foreground/5 cursor-pointer"
                >
                  <a href="#plan">
                    {plan.name} is {plan.price}
                  </a>
                </Button>
              </div>
              <p className="mt-6 text-sm text-foreground/60">
                7-day free trial on paid plans · Or start free with 50 monitors, no card
              </p>
            </PageHero>

            <PageSection id="problem" className="py-16 scroll-mt-20">
              <SectionContent size="xl">
                <div className="text-center mb-12 sm:mb-16 px-4">
                  <h2 className="text-3xl sm:text-4xl font-bold mb-4 tracking-tight">{problemTitle}</h2>
                  <p className="text-lg text-foreground/70 max-w-2xl mx-auto">{problemIntro}</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3">
                  {problems.map((point) => (
                    <InsetCard key={point.title} className="h-full p-8 sm:p-10">
                      <h3 className="text-xl font-semibold mb-3">{point.title}</h3>
                      <p className="text-foreground/60 leading-relaxed">{point.description}</p>
                    </InsetCard>
                  ))}
                </div>
              </SectionContent>
            </PageSection>

            <PageSection id="how-it-works" className="!px-0 py-16 scroll-mt-20">
              <SectionContent size="xl">
                <div className="text-center mb-12 sm:mb-16 px-4">
                  <h2 className="text-3xl sm:text-4xl font-bold mb-4 tracking-tight">{solutionTitle}</h2>
                  <p className="text-lg text-foreground/70 max-w-2xl mx-auto">{solutionIntro}</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                  {solutions.map((point) => (
                    <FeatureGridItem
                      key={point.title}
                      title={point.title}
                      description={point.description}
                      icon={point.icon}
                    />
                  ))}
                </div>
              </SectionContent>
            </PageSection>

            {extra}

            <PageSection id="plan" className="py-16 scroll-mt-20">
              <SectionContent size="md">
                <div className="text-center mb-12">
                  <h2 className="text-3xl sm:text-4xl font-bold mb-4 tracking-tight">The plan that fits</h2>
                  <p className="text-lg text-foreground/70 max-w-2xl mx-auto">{plan.summary}</p>
                </div>
                <div className="rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-6 sm:p-10">
                  <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 mb-8">
                    <h3 className="text-2xl font-semibold">{plan.name}</h3>
                    <p className="text-3xl font-bold tracking-tight">{plan.price}</p>
                  </div>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 mb-8">
                    {plan.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-3">
                        <Check className="w-5 h-5 text-success flex-shrink-0 mt-0.5" />
                        <span className="text-foreground/80">{item}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-sm text-foreground/60 mb-6">
                    Every paid plan starts with a{" "}
                    <span className="font-semibold text-foreground/80">7-day free trial</span>. Cancel before
                    it ends and you are not charged.
                    {plan.note ? ` ${plan.note}` : ""}
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <Button
                      asChild
                      className="rounded-full px-6 py-2 font-semibold bg-primary-fill text-primary-foreground hover:bg-primary-fill/90"
                    >
                      <a href={planCtaHref}>Start the {plan.name} trial</a>
                    </Button>
                    <Button
                      asChild
                      variant="outline"
                      className="rounded-full px-6 py-2 font-semibold border-foreground/20 hover:bg-foreground/5"
                    >
                      <a href={freeCtaHref}>Start free instead</a>
                    </Button>
                    <Button
                      asChild
                      variant="ghost"
                      className="rounded-full px-6 py-2 font-semibold hover:bg-foreground/5"
                    >
                      <Link href="/pricing">Compare all plans</Link>
                    </Button>
                  </div>
                </div>
              </SectionContent>
            </PageSection>

            <PageSection id="docs" className="py-16 scroll-mt-20">
              <SectionContent size="lg">
                <div className="text-center mb-12">
                  <h2 className="text-3xl sm:text-4xl font-bold mb-4 tracking-tight">Read the docs</h2>
                  <p className="text-lg text-foreground/70 max-w-2xl mx-auto">
                    How each part works, in detail, before you commit.
                  </p>
                </div>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {docs.map((doc) => (
                    <li key={doc.href}>
                      <a
                        href={doc.href}
                        className="group flex h-full items-start justify-between gap-4 rounded-2xl border border-foreground/10 bg-foreground/[0.03] p-6 hover:bg-foreground/[0.06] transition-colors"
                      >
                        <span>
                          <span className="block text-lg font-semibold mb-1">{doc.title}</span>
                          <span className="block text-foreground/60 leading-relaxed">{doc.description}</span>
                        </span>
                        <ExternalLink className="w-4 h-4 mt-1.5 flex-shrink-0 text-foreground/40 group-hover:text-foreground/70" />
                      </a>
                    </li>
                  ))}
                </ul>
              </SectionContent>
            </PageSection>

            <PageSection id="faq" className="py-16 scroll-mt-20">
              <SectionContent size="md">
                <div className="text-center mb-12 sm:mb-16">
                  <h2 className="text-3xl sm:text-4xl font-bold mb-4 tracking-tight">Questions</h2>
                </div>
                <InsetCard>
                  <Accordion type="single" collapsible className="w-full">
                    {faq.map((item, index) => (
                      <AccordionItem key={item.question} value={`item-${index}`}>
                        <AccordionTrigger className="px-6 text-left">{item.question}</AccordionTrigger>
                        <AccordionContent className="px-6 text-foreground/60">{item.answer}</AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </InsetCard>
              </SectionContent>
            </PageSection>

            <RelatedFeatures features={relatedFeatures} />
          </PageContainer>
        </main>
      </PageShell>
    </>
  );
}
