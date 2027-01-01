---
title: 'Freshping Migration: A 60-Minute Checklist'
author: 'Exit1 Team'
date: '2026-01-15'
updated: '2027-01-02'
category: 'monitoring'
excerpt: 'A Freshping migration in about an hour: export what you still can, list your monitors, rebuild your alerts and test the new setup.'
readTime: '4 min read'
metaDescription: 'Freshping migration step by step: who can still export and until when, how to list and import your monitors, set up alerts and test them.'
---

# Freshping Migration: A 60-Minute Checklist

Freshping closed its free accounts on 6 March 2026, and nothing checks those sites now. Paid plans run until their term ends and cannot be renewed. This checklist gets you to a working monitor in about an hour.

> **Not sure where to move?** The [Freshping alternative comparison](/compare/freshping) shows what you gain and lose with us, and which other tools may fit you better.

## Can you still export?

| Your account | Last day to export |
|--------------|--------------------|
| Free | 4 June 2026. It has passed. |
| Paid | 90 days after your plan ends. Then the data is deleted. |

The dates are from the [Freshping FAQ](https://support.freshping.io/support/solutions/articles/50000011808).

## 1. List your monitors (15 minutes)

**You had a paid plan:** start the export today. An owner or admin does it from the banner in Freshping or from **Account Settings**. The link comes within 48 hours and works for 60 days. Your checks are in an XML file, and incidents and uptime are in CSV files. Our import does not read the XML file, so copy the addresses out of it.

**You had a free account:** the export is closed. Look in old alert emails, your DNS records and your list of clients.

Start with what hurts most when it is down:

- Main website
- Checkout and signup
- Public APIs
- Client sites

Write one line per site: the address, a comma, then the name.

```
https://example.com, Example website
https://shop.example.com, Example shop
```

## 2. Create the account (2 minutes)

Sign up at exit1.dev. The free plan has 50 monitors and needs no credit card.

## 3. Import the monitors (10 minutes)

Open **Checks**, then **Bulk Import**, and paste one address per line.

Free checks run every 5 minutes, Indie every minute for $4 a month. If your Freshping checks ran every minute, Indie is the closest match. On Indie, select the new checks, choose **Edit Settings** and set the interval to 1 minute.

SSL expiry is watched on every HTTPS check, with nothing to set up.

## 4. Rebuild the alerts (10 minutes)

- Open **Emails**, add the addresses that should know, and keep the filter on **All checks**.
- Open **Webhooks** for Slack, Teams, Discord or your own address, and **Integrations** for PagerDuty, Pushover or Telegram. They share one limit: one on Free, three on Indie.
- Give each site one person who acts on it.

## 5. Test them (10 minutes)

1. Press **Test Email**, and **Test webhook** in the menu of each webhook.
2. Add a check for an address that does not exist and wait for the alert.
3. Delete that check again.

## 6. Tell your team (5 minutes)

- Put the new tool in your notes on what to do when a site is down.
- Replace old Freshping links and status pages. The free plan has one status page.
- Add "create a check" to the steps for a new site.

## Common mistakes

- Starting with every small page and not the ones that earn money.
- Sending every alert to everyone.
- Never testing an alert.

## Start here

Indie gives you 100 monitors, checked every minute. It is free for 7 days, then $4 a month.

[Try Indie free for 7 days](https://app.exit1.dev/billing?tab=plans&plan=indie&ref=blog&ref_c=blog_freshping_checklist)

## FAQ

### When did Freshping close?

Free accounts were disabled on 6 March 2026. A paid plan renewed before that date runs until its term ends. Both are in Freshworks' own [FAQ](https://support.freshping.io/support/solutions/articles/50000011808).

### Does Freshworks name a replacement?

No. Its FAQ only tells you to look at other monitoring services.

### How long does the move take?

About an hour if you start with the sites that matter most.

### Is there a free plan like Freshping's?

exit1.dev Free has 50 monitors, checked every 5 minutes, and one status page. Freshping's free plan gave up to five status pages.

## Read next

[exit1.dev vs UptimeRobot: Migration Checklist](/blog/exit1-vs-uptimerobot-migration-checklist), [Free vs Paid Website Monitoring](/blog/free-uptime-monitor-vs-paid), [Incident Postmortem Templates](/blog/incident-postmortem-templates-with-exit1)
