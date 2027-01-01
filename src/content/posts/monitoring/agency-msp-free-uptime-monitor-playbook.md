---
title: "Agency and MSP Playbook for Free Uptime Monitoring"
author: "Morten Pradsgaard"
category: "monitoring"
excerpt: "Run client uptime monitoring affordably. exit1.dev gives agencies and MSPs 50 free monitors with 5-minute checks, or 250 monitors with 30-second checks on the Nano plan ($9/month)."
date: "2025-02-17"
updated: "2027-01-02"
metaDescription: "Agencies and MSPs can start monitoring client sites free with exit1.dev (50 monitors, 5-min checks) or scale to 250 monitors with Nano ($9/month). Organize monitors, report uptime, and automate alerts."
---

# Agency and MSP Playbook for Free Uptime Monitoring

Billing clients for uptime and then paying another vendor for “premium” monitoring is backwards. exit1.dev lets agencies and MSPs get started with 50 free monitors (5-minute checks) and scale to 250 monitors with 30-second checks on the Nano plan for just $9/month. Here’s how to run it like a pro.

## Step 1: One folder per client

Create monitors for each client’s sites and APIs. Give each client a folder (e.g., `Clients/Acme`, `Clients/Zenith`). Pick that client’s checks on the Logs page, and you can share the export without redacting other clients’ data.

## Step 2: Standardize the monitor set

For every new client:

- Homepage and key landing pages.
- Checkout, booking, or lead forms.
- API endpoints that power mobile apps.
- SSL expiry.
- Cron or worker heartbeats if you manage backend jobs.

Build a template checklist and clone it per client. The Nano plan ($9/month) gives you 250 monitors so you don’t have to ration coverage.

## Step 3: Route alerts by responsibility

Keep marketing alerts lightweight (email, Slack). Push production outages to PagerDuty from the Integrations page. You choose which monitors each webhook or integration listens to. They share one limit: 1 on Free, 3 on Indie, 10 on Nano and 100 on Pro.

## Step 4: Share proof of reliability

Copy the uptime figures from Reports into your client reports each month. On Pro, client reports with your branding do it for you. Include incident notes from your ticketing system. Clients like to see that you caught an issue early.

## Step 5: Automate onboarding

Use the exit1.dev API to spin up monitors when you sign a new client. Feed the monitor IDs back into your CRM or project tracker so everyone knows coverage is live.

## Step 6: Monetize the value

You’re providing 24/7 coverage. Bake it into your retainers. The tool costs little: free for small setups, $9/month for 250 monitors. Most of what you charge for it stays with you.

## Extra benefits

- An uptime check needs only a web address and adds no script to the client’s site, so you rarely have to share client personal data with us. Check history is stored in the US, so tell clients who ask.
- 60 days of retained history on Free, a full year on Nano, makes client audits and postmortems painless.
- A failed check is tested again from a second region (Frankfurt or Boston), so a network blip in one place does not page you.

## FAQs

### Can I give clients access?

Yes. Give each client a status page with only their own monitors: Free has 1, Nano 5 and Pro 50. Read-only users are part of Pro, up to 10, and they see the whole account. Keep those for your own team.

### How do I handle hundreds of monitors?

Use folders, sensible naming, and the API. In the app you can select many checks and change interval, retries, status codes and folder in one go.

### Do you throttle API usage?

Yes. Free allows 5 requests per minute and 500 per day for each key. The limits rise with the plan, up to 60 per minute and 5,000 per day on Pro. The full table is in the [API docs](https://docs.exit1.dev/api-reference/rate-limits).

### What about white-labeling?

Status pages take your branding from Indie ($4/month). On Pro, client reports carry your branding too. Or export the data and put it in your own decks.

