---
title: "Opsgenie Heartbeat Alternative"
author: "Morten Pradsgaard"
category: "cronjob-monitoring"
excerpt: "exit1.dev can take over your Opsgenie heartbeats and simple alerts from site checks. It does not replace on-call schedules, rotations or escalations."
date: "2026-12-30"
updated: "2027-01-02"
seoTitle: "Opsgenie Heartbeat Alternative and How to Move"
metaDescription: "Opsgenie shuts down on 15 December 2027, and Jira Service Management has heartbeats only in Premium and Enterprise. Who should move where, and how to do it."
---

# Opsgenie Heartbeat Alternative

**Do you use Opsgenie to decide who gets called at night? Then exit1.dev is not your replacement.** We have no on-call schedules, no rotations, no escalations and no phone calls. [Pick another tool](#which-tool-fits-you).

exit1.dev fits if you used Opsgenie for two things: heartbeats from cron jobs and backups, and simple alerts when a site is down.

## When does Opsgenie shut down?

**On 15 December 2027.** Atlassian's [migration page](https://www.atlassian.com/software/opsgenie/migration) says Opsgenie closes that day, and that data you have not moved is deleted.

The first date was 5 April 2027. Some Atlassian pages still show it, such as [the announcement from 2025](https://www.atlassian.com/blog/company-news/evolution-of-it-operations) and the [licensing page](https://www.atlassian.com/licensing/opsgenie). Check the date for your own account with Atlassian.

If you move to Jira Service Management, Opsgenie closes sooner for you: [120 days after your migration date](https://support.atlassian.com/opsgenie/docs/what-happens-when-opsgenie-is-turned-off/).

## What happens to your heartbeats?

Atlassian wants you to move to Jira Service Management. There, heartbeats are [only in Premium and Enterprise](https://support.atlassian.com/opsgenie/docs/feature-changes-and-deprecations-in-jira-service-management/). They are [not in Free or Standard](https://support.atlassian.com/opsgenie/docs/advanced-alert-configurations-after-migration/).

Premium was [listed at $55.28 per agent a month](https://www.atlassian.com/collections/service/pricing) on 30 December 2026, and Standard at $21.50.

Do you take Premium anyway? Then stay there. Atlassian moves your heartbeats over, and [your old ping addresses keep working](https://support.atlassian.com/opsgenie/docs/what-happens-when-opsgenie-is-turned-off/). Two exceptions: [old v1 heartbeats must be made again](https://support.atlassian.com/opsgenie/docs/feature-changes-and-deprecations-in-jira-service-management/), and Atlassian advises you to update scripts that use heartbeat names on opsgenie.net.

## Which tool fits you?

| You need | Look at |
|---|---|
| Everything to stay with Atlassian | Jira Service Management. On-call schedules are in every plan, heartbeats from Premium. |
| On-call schedules and escalations | [PagerDuty](https://www.pagerduty.com/platform/incident-management/on-call-management/) or [incident.io](https://incident.io/on-call). |
| On-call and heartbeats in one tool | [ilert](https://docs.ilert.com/alerting/heartbeat-monitoring) or [Better Stack](/compare/better-stack). |
| Heartbeats sent by email | [ilert](https://docs.ilert.com/alerting/heartbeat-monitoring). We only take web requests. |
| Cron expressions and a grace time you set | [Healthchecks.io](/compare/healthchecks-io). |
| Heartbeats and site checks, with simple alerts | exit1.dev. |

You can also split it. Keep on-call in PagerDuty, and let exit1.dev watch the jobs and sites. We can [send alerts to PagerDuty](https://docs.exit1.dev/integrations/webhooks) on every plan.

## What you get here

You make a heartbeat check, and we give you a secret web address. Your job calls it when it is done. If the calls stop, you get an alert. Your sites, APIs, ports and SSL certificates can be checked in the same place.

| | Free | Indie | Nano | Pro |
|---|---|---|---|---|
| Price a month | $0 | $4 | $9 | $24 |
| Heartbeats and site checks in total | 50 | 100 | 250 | 1,000 |
| Shortest interval | 5 minutes | 1 minute | 30 seconds | 15 seconds |
| Email alerts | Yes | Yes | Yes | Yes |
| Webhooks in total | 1 | 3 | 10 | 100 |
| SMS and WhatsApp | No | No | No | 50 a month together |

Slack, Discord, Microsoft Teams, Pushover and PagerDuty each use one of your webhooks.

### Our alert can come later

Opsgenie makes an alert [soon after a heartbeat expires](https://support.atlassian.com/opsgenie/docs/add-heartbeats-to-monitor-external-systems/). We let a call be 20% late, so our alert comes [about 1.2 intervals](https://docs.exit1.dev/monitoring/heartbeats#how-late-the-alert-can-come) after the last one:

| Interval | Alert after the last call |
|---|---|
| 5 minutes | 7 to 8 minutes |
| 1 hour | about 1 hour 14 minutes |
| 12 hours | about 14.5 hours |
| 24 hours | about 29 hours |

With the interval set to the job's own schedule, a single skipped run gives an alert too. If you need to know within minutes that a daily job failed, pick Healthchecks.io.

## How to move

### 1. Save your list of heartbeats

Do it now, while you can still log in. Opsgenie's API [lists every heartbeat](https://docs.opsgenie.com/docs/heartbeat-api) with its name, interval and team:

```bash
curl -fsS -H "Authorization: GenieKey $OPSGENIE_API_KEY" \
  https://api.opsgenie.com/v2/heartbeats > opsgenie-heartbeats.json
```

Is your account in the EU? Use `api.eu.opsgenie.com`. The key must come from an API integration that is allowed to read the configuration.

Then search your scripts, crontabs and servers for `opsgenie`. That finds the jobs that send the calls.

### 2. Make one check per heartbeat

In exit1.dev, open **Checks**, then **Add Check**, and choose **Beat**. Pick the interval. The app has steps up to 24 hours, with 1, 2, 3, 6, 8 and 12 hours on the way. The [API](https://docs.exit1.dev/api-reference/create-check) takes any number of minutes your plan allows.

Does the job take longer on some days? Pick an interval a little longer than its schedule.

Too many to do by hand? [Mail me the list](/switch), and I make the checks for you, on any plan.

### 3. Turn on alerts and test them

Open **Emails**, add your address and send a test email. Slack, Discord and Teams are under **Webhooks**.

### 4. Run both for a week

Let each job call both tools when it has finished well:

```bash
curl -fsS -m 10 -H "Authorization: GenieKey $OPSGENIE_API_KEY" \
  https://api.opsgenie.com/v2/heartbeats/nightly-backup/ping
curl -fsS -m 10 https://vps.exit1.dev/heartbeat/<token>
```

Our address needs no key, so treat the address itself as a secret. It takes GET and POST. The check stays quiet until the first call.

Stop one unimportant job on purpose during the week. See that the alert reaches you.

### 5. Turn off the old one

After a good week, take the Opsgenie line out of each script. For a job that runs once a week or once a month, wait until you have seen a few runs. Keep the JSON file.

## Start here

The Free plan has 50 checks and needs no card.

[Make a free account](https://app.exit1.dev/sign-up?ref=blog&ref_c=blog_opsgenie_heartbeats)

## FAQ

### Does exit1.dev replace Opsgenie?

Only a part of it: heartbeats, and alerts when a site is down. It has no on-call schedules, rotations, escalations or phone calls.

### Can I import my Opsgenie heartbeats?

No, there is no automatic import. You make each check in the app or through the API, or mail me the list. The address in each script must change too.

### Can I keep heartbeats on Jira Service Management Standard?

No. Atlassian says heartbeats are only in Premium and Enterprise.

Atlassian's pages, prices and dates were read on 30 December 2026.
