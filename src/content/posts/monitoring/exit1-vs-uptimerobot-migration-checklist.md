---
title: "exit1.dev vs UptimeRobot: Migration Checklist"
author: "Morten Pradsgaard"
category: "monitoring"
excerpt: "How to move your monitors from UptimeRobot to exit1.dev, step by step: import with a read-only API key, set up alerts, test, and see what does not come along."
date: "2025-02-12"
updated: "2027-01-02"
metaDescription: "Move from UptimeRobot to exit1.dev with this checklist: import your monitors with a read-only key, set up alerts and test. 100 monitors every minute cost $4 a month."
---

# exit1.dev vs UptimeRobot: Migration Checklist

Both free plans have 50 monitors and 5 minute checks. The difference is what a paid plan costs and what each check can do.

In the US, UptimeRobot's Solo plan with 50 monitors was listed at $28 a month on 7 December 2026. exit1.dev Indie is $4 a month for 100 monitors. Both check every minute.

> **Still deciding?** The [UptimeRobot alternative comparison](/compare/uptimerobot) puts both free plans and both paid plans side by side, and says where UptimeRobot is the better pick.

## 1. Pick the plan that fits

Count the monitors you still need, then pick a plan:

| Monitors | Plan | Checked every | Price per month |
|----------|------|---------------|-----------------|
| Up to 50 | Free | 5 minutes | $0 |
| Up to 100 | Indie | 1 minute | $4 |
| Up to 250 | Nano | 30 seconds | $9 |
| Up to 1,000 | Pro | 15 seconds | $24 |

## 2. Import your monitors

You don't have to type them in again. Website, ping, port and UDP monitors: paste your UptimeRobot sheet when you sign up, with the row of column titles. To bring keyword and API monitors too, and how often each one runs, use a key. The short version is on [Move from UptimeRobot](/switch/uptimerobot).

1. In UptimeRobot, open **Integrations** and create the read-only API key.
2. In exit1.dev, open **Checks**, then **Bulk Import**, then **From UptimeRobot**, and paste the key.
3. You see your monitors in a list. Choose the ones you want and import them.

Website, keyword, API, ping, port and UDP monitors come over with their name, address and check interval, or the fastest interval your plan allows. Your key goes from your browser straight to UptimeRobot, and we never store it.

Before you import, the list shows what does not come along. That is keyword rules, heartbeat and DNS monitors, history, alert contacts, tags, status pages and maintenance windows. A monitor with settings we can't read stays behind, with the reason.

You can add 500 checks a day. Did you fill in UptimeRobot's own CSV template? Bulk Import reads that too, under **CSV Upload**.

**Stuck?** Write to [connect@exit1.dev](mailto:connect@exit1.dev) and we move the monitors for you.

Then sort the checks into folders, for example one per client.

## 3. Recreate the rules that matter

These you set again by hand:

- **Keyword rules.** Open the check and add the text that must be on the page.
- **Heartbeat monitors.** Each job needs a new address from us. See [Heartbeat Checks](https://docs.exit1.dev/monitoring/heartbeats).
- **Faster checks.** 5 minute checks are free. 1 minute checks start on Indie, $4 a month.
- **SSL expiry.** Nothing to do. It is on for every HTTPS check, on every plan.

## 4. Set up the alerts

UptimeRobot Free has no Slack, Teams or webhooks. Our free plan has one webhook, and it can go to Slack, Teams, Discord or an address of your own. Indie has 3, Nano 10 and Pro 100.

- Open **Emails**, add your address and keep the filter on **All checks**.
- Open **Webhooks** for Slack, Teams, Discord or your own address.
- Open **Integrations** for PagerDuty, Pushover, Telegram or Opsgenie (which closes on 15 December 2027). Webhooks and integrations share one limit.
- For your own webhook, set a signing secret if you want to verify that a call came from us.

UptimeRobot has voice calls and we do not. SMS is on Pro only.

## 5. Keep the history you need

History does not come along. Save what you need from UptimeRobot before you close the account. exit1.dev keeps 60 days on Free, 90 days on Indie, one year on Nano and three years on Pro.

## 6. Test before you switch off

1. Press **Test Email** on the Emails page, and **Test webhook** in the menu of each webhook.
2. Add a check for an address that does not exist. Wait for the alert, then delete the check.
3. Run both tools for a few days.
4. Pause UptimeRobot, and update the notes your team uses.

## Start here

Indie gives you 100 monitors, checked every minute. It is free for 7 days, then $4 a month.

[Try Indie free for 7 days](https://app.exit1.dev/billing?tab=plans&plan=indie&ref=blog&ref_c=blog_uptimerobot_move)

## FAQs

### Can I create monitors from code?

Yes. The [REST API](https://docs.exit1.dev/api-reference/create-check) creates one check per call, on every plan. An API key can create 1 check a minute on Free and 2 a minute on paid plans, up to 100 a day. Use Bulk Import for a long list.

### Are webhooks signed?

Yes, if you set a signing secret. Each call then has an HMAC signature in the `X-Exit1-Signature` header.

### How do I compare downtime after moving?

Keep the last month from UptimeRobot, and let both tools run side by side for a while. exit1.dev can export the logs of a check as CSV on every plan, up to 10,000 rows at a time, and all checks at once on Pro.

### Where does exit1.dev check from?

From Frankfurt, or from Boston on Nano and Pro. When a check fails, the other place tests it too before you get an alert.

### Is exit1.dev cheaper for everyone?

No. If the free plan is enough for you, both cost nothing and both have 50 monitors. The gap is on the paid plans.

## Sources

UptimeRobot's plans are from [uptimerobot.com/pricing](https://uptimerobot.com/pricing/), read on 23 December 2026. Visitors from the EU see euros there. The US price is from an [archived copy of 7 December 2026](https://web.archive.org/web/20261207203426/https://uptimerobot.com/pricing/). Our own prices are on the [pricing page](/pricing).
