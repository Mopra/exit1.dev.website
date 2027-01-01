import type { StatusBrandNote } from "@/content/statusBrandNotes";
import { checkedEvery, lastMeaningfulChange } from "./liveStatus";
import {
  displayName,
  formatDateUTC,
  formatDuration,
  formatResponse,
  formatUptime,
  formatUtc,
  HISTORY_DAYS,
  recentOutages,
  statusSentence,
  statusSince,
  unlistedNote,
  type MonitorPage,
} from "./publicMonitors";

export type Faq = { question: string; answer: string };

/**
 * Query-matched FAQ set, rendered as visible, crawlable text. Covers the real search variants: is-it-down, uptime %, response
 * time, recent outages, and how it's measured (E-E-A-T / trust). Curated brand
 * notes add an official-status-page answer: the "X status" query in FAQ form.
 */
export function buildFaqs(m: MonitorPage, note?: StatusBrandNote, now = Date.now()): Faq[] {
  const name = displayName(m);
  const since = lastMeaningfulChange({ status: m.status, statusChangedAt: statusSince(m) });
  const every = checkedEvery(m.intervalSeconds);
  const fromVendor = m.source === "vendor_status";

  const faqs: Faq[] = [
    {
      question: `Is ${name} down right now?`,
      answer: `${statusSentence(m.host, m.status, since)}. exit1.dev checks it ${every ?? "around the clock"} and updates the status here within minutes of a change.`,
    },
    {
      question: `What is ${name}'s uptime?`,
      answer: `${m.host} has recorded ${formatUptime(m.stats.uptime30d)} uptime over the last 30 days and ${formatUptime(m.stats.uptime90d)} over the last ${HISTORY_DAYS} days, ${fromVendor ? `read by exit1.dev from ${name}'s official status page` : "based on exit1.dev's independent monitoring"}.`,
    },
  ];

  if (m.stats.avgResponseMs != null) {
    faqs.push({
      question: `What is ${name}'s average response time?`,
      answer: `${m.host} responds in about ${formatResponse(m.stats.avgResponseMs)} on average over the last 30 days.`,
    });
  }

  // The same split by age as IncidentHistory.
  const { windowDays, recent, earlier } = recentOutages(m, now);
  const outageDays = recent.length;
  const latest = recent[0]?.incidents.at(-1); // a day's incidents are oldest first
  const latestText = latest
    ? latest.ongoing
      ? ` It is down right now: the current outage started at ${formatUtc(latest.startedAt)}.`
      : ` The most recent outage started at ${formatUtc(latest.startedAt)} and lasted ${formatDuration(latest.durationMs)}.`
    : recent[0]
      ? ` The most recent was ${formatDateUTC(recent[0].day)}.`
      : earlier[0]
        ? ` The last one was on ${formatDateUTC(earlier[0].day)}.`
        : "";
  const unlisted = unlistedNote(m, name);
  faqs.push({
    question: `Has ${name} had any outages recently?`,
    answer: outageDays
      ? `exit1.dev detected downtime on ${outageDays} ${outageDays === 1 ? "day" : "days"} in the last ${windowDays} days.${latestText}${unlisted ? ` ${unlisted}` : ""}`
      : unlisted
        ? unlisted
        : `No outages have been detected for ${m.host} in the last ${windowDays} days.${latestText}`,
  });

  if (note?.officialStatus) {
    faqs.push({
      question: `Does ${name} have an official status page?`,
      answer: `Yes. ${name} publishes its own status page at ${note.officialStatus.label}. ${fromVendor ? "This exit1.dev page reads it around the clock and keeps the history." : "This exit1.dev page complements it with independent measurements."}`,
    });
  } else if (note?.noOfficialStatusNote) {
    faqs.push({
      question: `Does ${name} have an official status page?`,
      answer: note.noOfficialStatusNote,
    });
  }

  faqs.push({
    question: `How does exit1.dev measure ${name}'s status?`,
    answer: fromVendor
      ? `${name}'s firewall refuses automated checks, so exit1.dev reads the status from ${name}'s official status page around the clock and records it here.`
      : `exit1.dev runs automated uptime checks against ${m.host} around the clock and looks at the status and the response time. When a probe fails, a second region tests the same address. The figures here are exit1.dev's own independent measurements. ${name} does not supply them.`,
  });

  return faqs;
}
