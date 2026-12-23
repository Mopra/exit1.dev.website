import type { StatusBrandNote } from "@/content/statusBrandNotes";
import { checkedEvery, lastMeaningfulChange } from "./liveStatus";
import {
  displayName,
  formatDateUTC,
  formatDuration,
  formatResponse,
  formatUptime,
  formatUtc,
  liveIncidents,
  outageDayKeys,
  statusSentence,
  statusSince,
  summarizeIncidents,
  unlistedNote,
  type MonitorPage,
} from "./publicMonitors";

export type Faq = { question: string; answer: string };

/**
 * Query-matched FAQ set, rendered as visible, crawlable text. Covers the real search variants: is-it-down, uptime %, response
 * time, recent outages, and how it's measured (E-E-A-T / trust). Curated brand
 * notes add an official-status-page answer: the "X status" query in FAQ form.
 */
export function buildFaqs(m: MonitorPage, note?: StatusBrandNote): Faq[] {
  const name = displayName(m);
  const since = lastMeaningfulChange({ status: m.status, statusChangedAt: statusSince(m) });
  const every = checkedEvery(m.intervalSeconds);
  const incidents = summarizeIncidents(m.heartbeat);

  const faqs: Faq[] = [
    {
      question: `Is ${name} down right now?`,
      answer: `${statusSentence(m.host, m.status, since)}. exit1.dev checks it ${every ?? "around the clock"} and updates the status here within minutes of a change.`,
    },
    {
      question: `What is ${name}'s uptime?`,
      answer: `${m.host} has recorded ${formatUptime(m.stats.uptime30d)} uptime over the last 30 days and ${formatUptime(m.stats.uptime90d)} over the last 90 days, based on exit1.dev's independent monitoring.`,
    },
  ];

  if (m.stats.avgResponseMs != null) {
    faqs.push({
      question: `What is ${name}'s average response time?`,
      answer: `${m.host} responds in about ${formatResponse(m.stats.avgResponseMs)} on average over the last 30 days.`,
    });
  }

  // One source per render, matching IncidentHistory: exact incidents when the
  // backend sent any, heartbeat outage days otherwise.
  const live = liveIncidents(m).sort((a, b) => b.startedAt - a.startedAt);
  const latest = live[0];
  const outageDays = latest ? outageDayKeys(live).length : incidents.totalOutageDays;
  const latestText = latest
    ? latest.ongoing
      ? ` It is down right now: the current outage started at ${formatUtc(latest.startedAt)}.`
      : ` The most recent outage started at ${formatUtc(latest.startedAt)} and lasted ${formatDuration(latest.durationMs)}.`
    : incidents.lastOutage
      ? ` The most recent was ${formatDateUTC(incidents.lastOutage.day)}.`
      : "";
  const unlisted = unlistedNote(m, name);
  faqs.push({
    question: `Has ${name} had any outages recently?`,
    answer: outageDays
      ? `exit1.dev detected downtime on ${outageDays} ${outageDays === 1 ? "day" : "days"} in the last 90 days.${latestText}${unlisted ? ` ${unlisted}` : ""}`
      : unlisted
        ? unlisted
        : `No outages have been detected for ${m.host} in the last 90 days.`,
  });

  if (note?.officialStatus) {
    faqs.push({
      question: `Does ${name} have an official status page?`,
      answer: `Yes. ${name} publishes its own status page at ${note.officialStatus.label}. This exit1.dev page complements it with independent measurements, which often catch issues before they are officially acknowledged.`,
    });
  } else if (note?.noOfficialStatusNote) {
    faqs.push({
      question: `Does ${name} have an official status page?`,
      answer: note.noOfficialStatusNote,
    });
  }

  faqs.push({
    question: `How does exit1.dev measure ${name}'s status?`,
    answer: m.source === "vendor_status"
      ? `${name}'s firewall refuses automated checks, so exit1.dev reads the status from ${name}'s official status page around the clock and records it here.`
      : `exit1.dev runs automated uptime checks against ${m.host} around the clock, recording status and response time on every probe. When a probe fails, a second region tests the same address. The figures here are exit1.dev's own independent measurements. ${name} does not supply them.`,
  });

  return faqs;
}
