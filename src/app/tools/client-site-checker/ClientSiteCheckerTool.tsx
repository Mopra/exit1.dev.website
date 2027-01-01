"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, Check, CheckCircle, Copy, ExternalLink, Eye, HelpCircle, Loader2, Search, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { trackClientSiteCheck } from "@/lib/analytics";
import { MAX_SITES, readField } from "@/lib/clientSites/addresses";
import { countLevels, formatDay, reportAsText, siteAsText, worstFirst, type Level, type SiteResult } from "@/lib/clientSites/verdict";
import { buildSignupUrl } from "@/lib/cta";
import { cn } from "@/lib/utils";
import { checkSites, findSites, type FoundSites } from "./checkStream";

const CAMPAIGN = "client_site_checker";
const EXAMPLE = "youragency.com/work";

type Source = "portfolio" | "list";

/* ---- small parts --------------------------------------------------- */

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch {
      // Nothing more to try.
    }
    area.remove();
    return copied;
  }
}

function CopyButton({ text, label, className, onCopied }: { text: () => string; label: string; className?: string; onCopied?: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        if (!(await copyText(text()))) return;
        onCopied?.();
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className={cn(
        "inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-foreground/15 px-4 text-sm font-medium hover:bg-foreground/5 transition-colors cursor-pointer",
        className,
      )}
    >
      {copied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
      <span aria-live="polite">{copied ? "Copied" : label}</span>
    </button>
  );
}

const LEVELS: Record<Level, { label: string; icon: typeof XCircle; text: string; box: string }> = {
  problem: { label: "Problem", icon: XCircle, text: "text-destructive", box: "border-destructive/25 bg-destructive/[0.05]" },
  look: { label: "Worth a look", icon: AlertTriangle, text: "text-warning", box: "border-warning/30 bg-warning/[0.06]" },
  unclear: { label: "Could not check", icon: HelpCircle, text: "text-muted-foreground", box: "border-foreground/10 bg-foreground/[0.02]" },
  ok: { label: "Opens fine", icon: CheckCircle, text: "text-success", box: "border-foreground/10 bg-foreground/[0.02]" },
};

function SiteLink({ host }: { host: string }) {
  return (
    <a
      href={`https://${host}`}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="font-semibold underline-offset-4 hover:underline [overflow-wrap:anywhere]"
    >
      {host}
      <ExternalLink className="ml-1.5 inline w-3.5 h-3.5 text-muted-foreground" aria-label="opens in a new tab" />
    </a>
  );
}

function SiteCard({ result }: { result: SiteResult }) {
  const level = LEVELS[result.level];
  const Icon = level.icon;
  return (
    <li className={cn("rounded-xl border p-5", level.box)}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Icon className={cn("w-5 h-5 shrink-0", level.text)} aria-hidden />
        <span className="min-w-0"><SiteLink host={result.host} /></span>
        <span className={cn("text-xs font-semibold uppercase tracking-wide", level.text)}>{level.label}</span>
      </div>
      <div className="mt-3 space-y-4">
        {result.findings.map((finding) => (
          <div key={finding.code}>
            <p className="font-medium [overflow-wrap:anywhere]">{finding.title}</p>
            <p className="mt-1 text-sm text-foreground/75 leading-relaxed [overflow-wrap:anywhere]">{finding.text}</p>
            <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed [overflow-wrap:anywhere]">
              <Eye className="mr-1.5 inline w-4 h-4 -mt-0.5" aria-hidden />
              <span className="font-medium">See it yourself:</span> {finding.check}
            </p>
          </div>
        ))}
      </div>
      <CopyButton text={() => siteAsText(result)} label="Copy this result" className="mt-4 min-h-9 px-3 text-xs" />
    </li>
  );
}

function FineSites({ results }: { results: SiteResult[] }) {
  if (results.length === 0) return null;
  return (
    <div className="rounded-xl border border-foreground/10 bg-foreground/[0.02] p-5">
      <p className="flex items-center gap-3 font-semibold">
        <CheckCircle className="w-5 h-5 shrink-0 text-success" aria-hidden />
        {results.length === 1 ? "1 site opens fine" : `${results.length} sites open fine`}
      </p>
      <ul className="mt-3 divide-y divide-foreground/5">
        {results.map((r) => (
          <li key={r.host} className="flex flex-col gap-0.5 py-2.5 text-sm sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
            <span className="min-w-0"><SiteLink host={r.host} /></span>
            <span className="text-muted-foreground sm:text-right">
              {[
                r.certificateEnds && `certificate to ${formatDay(r.certificateEnds)}`,
                r.domainEnds && `domain to ${formatDay(r.domainEnds)}`,
              ]
                .filter(Boolean)
                .join(", ")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---- step 2: choose ------------------------------------------------- */

function ChooseSites({ found, start, onCheck, onOtherPage }: { found: FoundSites; start: string[]; onCheck: (sites: string[]) => void; onOtherPage: (url: string) => void }) {
  // The agency's own site first: a broken one of those costs the most.
  const all = [found.own, ...found.sites];
  const [ticked, setTicked] = useState(() => new Set(start.length > 0 ? start : all.slice(0, MAX_SITES)));
  const tooMany = ticked.size > MAX_SITES;

  const toggle = (host: string) =>
    setTicked((before) => {
      const after = new Set(before);
      if (!after.delete(host)) after.add(host);
      return after;
    });

  return (
    <div className="mt-6 rounded-xl border border-foreground/10 bg-foreground/[0.02] p-5">
      <h2 className="text-lg font-semibold">
        {found.sites.length === 0
          ? "No client sites found on that page"
          : `${found.sites.length === 1 ? "1 other site" : `${found.sites.length} other sites`} linked from that page`}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
        {found.sites.length === 0
          ? "The page has no links to other websites that we can read. Try the page where you show your work, or paste the addresses of the client sites."
          : `Untick the ones that are not client sites. We check up to ${MAX_SITES} at a time.`}
      </p>

      {found.otherPages.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">{found.sites.length === 0 ? "Try one of these:" : "More work on another page?"}</span>
          {found.otherPages.map((page) => (
            <button
              key={page}
              type="button"
              onClick={() => onOtherPage(page)}
              className="min-h-9 rounded-full border border-foreground/10 bg-foreground/5 px-3 text-left text-xs font-mono text-foreground/75 hover:border-primary/30 hover:text-foreground transition-colors cursor-pointer [overflow-wrap:anywhere]"
            >
              {new URL(page).pathname}
            </button>
          ))}
        </div>
      )}

      <ul className="mt-4 grid grid-cols-1 gap-x-6 sm:grid-cols-2">
        {all.map((host) => (
          <li key={host}>
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
              <input type="checkbox" checked={ticked.has(host)} onChange={() => toggle(host)} className="size-4 shrink-0 accent-primary" />
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {host}
                {host === found.own && <span className="text-muted-foreground"> (your own)</span>}
              </span>
            </label>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Button
          type="button"
          size="lg"
          disabled={ticked.size === 0 || tooMany}
          onClick={() => onCheck(all.filter((h) => ticked.has(h)))}
          className="rounded-full px-6 font-semibold bg-primary-fill text-primary-foreground hover:bg-primary-fill/90 cursor-pointer"
        >
          {ticked.size === 1 ? "Check 1 site" : `Check ${ticked.size} sites`}
        </Button>
        {ticked.size > 0 ? (
          <button type="button" onClick={() => setTicked(new Set())} className="min-h-10 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground cursor-pointer">
            Untick all
          </button>
        ) : (
          <button type="button" onClick={() => setTicked(new Set(all.slice(0, MAX_SITES)))} className="min-h-10 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground cursor-pointer">
            {all.length > MAX_SITES ? `Tick the first ${MAX_SITES}` : "Tick all"}
          </button>
        )}
        {tooMany && <p className="text-sm text-warning">Untick {ticked.size - MAX_SITES} more. The limit is {MAX_SITES} at a time.</p>}
      </div>
    </div>
  );
}

/* ---- step 4: what next ---------------------------------------------- */

function WatchThem({ results, problems }: { results: SiteResult[]; problems: number }) {
  const list = () => results.map((r) => r.watch).join("\n");
  const count = results.length;
  // Sign-up takes one address along and adds it as the first check. Pick one
  // that opens, so the account does not start with an alert.
  const first = results.find((r) => r.level === "ok") ?? results[results.length - 1];
  const onCopied = () => trackClientSiteCheck("client_site_list_copy", { sites: count });

  return (
    <div className="rounded-xl border border-primary/25 bg-primary/[0.07] p-5 sm:p-6">
      <h2 className="text-xl font-bold">
        {problems > 0 ? "Hear about the next one before your client does" : "All good today. Hear about it when that changes"}
      </h2>
      <p className="mt-2 text-foreground/75 leading-relaxed">
        exit1.dev can open {count === 1 ? "this site" : `these ${count} sites`} every 5 minutes and mail you when one fails or a certificate is about to end.
        Free, for up to 50 sites. No card.
      </p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <Button asChild size="lg" className="rounded-full px-6 font-semibold bg-primary-fill text-primary-foreground hover:bg-primary-fill/90">
          <a
            href={buildSignupUrl({ campaign: CAMPAIGN, medium: "tool_result", target: first.watch })}
            target="_blank"
            rel="noopener noreferrer"
            // The list goes along on the clipboard: sign-up itself takes one address.
            onClick={() => void copyText(list())}
          >
            {count === 1 ? "Watch it for free" : `Watch all ${count} for free`}
            <ArrowRight className="ml-1.5 w-4 h-4" />
          </a>
        </Button>
        <CopyButton text={list} label="Copy the list" onCopied={onCopied} />
      </div>
      <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
        The green button copies your list too. In the app, open Checks, then Bulk Import, and paste it there.
      </p>
      <p className="mt-3 text-sm text-foreground/75">
        No time for that?{" "}
        <Link href="/switch" className="font-medium underline underline-offset-4 hover:text-primary">
          We set it up for you
        </Link>
        , at no cost.
      </p>
    </div>
  );
}

function summary(count: Record<Level, number>, total: number): string {
  if (count.problem > 0) return `${count.problem} of ${total} ${count.problem === 1 ? "has" : "have"} a problem`;
  if (count.look > 0) return `No clear problems, ${count.look} worth a look`;
  return count.ok === 0 ? "We could not check these from here" : "No problems found";
}

/* ---- the tool -------------------------------------------------------- */

export default function ClientSiteCheckerTool() {
  const [text, setText] = useState("");
  const [phase, setPhase] = useState<"idle" | "finding" | "choosing" | "checking" | "done">("idle");
  const [found, setFound] = useState<FoundSites | null>(null);
  const [hosts, setHosts] = useState<string[]>([]);
  const [results, setResults] = useState<SiteResult[]>([]);
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const run = useRef<AbortController | null>(null);

  // A link can fill in the field (?url=...). It never starts a check by itself.
  useEffect(() => {
    const given = new URLSearchParams(window.location.search).get("url");
    if (given) setText(given.slice(0, 2000));
    return () => run.current?.abort();
  }, []);

  function begin(): AbortSignal {
    run.current?.abort();
    run.current = new AbortController();
    setError(null);
    return run.current.signal;
  }

  function fail(err: unknown, signal: AbortSignal, back: "idle" | "choosing" | "done") {
    if (signal.aborted) return;
    setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    setPhase(back);
  }

  async function find(url: string) {
    const signal = begin();
    setPhase("finding");
    setFound(null);
    setHosts([]);
    setResults([]);
    setNote(null);
    try {
      const sites = await findSites(url, signal);
      if (signal.aborted) return;
      setFound(sites);
      setPhase("choosing");
    } catch (err) {
      fail(err, signal, "idle");
    }
  }

  async function check(sites: string[], source: Source) {
    const signal = begin();
    setPhase("checking");
    setHosts(sites);
    setResults([]);
    setCheckedAt(new Date());
    const got: SiteResult[] = [];
    trackClientSiteCheck("client_site_check_start", { sites: sites.length, source });
    try {
      await checkSites(sites, signal, {
        start: (list) => {
          setHosts(list);
          if (list.length < sites.length) setNote("Some addresses share one domain. We check up to 3 of each at a time.");
        },
        result: (result) => {
          got.push(result);
          setResults([...got]);
        },
      });
      if (signal.aborted) return;
      const count = countLevels(got);
      trackClientSiteCheck("client_site_check_done", { sites: got.length, source, problems: count.problem, worth_a_look: count.look, unclear: count.unclear });
      setPhase("done");
    } catch (err) {
      fail(err, signal, got.length > 0 ? "done" : source === "portfolio" ? "choosing" : "idle");
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const field = readField(text);
    setNote(null);
    if (field.kind === "nothing") {
      setError(`Please enter a web address, like ${EXAMPLE}.`);
      return;
    }
    if (field.kind === "page") {
      void find(field.url);
      return;
    }
    setFound(null);
    const notes = [];
    if (field.hosts.length > MAX_SITES) notes.push(`We check the first ${MAX_SITES} of your ${field.hosts.length} sites. Run the rest after this.`);
    if (field.rejected.length > 0) notes.push(`We skipped ${field.rejected.slice(0, 3).join(", ")}${field.rejected.length > 3 ? " and more" : ""}: not a web address we can check.`);
    setNote(notes.join(" ") || null);
    void check(field.hosts.slice(0, MAX_SITES), "list");
  }

  const busy = phase === "finding" || phase === "checking";
  const sorted = worstFirst(results);
  const count = countLevels(results);
  const waiting = hosts.filter((h) => !results.some((r) => r.host === h));

  return (
    <div>
      <form onSubmit={submit}>
        <label htmlFor="client-sites" className="mb-2 block font-medium">
          Your portfolio page, or a list of client sites
        </label>
        <textarea
          id="client-sites"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !busy) e.currentTarget.form?.requestSubmit();
          }}
          rows={3}
          maxLength={20000}
          spellCheck={false}
          autoCapitalize="none"
          autoCorrect="off"
          placeholder={`${EXAMPLE}\nor one client site per line, up to ${MAX_SITES}`}
          className="block w-full resize-y rounded-xl border border-foreground/10 bg-foreground/5 px-4 py-3 text-base text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50"
        />
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button
            type="submit"
            size="lg"
            disabled={busy || !text.trim()}
            className="rounded-full px-6 font-semibold bg-primary-fill text-primary-foreground hover:bg-primary-fill/90 cursor-pointer disabled:opacity-50"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            {phase === "finding" ? "Reading the page" : phase === "checking" ? "Checking" : "Check my client sites"}
          </Button>
          <p className="text-sm text-muted-foreground">No signup, no mail address. We do not keep your list or the results.</p>
        </div>
      </form>

      {error && (
        <p role="alert" className="mt-6 rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </p>
      )}
      {note && <p className="mt-4 text-sm text-muted-foreground [overflow-wrap:anywhere]">{note}</p>}

      {phase === "choosing" && found && (
        <ChooseSites key={found.page} found={found} start={hosts} onCheck={(sites) => { setNote(null); void check(sites, "portfolio"); }} onOtherPage={(url) => { setText(url); void find(url); }} />
      )}

      {(phase === "checking" || (phase === "done" && results.length > 0)) && (
        <section aria-label="Results" className="mt-8 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p role="status" className="text-xl font-bold">
              {phase === "checking" ? `${results.length} of ${hosts.length} checked` : summary(count, results.length)}
            </p>
            {phase === "done" && <CopyButton text={() => reportAsText(results, checkedAt ?? new Date())} label="Copy the whole result" />}
          </div>
          {phase === "checking" && (
            <div className="h-1.5 overflow-hidden rounded-full bg-foreground/10" aria-hidden>
              <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${(results.length / Math.max(1, hosts.length)) * 100}%` }} />
            </div>
          )}

          <ul className="space-y-4">
            {sorted.filter((r) => r.level !== "ok").map((r) => <SiteCard key={r.host} result={r} />)}
          </ul>
          {phase === "done" && <WatchThem results={sorted} problems={count.problem} />}
          <FineSites results={sorted.filter((r) => r.level === "ok")} />

          {phase === "checking" && waiting.length > 0 && (
            <p className="text-sm text-muted-foreground leading-relaxed [overflow-wrap:anywhere]">
              <Loader2 className="mr-2 inline w-4 h-4 animate-spin" aria-hidden />
              Still to come: {waiting.slice(0, 6).join(", ")}
              {waiting.length > 6 && ` and ${waiting.length - 6} more`}. A site that does not answer gets a second try, so this can take a minute.
            </p>
          )}
          {phase === "done" && (
            <p className="text-sm text-muted-foreground leading-relaxed">
              We looked from one place, and a second time where a site did not answer or gave a server error. Open a site yourself before you call the client.
              {found && found.sites.length > 0 && (
                <>
                  {" "}
                  <button type="button" onClick={() => setPhase("choosing")} className="underline underline-offset-4 hover:text-foreground cursor-pointer">
                    Choose other sites from the page
                  </button>
                  .
                </>
              )}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
