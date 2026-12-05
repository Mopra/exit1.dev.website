"use client";

import { useState, useEffect, useCallback, FormEvent } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Mail,
  Loader2,
  Search,
  Copy,
  Check,
  Download,
  ChevronDown,
  Link2,
  CheckCircle,
  XCircle,
  ShieldAlert,
  ShieldCheck,
  Building2,
  MailX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ToolResultCTA } from "@/components/tools/ToolResultCTA";

// Types (mirror /api/mx-lookup)

type ProviderKind = "mailbox" | "gateway" | "forwarding" | "sending";

interface MxEntry {
  priority: number;
  exchange: string;
  ipv4: string[];
  ipv6: string[];
  resolves: boolean;
  isCname: boolean;
  isIpLiteral: boolean;
  provider: string | null;
  providerKind: ProviderKind | null;
}

interface MxLookupResult {
  domain: string;
  responseTimeMs: number;
  mx: MxEntry[];
  nullMx: boolean;
  providers: { name: string; kind: ProviderKind }[];
  hasAddressFallback: boolean;
  spf: {
    found: boolean;
    record?: string;
    all: "fail" | "softfail" | "neutral" | "pass" | null;
    multiple: boolean;
  };
  dmarc: {
    found: boolean;
    record?: string;
    policy: string | null;
    foundAt: string | null;
    inherited: boolean;
  };
  goodPoints: string[];
  issues: string[];
}

// Constants

const EXAMPLE_DOMAINS = ["github.com", "proton.me", "microsoft.com", "wikipedia.org"];

const LOADING_STEPS = [
  "Querying MX records...",
  "Resolving mail server addresses...",
  "Identifying the mail provider...",
  "Reading the SPF record...",
  "Reading the DMARC policy...",
];

const KIND_LABELS: Record<ProviderKind, string> = {
  mailbox: "Mailbox provider",
  gateway: "Email security gateway",
  forwarding: "Email forwarding",
  sending: "Inbound mail processing",
};

// Helpers

function providerSummary(r: MxLookupResult): string {
  if (r.nullMx) return "Accepts no email (null MX)";
  if (r.mx.length === 0) return "No mail servers";
  if (r.providers.length === 0) return "Not recognised, likely self-hosted or a smaller provider";
  return r.providers.map((p) => p.name).join(", ");
}

function spfSummary(spf: MxLookupResult["spf"]): string {
  if (spf.multiple) return "Invalid: more than one SPF record";
  if (!spf.found) return "Not found";
  if (spf.all === "fail") return "Found, hard fail (-all)";
  if (spf.all === "softfail") return "Found, soft fail (~all)";
  if (spf.all === "neutral") return "Found, neutral (?all)";
  if (spf.all === "pass") return "Found, but +all allows every sender";
  return "Found";
}

function dmarcSummary(dmarc: MxLookupResult["dmarc"]): string {
  if (!dmarc.found) return "Not found";
  const policy = dmarc.policy ? `policy ${dmarc.policy}` : "no policy tag";
  return dmarc.inherited ? `Found on parent domain, ${policy}` : `Found, ${policy}`;
}

function spfOk(spf: MxLookupResult["spf"]): boolean {
  return spf.found && !spf.multiple && spf.all !== "pass";
}

// Sub-components

function SectionCard({
  title,
  children,
  actions,
  defaultOpen = true,
  badge,
}: {
  title: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
  defaultOpen?: boolean;
  badge?: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="bg-foreground/[0.02] border border-foreground/10 rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-5 pb-4 cursor-pointer hover:bg-foreground/[0.02] transition-colors"
      >
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide whitespace-nowrap">
            {title}
          </h3>
          {badge}
        </div>
        <div className="flex items-center gap-3">
          {open && actions}
          <ChevronDown
            className={cn(
              "w-4 h-4 text-muted-foreground transition-transform",
              open && "rotate-180"
            )}
          />
        </div>
      </button>
      {open && <div className="px-5 pb-5">{children}</div>}
    </div>
  );
}

function StatusPill({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border",
        ok
          ? "bg-success/10 border-success/20 text-success"
          : "bg-destructive/10 border-destructive/20 text-destructive"
      )}
    >
      {ok ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
      {label}
    </span>
  );
}

function SummaryBadge({ result }: { result: MxLookupResult }) {
  const mxCount = result.mx.length;
  const receives = mxCount > 0 && result.mx.some((m) => m.resolves);
  const tone = result.nullMx
    ? "neutral"
    : !receives
      ? "bad"
      : result.issues.length > 0
        ? "warn"
        : "good";

  const config = {
    good: {
      bg: "bg-success/10 border-success/20",
      iconBg: "bg-success/20 border-success/30",
      textClass: "text-success",
    },
    warn: {
      bg: "bg-warning/10 border-warning/20",
      iconBg: "bg-warning/20 border-warning/30",
      textClass: "text-warning",
    },
    bad: {
      bg: "bg-destructive/10 border-destructive/20",
      iconBg: "bg-destructive/20 border-destructive/30",
      textClass: "text-destructive",
    },
    neutral: {
      bg: "bg-primary/10 border-primary/20",
      iconBg: "bg-primary/20 border-primary/30",
      textClass: "text-primary",
    },
  }[tone];

  const headline = result.nullMx
    ? "This domain accepts no email"
    : !receives
      ? mxCount === 0
        ? "No MX records found"
        : "Mail servers do not resolve"
      : `${mxCount} MX record${mxCount === 1 ? "" : "s"} found`;

  const Icon = receives ? Mail : MailX;

  return (
    <div
      className={cn(
        "p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center gap-4",
        config.bg
      )}
    >
      <div
        className={cn(
          "w-14 h-14 rounded-xl flex items-center justify-center shrink-0 border",
          config.iconBg,
          config.textClass
        )}
      >
        <Icon className="w-6 h-6" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className={cn("font-semibold text-lg", config.textClass)}>
            {headline}
          </span>
        </div>
        <div className="text-sm text-muted-foreground mt-0.5">
          {result.domain} · looked up in {result.responseTimeMs}ms
          {result.providers.length > 0 && (
            <> · {result.providers.map((p) => p.name).join(", ")}</>
          )}
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          {!result.nullMx && <StatusPill ok={mxCount > 0} label="MX records" />}
          {mxCount > 0 && (
            <StatusPill
              ok={result.mx.every((m) => m.resolves)}
              label="Servers resolve"
            />
          )}
          <StatusPill ok={spfOk(result.spf)} label="SPF" />
          <StatusPill ok={result.dmarc.found} label="DMARC" />
        </div>
      </div>
    </div>
  );
}

function RecordBlock({
  label,
  status,
  ok,
  record,
  note,
}: {
  label: string;
  status: string;
  ok: boolean;
  record?: string;
  note?: string;
}) {
  return (
    <div className="py-3 border-b border-foreground/5 last:border-0">
      <div className="flex items-start gap-3">
        {ok ? (
          <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-success" />
        ) : (
          <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0 text-warning" />
        )}
        <div className="min-w-0 flex-1">
          <div className="text-xs text-muted-foreground">{label}</div>
          <div className="text-sm font-medium">{status}</div>
          {record && (
            <pre className="mt-2 text-xs font-mono text-foreground/80 bg-background/40 border border-foreground/5 rounded-lg p-3 whitespace-pre-wrap break-all">
              {record}
            </pre>
          )}
          {note && <p className="mt-2 text-xs text-muted-foreground">{note}</p>}
        </div>
      </div>
    </div>
  );
}

// Main component

export default function MxLookupTool() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [domain, setDomain] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [result, setResult] = useState<MxLookupResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [hasChecked, setHasChecked] = useState(false);

  const lookupMx = useCallback(
    async (input: string) => {
      if (!input.trim()) return;

      setLoading(true);
      setResult(null);
      setError(null);
      setHasChecked(true);
      setLoadingStep(0);

      const stepInterval = setInterval(() => {
        setLoadingStep((prev) =>
          prev < LOADING_STEPS.length - 1 ? prev + 1 : prev
        );
      }, 500);

      try {
        const res = await fetch("/api/mx-lookup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ domain: input.trim() }),
        });

        const data = await res.json();

        if (!res.ok) {
          setError(data.error || "Lookup failed");
          return;
        }

        setResult(data);

        // Share the cleaned domain, never a pasted email address.
        const newUrl = new URL(window.location.href);
        newUrl.searchParams.set("domain", data.domain);
        router.replace(newUrl.pathname + newUrl.search, { scroll: false });
      } catch {
        setError("Failed to perform the MX lookup. Please try again.");
      } finally {
        clearInterval(stepInterval);
        setLoading(false);
      }
    },
    [router]
  );

  useEffect(() => {
    const domainParam = searchParams.get("domain");
    if (domainParam && !hasChecked) {
      setDomain(domainParam);
      lookupMx(domainParam);
    }
  }, [searchParams, lookupMx, hasChecked]);

  function buildResultText(r: MxLookupResult) {
    const lines = [
      `MX Record Lookup Report`,
      `=======================`,
      ``,
      `Domain:          ${r.domain}`,
      `Mail provider:   ${providerSummary(r)}`,
      `MX records:      ${r.mx.length}`,
      `SPF:             ${spfSummary(r.spf)}`,
      `DMARC:           ${dmarcSummary(r.dmarc)}`,
      `Response time:   ${r.responseTimeMs}ms`,
      ``,
      `MX Records:`,
    ];

    if (r.mx.length === 0) {
      lines.push(r.nullMx ? `  Null MX (0 .), the domain accepts no email` : `  None`);
    }
    r.mx.forEach((m) => {
      lines.push(
        `  ${String(m.priority).padStart(3)}  ${m.exchange}${m.provider ? ` (${m.provider})` : ""}`
      );
      if (m.ipv4.length > 0) lines.push(`       IPv4: ${m.ipv4.join(", ")}`);
      if (m.ipv6.length > 0) lines.push(`       IPv6: ${m.ipv6.join(", ")}`);
      if (m.isIpLiteral) lines.push(`       WARNING: an IP address, not a hostname`);
      else if (!m.resolves) lines.push(`       WARNING: hostname does not resolve`);
      if (m.isCname) lines.push(`       WARNING: hostname is a CNAME alias`);
    });
    lines.push(``);

    if (r.spf.record) {
      lines.push(`SPF Record:`, `  ${r.spf.record}`, ``);
    }
    if (r.dmarc.record) {
      lines.push(`DMARC Record (${r.dmarc.foundAt}):`, `  ${r.dmarc.record}`, ``);
    }

    if (r.goodPoints.length > 0) {
      lines.push(`Passing:`);
      r.goodPoints.forEach((p) => lines.push(`  + ${p}`));
      lines.push(``);
    }

    if (r.issues.length > 0) {
      lines.push(`Issues:`);
      r.issues.forEach((p) => lines.push(`  - ${p}`));
      lines.push(``);
    }

    lines.push(`Checked:         ${new Date().toISOString()}`);
    lines.push(`Source:          https://exit1.dev/tools/mx-lookup`);

    return lines.join("\n");
  }

  function fallbackCopy(text: string) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
    } catch {
      /* noop */
    }
    document.body.removeChild(ta);
  }

  async function copyResults() {
    if (!result) return;
    const text = buildResultText(result);
    try {
      if (navigator.clipboard?.writeText)
        await navigator.clipboard.writeText(text);
      else fallbackCopy(text);
    } catch {
      fallbackCopy(text);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function copyShareLink() {
    if (!result) return;
    const shareUrl = `${window.location.origin}/tools/mx-lookup?domain=${encodeURIComponent(result.domain)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      fallbackCopy(shareUrl);
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  function downloadResults() {
    if (!result) return;
    const text = buildResultText(result);
    const blob = new Blob([text], { type: "text/plain" });
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = `mx-records-${result.domain}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(href);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    lookupMx(domain);
  }

  function handleExampleClick(d: string) {
    setDomain(d);
    lookupMx(d);
  }

  return (
    <div>
      {/* Input Form */}
      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !loading && domain.trim()) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder="example.com"
            aria-label="Domain to look up MX records for"
            className="w-full pl-11 pr-4 py-3 bg-foreground/5 border border-foreground/10 rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 transition-all text-base"
            disabled={loading}
          />
        </div>
        <Button
          type="submit"
          disabled={loading || !domain.trim()}
          className="rounded-xl px-6 py-3 h-auto bg-primary-fill text-primary-foreground hover:bg-primary-fill/90 font-semibold transition-all cursor-pointer disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <Search className="w-4 h-4" />
              Look Up MX Records
            </span>
          )}
        </Button>
      </form>

      {/* Example Domains */}
      {!result && !error && !loading && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Try:</span>
          {EXAMPLE_DOMAINS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleExampleClick(d)}
              className="text-xs font-mono px-2.5 py-1 rounded-full border border-foreground/10 bg-foreground/5 text-muted-foreground hover:text-foreground hover:border-primary/30 hover:bg-primary/5 transition-colors cursor-pointer"
            >
              {d}
            </button>
          ))}
        </div>
      )}

      {/* Loading Progress */}
      {loading && (
        <div className="mt-6 p-4 bg-foreground/[0.02] border border-foreground/10 rounded-xl">
          <div className="space-y-2">
            {LOADING_STEPS.map((step, i) => (
              <div
                key={step}
                className={cn(
                  "flex items-center gap-2.5 text-sm transition-all duration-300",
                  i < loadingStep
                    ? "text-success"
                    : i === loadingStep
                      ? "text-foreground"
                      : "text-muted-foreground/40"
                )}
              >
                {i < loadingStep ? (
                  <Check className="w-3.5 h-3.5 shrink-0" />
                ) : i === loadingStep ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <div className="w-3.5 h-3.5 shrink-0" />
                )}
                {step}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mt-6 p-4 bg-destructive/10 border border-destructive/20 rounded-xl flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
          <div>
            <div className="font-medium text-destructive">Lookup Failed</div>
            <div className="text-sm text-destructive/80 mt-1">{error}</div>
          </div>
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="mt-6 space-y-4">
          <SummaryBadge result={result} />

          {/* Conversion CTA, result-aware */}
          {(() => {
            const issues = result.issues?.length ?? 0;
            if (issues > 0) {
              return (
                <ToolResultCTA
                  campaign="mx_lookup"
                  target={result.domain}
                  tone="alert"
                  headline={`${issues} mail setup issue${issues > 1 ? "s" : ""} found on ${result.domain}`}
                  subline="Mail breaks quietly: the website stays up while messages bounce. exit1 watches your domain around the clock and alerts you when it goes down, its SSL certificate is about to expire or the registration is running out."
                />
              );
            }
            return (
              <ToolResultCTA
                campaign="mx_lookup"
                target={result.domain}
                tone="positive"
                headline={`${result.domain}'s mail setup looks healthy`}
                subline="Keep the rest of the domain that way. exit1 monitors uptime, SSL and domain expiry around the clock, free."
              />
            );
          })()}

          {/* MX records */}
          <SectionCard
            title={`MX Records (${result.mx.length})`}
            actions={
              <div
                className="flex items-center gap-3"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onClick={copyShareLink}
                  className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  aria-label="Copy share link"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-success" />
                      <span className="text-success">Copied</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Share</span>
                    </>
                  )}
                </button>
                <button
                  onClick={copyResults}
                  className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  aria-label="Copy MX lookup results"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-success" />
                      <span className="text-success">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Copy</span>
                    </>
                  )}
                </button>
                <button
                  onClick={downloadResults}
                  className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  aria-label="Download MX lookup report"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Download</span>
                </button>
              </div>
            }
          >
            {result.mx.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {result.nullMx
                  ? "The domain publishes a null MX record (priority 0, target \".\"). That is a deliberate statement that it accepts no email, so senders give up at once instead of retrying for days."
                  : result.hasAddressFallback
                    ? "No MX records. The mail standard lets a sender fall back to the domain's own A or AAAA record, but many senders do not, so treat this domain as unable to receive email."
                    : "No MX records and no address record to fall back on. This domain cannot receive email."}
              </p>
            ) : (
              <div className="space-y-3">
                {result.mx.map((m) => (
                  <div
                    key={`${m.priority}-${m.exchange}`}
                    className="p-3 rounded-lg bg-background/40 border border-foreground/5"
                  >
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={cn(
                            "text-xs font-mono px-2 py-0.5 rounded-md border shrink-0",
                            m.resolves
                              ? "bg-foreground/5 border-foreground/10 text-foreground/80"
                              : "bg-destructive/10 border-destructive/20 text-destructive"
                          )}
                          title="Priority. The lowest number is tried first."
                        >
                          {m.priority}
                        </span>
                        <span className="text-sm font-mono break-all">{m.exchange}</span>
                      </div>
                      {m.provider && (
                        <span className="inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-md bg-primary/10 border border-primary/20 text-primary">
                          <Building2 className="w-3 h-3" />
                          {m.provider}
                        </span>
                      )}
                    </div>
                    {m.resolves ? (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {m.ipv4.map((ip) => (
                          <span
                            key={ip}
                            className="text-xs font-mono px-1.5 py-0.5 rounded bg-foreground/5 border border-foreground/10 text-foreground/80"
                          >
                            {ip}
                          </span>
                        ))}
                        {m.ipv6.map((ip) => (
                          <span
                            key={ip}
                            className="text-xs font-mono px-1.5 py-0.5 rounded bg-foreground/5 border border-foreground/10 text-foreground/80"
                          >
                            {ip}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-2 text-xs text-destructive">
                        {m.isIpLiteral
                          ? "This is an IP address. An MX record must point at a hostname."
                          : "Hostname does not resolve to an IP address"}
                      </div>
                    )}
                    {m.isCname && (
                      <div className="mt-2 text-xs text-warning">
                        This hostname is a CNAME alias. MX records must point at a
                        name with its own A or AAAA record.
                      </div>
                    )}
                  </div>
                ))}
                <p className="text-xs text-muted-foreground">
                  The number is the priority. Senders try the lowest number first
                  and move up the list only when a server does not answer.
                </p>
              </div>
            )}
          </SectionCard>

          {/* Mail provider */}
          {result.mx.length > 0 && (
            <SectionCard title="Mail Provider">
              {result.providers.length > 0 ? (
                <div className="divide-y divide-foreground/5">
                  {result.providers.map((p) => (
                    <div key={p.name} className="flex items-start gap-3 py-3">
                      <Building2 className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs text-muted-foreground">
                          {KIND_LABELS[p.kind]}
                        </div>
                        <div className="text-sm font-medium">{p.name}</div>
                      </div>
                    </div>
                  ))}
                  <p className="pt-3 text-xs text-muted-foreground">
                    Guessed from the mail server hostnames.
                    {result.providers.some((p) => p.kind === "gateway") &&
                      " A security gateway filters mail first and passes it on, so the mailboxes themselves may live with another provider."}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Not recognised. The mail servers are most likely self-hosted or
                  run by a smaller provider that is not on our list.
                </p>
              )}
            </SectionCard>
          )}

          {/* SPF and DMARC */}
          <SectionCard
            title="SPF and DMARC"
            badge={
              <StatusPill
                ok={spfOk(result.spf) && result.dmarc.found}
                label={
                  spfOk(result.spf) && result.dmarc.found ? "Both present" : "Gaps found"
                }
              />
            }
          >
            <div>
              <RecordBlock
                label="SPF"
                status={spfSummary(result.spf)}
                ok={spfOk(result.spf)}
                record={result.spf.record}
                note={
                  result.spf.found
                    ? undefined
                    : "SPF is a TXT record on the domain that lists the servers allowed to send its email."
                }
              />
              <RecordBlock
                label={`DMARC${result.dmarc.foundAt ? ` (${result.dmarc.foundAt})` : ""}`}
                status={dmarcSummary(result.dmarc)}
                ok={result.dmarc.found}
                record={result.dmarc.record}
                note={
                  !result.dmarc.found
                    ? `DMARC is a TXT record at _dmarc.${result.domain} that tells receivers what to do with mail that fails SPF and DKIM.`
                    : result.dmarc.policy === "none"
                      ? "Policy none only collects reports. Spoofed mail is still delivered until the policy is quarantine or reject."
                      : undefined
                }
              />
              <p className="pt-3 text-xs text-muted-foreground">
                DKIM is not checked here: its record sits under a selector name
                that only the sending service knows.
              </p>
            </div>
          </SectionCard>

          {/* Findings */}
          <SectionCard title="Findings" defaultOpen={false}>
            <div className="space-y-2">
              {result.goodPoints.map((point, i) => (
                <div key={`good-${i}`} className="flex items-start gap-2 text-sm">
                  <CheckCircle className="w-4 h-4 text-success shrink-0 mt-0.5" />
                  <span className="text-success">{point}</span>
                </div>
              ))}
              {result.issues.map((issue, i) => (
                <div key={`issue-${i}`} className="flex items-start gap-2 text-sm">
                  <XCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                  <span className="text-destructive">{issue}</span>
                </div>
              ))}
            </div>
          </SectionCard>
        </div>
      )}
    </div>
  );
}
