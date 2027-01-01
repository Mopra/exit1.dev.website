---
title: "Cronjob Monitoring Playbook: Free Scheduled Task Observability"
author: "Morten Pradsgaard"
category: "cronjob-monitoring"
excerpt: "The complete free playbook for cron jobs, serverless schedules, and background workers: heartbeats, freshness checks, the metrics that predict failure, and retry verification."
date: "2025-09-14"
updated: "2027-01-02"
readTime: "10 min read"
seoTitle: "Cronjob Monitoring: Free Scheduled Task Playbook"
metaDescription: "Complete cronjob monitoring playbook: heartbeats, pinging only on success, serverless setup for Lambda and Workers, the four metrics that predict failure, retry testing, and alert routing."
---

# Cronjob Monitoring Playbook: Free Scheduled Task Observability

Cron jobs are the janitors of your platform. When they fail, customer-facing uptime numbers stay green while data quietly rots. A free heartbeat monitor fixes that. If you want "set it and forget it" operations, go elsewhere. If you want ruthless visibility, read on.

This covers traditional crontabs, serverless schedules (Lambda, Cloudflare Workers, Cloud Functions), and background queue workers. They all speak HTTP, so they all monitor the same way.

Did you use Cronhub? It closed on 30 June 2026, and the [Cronhub alternative](/compare/cronhub) page shows how to move your jobs. Opsgenie closes too, on 15 December 2027: see the [Opsgenie heartbeat alternative](/blog/opsgenie-heartbeat-alternative). Coming from another cron monitor? See how exit1.dev compares as a [Cronitor alternative](/compare/cronitor) or a [Healthchecks.io alternative](/compare/healthchecks-io).

## Step 1: Inventory the jobs you actually rely on

Most teams don't know how many scheduled tasks they run. List them. Tag every cronjob, queue worker, and timed function. **If it changes state or data, it gets a monitor.** Skip this and you'll only discover what exists when something burns down.

For each job, write down cadence, owner, timeout, blast radius, and *why it exists*. If the answer to that last one is "not sure", either delete the job or fix the owner: shadow cron jobs are operational debt. Use the [uptime monitor checklist](/blog/free-uptime-monitor-checklist) as the baseline, then layer this cron-specific metadata on top.

## Step 2: Wire up heartbeats

1. Click **Add Check** and choose **Beat**.
2. Copy the generated URL into your job. It looks like `https://vps.exit1.dev/heartbeat/<token>`. Call it when the run finishes.
3. **Set the interval to the job schedule.** If the job runs hourly, choose 1 hour. A ping may come up to 20% late, so one missed hourly run gives an alert about 1 hour 14 minutes after the last ping.
4. Give it a clear name and a folder, such as `billing`, `analytics` or `ops`, so the list stays readable.

You now have a watchdog that screams when the job disappears. It is plain HTTP, so every language and platform can join in. In a crontab it is one line:

```bash
0 3 * * * /usr/local/bin/backup.sh && curl -fsS https://vps.exit1.dev/heartbeat/<token>
```

## Step 3: Serverless setup

Serverless schedulers promise simplicity, then a function stalls and you find out three days later. Add the ping at the end of the handler:

```javascript
await fetch(process.env.EXIT1_HEARTBEAT_URL, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    status: "success",
    duration: durationMs, // milliseconds
    message: `Handled ${count} records`
  })
});
```

Keep the URL in a secret or an environment variable. Anyone who has it can send a ping. The body is optional and has three fields: `status`, `duration` and `message`. We show the values from the latest ping on the check. Older ones are not kept. Other fields are ignored.

## Step 4: Ping only when the job worked

A heartbeat only asks one thing: did the ping come? We do not judge what is in it. A ping with `"status": "failed"` still counts as a ping. So let the ping itself be the proof:

- **Shell:** use `&&`, so a failed job sends nothing.
- **Code:** ping after the last step, and let errors skip it.
- **Bad output:** check it in the job first. No rows imported? Exit with an error, and do not ping.

Need to check the numbers from outside? Let the job write its result to an endpoint, and point an API check at it with JSONPath: `$.records_processed` greater than 0, for example.

This is the difference between "the job ran" and "the job produced healthy output".

## Step 5: The four metrics that predict failure

Most cron dashboards are noise: line charts nobody reads and aggregate success counts that hide the rot. Track these instead:

**1. Expected cadence vs. observed cadence.** How often the job *should* run versus how often it actually pings. A missing run is a failure, not a rounding error. Alert on a single miss; anything softer invites customer-facing outages.

**2. Start-to-finish duration.** Send `duration` with each ping to see the latest run on the check. exit1.dev keeps only the last value and does not alert on it, so log the durations yourself, and let the job fail itself when it takes too long. That is how you catch a slowing database before it starts timing out, and how you spot cost creep before the cloud bill does.

**3. Time-to-detect and time-to-resolve.** How long until someone notices and fixes a failed job. You should know within minutes, not hours. Tighten the loop with the [incident postmortem templates](/blog/incident-postmortem-templates-with-exit1).

**4. Downstream impact.** If the job populates a cache, feeds an API, or triggers an email campaign, monitor *that* surface too. A nightly import failure should make the next request fail, so check the request.

## Step 6: Instrument dependencies and queues

Monitor the API, database, or queue the task touches. When the cron fails you need to know immediately whether an upstream service caused it.

For workers specifically, expose an endpoint reporting queue length or worker health, poll it every 5 minutes (every minute from Indie), and assert thresholds. If the backlog spikes, you know before customers do.

## Step 7: Verify retries

If a job fails, how does it actually recover? Document whether the script retries automatically, whether you re-run manually, or whether there is a queue to drain. **Then test the failure path at least quarterly.** Trusting untested retries is naive.

The cheap version of this test: make a second heartbeat for staging, shorten the interval, and block the outbound ping before a release. If no alert fires, your monitoring is broken. Fix that before shipping.

## Step 8: Route alerts with intent

- **PagerDuty**: revenue-impacting tasks.
- **Slack / Discord**: supporting jobs that still deserve visibility.
- **Email digests**: long-running, low-urgency tasks. Pair with the [email alerts guide](/blog/free-uptime-monitor-email-alerts) to keep execs informed without giving them dashboard logins.

Split alerts per team and per environment. Production failures page someone; nightly staging jobs do not. Each channel uses one webhook: Free has 1 in total, Indie 3, Nano 10 and Pro 100. With more than one, do not throw everything into one `#alerts` channel and hope the right person notices.

## Step 9: Report the wins

Export the up and down history with the [logs-to-warehouse workflow](/blog/exit1-logs-to-warehouse-csv-excel). Log run times in the job itself if you want to plot duration creep. Show leadership how many jobs tried to self-destruct and how fast you responded. Roll cron reliability into the same SLO review you already run for customer-facing uptime. The [SLA reporting playbook](/blog/free-sla-monitoring-reporting-playbook) covers putting that data in client-facing decks.

## Step 10: Keep one cockpit

Pin critical jobs inside the uptime dashboard next to customer-facing monitors. Web, API, workers, and scheduled tasks belong in the same view. If you're still flipping between crontabs and Grafana, you're wasting time.

And when a scheduled task does fail, treat it like any other incident. Cron failures that touch billing, analytics, or email campaigns deserve the same rigor as a front-end outage. Run them through the [incident management runbook](/blog/free-incident-management-runbook).

## FAQ

### How many cron monitors can I add?

The free tier includes 50 monitors with 5-minute checks. Indie ($4/month) gives 100 monitors with 1-minute checks, and Nano ($9/month) gives you 250 monitors with 30-second checks.

### Can I monitor serverless schedules?

Yes. Cloud Functions, Cloudflare Workers, and Lambda cron jobs all speak HTTP. Hit the ping URL from the handler and you're covered. See the serverless example above.

### Do you support POST payloads?

Yes. Send JSON with `status`, `duration` and `message`. We show the values from the latest ping. JSONPath rules are for API checks, not for heartbeats, so only ping when the job worked.

### What if a job runs more than once per interval?

Extra pings are fine. Each one just confirms it's alive. If you need stricter guarantees, use one heartbeat for start and one for finish.

### How do I monitor a job that has no outbound network access?

Invert it: have the job write a timestamp somewhere your API can read, then monitor an endpoint that reports the age of that timestamp. You are still asserting freshness, just indirectly.

## Recommended Reading

- [SLA reporting with a free uptime stack](/blog/free-sla-monitoring-reporting-playbook)
- [Free uptime monitor for SaaS](/blog/free-uptime-monitor-for-saas)
- [Real-time vs 5-minute monitoring](/blog/real-time-vs-5-minute-monitoring): for when the team argues about alert frequency
- [Free incident management runbook](/blog/free-incident-management-runbook)
