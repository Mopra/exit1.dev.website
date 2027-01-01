import { notFound } from "next/navigation";
import Link from "next/link";
import { Metadata } from "next";
import { ArrowRight, ExternalLink } from "lucide-react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import StructuredData from "@/components/StructuredData";
import { InsetCard } from "@/components/InsetCard";
import { PageHero } from "@/components/PageHero";
import { PageContainer, PageSection, PageShell, SectionContent } from "@/components/PageLayout";
import { UptimeHeartbeat } from "@/components/status/UptimeHeartbeat";
import { UptimeStatCards } from "@/components/status/UptimeStatCards";
import { ResponseTimeChart } from "@/components/status/ResponseTimeChart";
import { StatusAnswer } from "@/components/status/StatusAnswer";
import { StatusBadge } from "@/components/status/StatusBadge";
import { IncidentHistory } from "@/components/status/IncidentHistory";
import { StatusFaq } from "@/components/status/StatusFaq";
import { RelatedStatusList } from "@/components/status/RelatedStatusList";
import { BrandLogo } from "@/components/status/BrandLogo";
import { FollowCTA } from "@/components/status/FollowCTA";
import {
  displayName,
  formatResponse,
  HISTORY_DAYS,
  isMonitorPageMature,
  loadPublicMonitors,
  MONITOR_REVALIDATE_SECONDS,
  statusPhrase,
  toStatusSnapshot,
  formatUptime,
} from "@/lib/publicMonitors";
import { lastMeaningfulChange, liveMonitorUrl } from "@/lib/liveStatus";
import { buildFaqs } from "@/lib/statusFaqs";
import { getStatusMonitor } from "@/lib/statusPageData";
import { getStatusBrandNote } from "@/content/statusBrandNotes";

// 6 hours, the same as MONITOR_REVALIDATE_SECONDS (Next needs a literal here).
// A status change does not wait for it: the runners push /api/status-refresh,
// which expires this page at once. So this only bounds how old the uptime
// figures, the charts and the outage history get.
export const revalidate = 21600;
export const dynamicParams = true;

export async function generateStaticParams() {
  const monitors = await loadPublicMonitors();
  return monitors.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const monitor = await getStatusMonitor(slug);

  if (!monitor) {
    return { title: "Status Not Found" };
  }

  const name = displayName(monitor);
  const uptime = formatUptime(monitor.stats.uptime30d);
  // Question-form title matches the dominant search intent ("is X down") and
  // wins CTR; "status & uptime" still captures the informational variants.
  const title = `Is ${name} Down? ${name} Status & Uptime`;
  const description = `Is ${name} down right now? Live status, ${uptime} 30-day uptime, response times and past outages for ${monitor.host}, ${monitor.source === "vendor_status" ? "read from its official status page" : "independently monitored"} by exit1.dev.`;

  // Thin-content guard: pages without enough history are crawlable for users but
  // kept out of the index until they mature (links still followed).
  const mature = isMonitorPageMature(monitor);

  return {
    title,
    description,
    ...(mature ? {} : { robots: { index: false, follow: true } }),
    openGraph: {
      title,
      description,
      type: "website",
      url: `https://exit1.dev/status/${monitor.slug}`,
    },
    // Without an explicit twitter block the page inherits the root layout's
    // default card (generic title + logo). Setting it here makes X/social use
    // the per-monitor copy; title/description/image auto-fill from openGraph,
    // where the dynamic opengraph-image.tsx supplies the image.
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
    alternates: {
      canonical: `https://exit1.dev/status/${monitor.slug}`,
      // The live status as JSON, for tools and agents that want the state now.
      types: { "application/json": liveMonitorUrl(monitor.slug) },
    },
  };
}

export default async function MonitorStatusPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [monitor, allMonitors] = await Promise.all([
    getStatusMonitor(slug),
    loadPublicMonitors(MONITOR_REVALIDATE_SECONDS),
  ]);

  if (!monitor) {
    notFound();
  }

  const name = displayName(monitor);
  const snapshot = toStatusSnapshot(monitor);
  const { isDown } = statusPhrase(monitor.status);
  const brandNote = getStatusBrandNote(monitor.host);
  const faqs = buildFaqs(monitor, brandNote);
  // MonitorPage is a superset of MonitorIndexEntry, so it's a safe fallback.
  const fromVendor = monitor.source === "vendor_status";
  const indexEntry = allMonitors.find((m) => m.slug === monitor.slug) ?? monitor;

  const changedAt = lastMeaningfulChange(snapshot);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: `Is ${name} down? ${name} status & uptime`,
    description: `Live uptime status, response times and outage history for ${monitor.host}.`,
    url: `https://exit1.dev/status/${monitor.slug}`,
    ...(changedAt ? { dateModified: new Date(changedAt).toISOString() } : {}),
    isPartOf: {
      "@type": "WebSite",
      name: "exit1.dev",
      url: "https://exit1.dev",
    },
    about: {
      "@type": "WebSite",
      name,
      url: monitor.url,
    },
  };

  // Dataset schema: the uptime/response-time series is genuinely a dataset, and
  // marking it up makes it eligible for Google Dataset Search. It describes the
  // history only, never the current status. temporalCoverage uses the actual
  // heartbeat window.
  const firstDay = monitor.heartbeat[0]?.day;
  const lastDay = monitor.heartbeat[monitor.heartbeat.length - 1]?.day;
  const datasetStructuredData = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: `${name} uptime & response time history`,
    description: fromVendor
      ? `Uptime percentage for ${monitor.host}, read continuously by exit1.dev from its official status page over a rolling ${HISTORY_DAYS}-day window.`
      : `Independently measured uptime percentage and response time for ${monitor.host}, recorded continuously by exit1.dev over a rolling ${HISTORY_DAYS}-day window.`,
    url: `https://exit1.dev/status/${monitor.slug}`,
    isAccessibleForFree: true,
    // CC BY 4.0: data is free to reuse with attribution to exit1.dev. Required by
    // Google's Dataset guidelines (the "Missing field license" Search Console warning).
    license: {
      "@type": "CreativeWork",
      name: "Creative Commons Attribution 4.0",
      url: "https://creativecommons.org/licenses/by/4.0/",
    },
    creator: { "@type": "Organization", name: "exit1.dev", url: "https://exit1.dev" },
    variableMeasured: fromVendor ? ["Uptime percentage"] : ["Uptime percentage", "Average response time (ms)"],
    measurementTechnique: fromVendor ? "Automated polling of the official status page" : "Automated HTTP uptime monitoring",
    ...(firstDay && lastDay
      ? {
          temporalCoverage: `${new Date(firstDay).toISOString().slice(0, 10)}/${new Date(lastDay).toISOString().slice(0, 10)}`,
        }
      : {}),
  };

  return (
    <>
      <StructuredData type="WebPage" data={structuredData} />
      <StructuredData type="Dataset" data={datasetStructuredData} />
      <PageShell>
        <main>
          <PageContainer>
            {/* Tighter than the default hero so the follow form sits above the fold. */}
            <PageHero
              size="lg"
              contentClassName="pt-6 sm:pt-8 lg:pt-10"
              breadcrumb={
                <Breadcrumbs
                  items={[
                    { name: "Status", href: "/status" },
                    { name, href: `/status/${monitor.slug}` },
                  ]}
                />
              }
            >
              <StatusBadge monitor={snapshot} />

              <div className="mb-6 flex items-center gap-4">
                <BrandLogo host={monitor.host} name={name} size={56} className="rounded-lg" />
                <h1 className="min-w-0 wrap-anywhere text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight tracking-tight">
                  {name} status
                </h1>
              </div>

              {/* The one ask on the page, right under the live status: a developer who
                  depends on this service wants to know when it breaks. */}
              <FollowCTA
                slug={monitor.slug}
                name={name}
                host={monitor.host}
                placement="hero"
                isDown={isDown}
                className="mb-8"
              />

              <StatusAnswer monitor={snapshot} />

              <a
                href={monitor.url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-foreground/70 hover:text-foreground transition-colors interactive"
              >
                {monitor.url}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </PageHero>

            <PageSection className="py-12 sm:py-16">
              <SectionContent size="lg">
                <UptimeStatCards stats={monitor.stats} />
                <p className="mt-3 text-xs text-muted-foreground">
                  Uptime, response times and outage history are updated at least twice a day. The
                  status at the top follows each change within minutes.
                </p>

                <div className="mt-10">
                  <h2 className="mb-1 text-lg font-semibold">{HISTORY_DAYS}-day uptime history</h2>
                  <p className="mb-5 text-sm text-muted-foreground">
                    Each bar is one day. Green = no incidents, red = downtime detected.
                  </p>
                  <InsetCard className="p-5 sm:p-6">
                    <UptimeHeartbeat days={monitor.heartbeat} />
                  </InsetCard>
                </div>

                {!fromVendor && (
                <div className="mt-10">
                  <h2 className="mb-1 text-lg font-semibold">Response time</h2>
                  <p className="mb-5 text-sm text-muted-foreground">
                    {monitor.stats.avgResponseMs != null ? (
                      <>
                        {name} responds in about{" "}
                        <span className="text-foreground">
                          {formatResponse(monitor.stats.avgResponseMs)}
                        </span>{" "}
                        on average. Daily average response time over the monitored window:
                      </>
                    ) : (
                      <>Average daily response time over the monitored window.</>
                    )}
                  </p>
                  <InsetCard className="p-5 sm:p-6 text-foreground">
                    <ResponseTimeChart days={monitor.heartbeat} />
                  </InsetCard>
                </div>
                )}

                <div className="mt-10">
                  <h2 className="mb-1 text-lg font-semibold">Recent outages</h2>
                  <p className="mb-5 text-sm text-muted-foreground">
                    Downtime detected by exit1.dev, with the exact times where we have them.
                  </p>
                  <IncidentHistory monitor={monitor} />
                  <FollowCTA slug={monitor.slug} name={name} host={monitor.host} placement="inline" isDown={isDown} />
                </div>

                {brandNote && (
                  <div className="mt-12">
                    <h2 className="mb-1 text-lg font-semibold">
                      What a {name} outage looks like
                    </h2>
                    <p className="mb-5 text-sm text-muted-foreground">{brandNote.whatItIs}</p>
                    <div className="space-y-4 text-sm leading-relaxed text-foreground/80">
                      <p>{brandNote.downSymptoms}</p>
                      {brandNote.officialStatus ? (
                        <p>
                          {name} also publishes an official status page at{" "}
                          <a
                            href={brandNote.officialStatus.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium underline underline-offset-2 hover:text-foreground transition-colors"
                          >
                            {brandNote.officialStatus.label}
                          </a>
                          .{" "}
                          {fromVendor
                            ? "The status on this page is read from there."
                            : "The figures on this page are exit1.dev's own independent measurements."}
                        </p>
                      ) : brandNote.noOfficialStatusNote ? (
                        <p>{brandNote.noOfficialStatusNote}</p>
                      ) : null}
                    </div>
                  </div>
                )}

                <div className="mt-12">
                  <h2 className="mb-6 text-lg font-semibold">
                    Frequently asked questions about {name}
                  </h2>
                  <StatusFaq faqs={faqs} />
                </div>

                <div className="mt-12">
                  <h2 className="mb-1 text-lg font-semibold">Other monitored services</h2>
                  <p className="mb-5 text-sm text-muted-foreground">
                    Status pages and 30-day uptime for more popular sites and APIs.
                  </p>
                  <RelatedStatusList current={indexEntry} all={allMonitors} />
                </div>

                <div className="mt-12">
                  <Link href="/status" className="group inline-flex items-center gap-1.5 text-sm font-medium text-foreground/70 hover:text-foreground transition-colors interactive">
                    <ArrowRight className="h-4 w-4 rotate-180" />
                    All monitored sites
                  </Link>
                </div>
              </SectionContent>
            </PageSection>
          </PageContainer>
        </main>
      </PageShell>
    </>
  );
}
