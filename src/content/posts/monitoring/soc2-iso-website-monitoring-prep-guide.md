---
title: "SOC 2 and ISO Prep with a Free Website Monitor"
author: "Morten Pradsgaard"
category: "monitoring"
excerpt: "Use exit1.dev for the uptime part of a SOC 2 or ISO audit: a written control, evidence you can show, and honest answers about plans and data."
date: "2025-02-15"
updated: "2027-01-02"
metaDescription: "Prepare the monitoring part of a SOC 2 or ISO audit with exit1.dev. How to write the control, collect uptime and alert evidence, and describe where data goes."
---

# SOC 2 and ISO Prep with a Free Website Monitor

Auditors don’t care how much you paid for your uptime tooling. They care that you collect evidence and enforce controls. exit1.dev can give you the uptime part of that evidence, without an enterprise invoice. The rest of the audit is still yours, and your auditor decides what is enough.

## What auditors look for

- Documented monitoring controls.
- Evidence of uptime tracking and alerting.
- Demonstrable response processes.
- Privacy considerations: which suppliers get which data.

exit1.dev helps with the first two. The third is your own work. For the fourth, see step 5.

## Step 1: Define the control

Write the control: “We monitor production websites and APIs with exit1.dev every {your interval: 5 minutes on Free, 1 minute on Indie}. Alerts fire to on-call via webhooks and email. Incidents are logged in {your system}.” Write the interval your checks really have. An auditor will compare the two.

## Step 2: Capture monitoring configuration

Take a screenshot of your monitor list, or get it with the API. CSV export of the list is part of Pro. Put monitors in a folder per system so auditors see coverage.

## Step 3: Prove alerting works

Open **Logs**. Each change of status shows if an alert was sent. Take a screenshot, and keep the alert mail or the message in Slack. The alert has the time, the address, the status and the error. Pair them with PagerDuty/Opsgenie incident IDs.

## Step 4: Show incident handling

Link downtime alerts to your incident tickets. exit1.dev timestamps everything, so lining up response timelines is trivial.

## Step 5: Describe where the data goes

List exit1.dev as a supplier, with these facts:

- Checks run from our servers in Frankfurt and Boston. They add no script to your site.
- Check settings are stored in Europe. Check history is stored in the United States.
- Our own website and app use Google Analytics and Microsoft Clarity. The website also uses the Meta Pixel. They see people who visit us, not the visitors on your site.

Read our [privacy policy](/privacy) before you hand it to an auditor. Keep customer data out of monitored addresses, request headers and bodies.

## Step 6: Archive reports

Save uptime figures and logs in your audit evidence repo before they run out. History is kept for 60 days on Free, 90 on Indie, a year on Nano and three years on Pro. On Free, do it every month. On any plan, the Logs page exports up to 10,000 rows of a check at a time, and the API gives you the same history. Pro also has one CSV export for all checks.

## Prove your SLA without hand-waving

If you promise "99.9% uptime", back it with real numbers rather than assertions. Publish monthly reports that show the **calculation method, the exclusion rules, and the incident notes**. Auditors and customers both distrust a bare percentage. Link each incident on your status page to a short postmortem; the point is to demonstrate you learned something, not just that you reset the pager. The [SLA monitoring tools guide](/blog/free-sla-monitoring-tools) covers the mechanics.

Write incident updates like you mean it: what broke, who fixed it, and how it gets prevented. Include the deploy hash or config change in the final update. That level of specificity is what turns monitoring output into audit evidence rather than a log file.

## GDPR and data residency

SOC 2 is about controls; GDPR adds a question about *where the data goes*.

- **Keep data minimal.** If you don't need payload bodies, don't collect them. Data you never stored is data you never have to explain, delete, or breach-notify about.
- **Document retention and deletion windows** inside your runbook, and check now and then that they hold.
- **Respect regional routing.** Probing EU endpoints from EU regions can matter when data residency is in scope. With exit1.dev, checks run from Frankfurt by default, but Boston tests the address again when a Frankfurt check fails. You can switch that off for each check. Check history is stored in the United States either way, so write that down.
- **Link your privacy stance from the status page** so compliance reviewers can see you've thought about it before they have to ask.

## Bonus: Automation

Use our API to dump monitor configs, uptime stats, and log entries straight into your GRC tooling. Schedule it monthly.

## FAQs

### Does exit1.dev sign Business Associate Agreements?

No, we do not have a standard BAA. Do not send health data to us in headers, request bodies or monitored responses.

### Can I limit who sees monitors?

Yes, on Pro. Invite people as viewers, who can only look, or editors, who can change monitors.

### How far back does the data go?

Sixty days on the free tier, 90 on Indie, a year on Nano, and three years on Pro. Many audits look back 6 to 12 months. On Free you can cover that if you save the data every month. Nano keeps a full year for you, and Pro covers an auditor who looks back further.

### Do you support custom reporting formats?

There are no custom formats in the app. Get the data with the API on any plan, or the bulk CSV export on Pro, and format it the way your auditor wants it.

