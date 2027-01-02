---
title: "GDPR and Free Website Monitoring: Where Your Data Goes"
author: "Morten Pradsgaard"
date: "2025-01-10"
updated: "2027-01-02"
category: "monitoring"
excerpt: "What a website monitor stores about you, where exit1.dev keeps it and for how long, who processes it, and what to ask any monitoring tool."
readTime: "6 min read"
metaDescription: "GDPR and website monitoring in plain facts: what exit1.dev stores, where, for how long and who processes it, plus the questions to ask any monitoring tool."
---

# GDPR and Free Website Monitoring: Where Your Data Goes

An uptime monitor asks your server for a page and writes down what came back. It does not need to know who your visitors are. But the company behind it still stores data about you, and sometimes more than you expect.

**Bottom line:** no monitoring tool can make you GDPR compliant, and a badge on a website proves little. What helps is plain answers: what is stored, where, for how long, and by whom. Here are ours, and the questions to ask anyone else.

This is practical information, not legal advice.

## What GDPR Means for Monitoring

Four ideas matter most here:

- **Data minimization**: collect only what you need to detect downtime.
- **Location**: know in which country your data is stored. Data that leaves the EU needs a legal basis for the transfer.
- **Time limits**: know when it is deleted.
- **Rights**: people can ask to see their data and to have it deleted, so you must know where it is.

## What exit1.dev Stores

**About your website.** The address, the status code, the response times, the error message and details about the server, such as its IP address. If you use a content rule and it fails, we also keep a short sample of the response, so you can see why. That sample can hold whatever your page or API returned, so do not point a content rule at an address that returns personal data.

**In your settings.** Any request headers and request body you add to a check. Use a key with few rights, and never put personal data in there.

**About you.** Your name and email, the addresses, phone numbers and chat accounts that get alerts, your team members, where you signed up from, and how you use the app.

**About your visitors.** Nothing from a check. It runs from our server to yours. It adds no script and no cookie to your site, and it does not see who visits. A status badge is different: if you put one on your page, we store the IP address and browser of whoever loads it, and the page it was on.

Our own website and app are another matter. Both use cookies, Google Analytics and Microsoft Clarity, and the website also uses the Meta Pixel. That includes status pages on our address. Status pages on your own domain (Pro) load no analytics. More is in our [privacy policy](/privacy).

## Where It Is Stored

| Data | Where |
|------|-------|
| Monitors, alert settings and account settings | Europe (Google Firestore) |
| Check history, daily uptime totals, badge views and your sign-up answers | United States (Google BigQuery) |
| The checks themselves | Frankfurt, Germany, or Boston, US |

Some of the companies listed further down are in the United States, so what they handle for us, such as your sign-in, can be processed there too.

Checks run from Frankfurt by default. When one fails, our server in Boston tests the same address before you get an alert. You can switch that second test off for each check.

**If your policy says everything must stay in the EU, exit1.dev does not fit today.** Know that before you choose.

## How Long We Keep It

Old check history is deleted by itself every night. The limit depends on your plan:

| Plan | Check history |
|------|---------------|
| Free | 60 days |
| Indie | 90 days |
| Nano | 1 year |
| Pro | 3 years |

Daily uptime totals, which hold no content from your site, are stored for up to three years on every plan. Views of your status badges are kept for 90 days.

You can delete your whole account at any time, on your Profile page or by writing to [connect@exit1.dev](mailto:connect@exit1.dev). Your sign-in, account data, monitors, alert settings, status pages and your contact in our mail tools go at once. Check history and everything else in BigQuery goes within 30 days. We keep receipts and payment records, mails you wrote to us, and a list of addresses that bounced, complained or opted out. Data already at Google Analytics, Microsoft Clarity and Meta is not deleted by this.

Deleting one monitor is different. Its history stays until it reaches the limit above. There is no button or API call that deletes it earlier, so write to us if you need that.

## Who Processes It

We do not sell your data. These companies help us run the service:

- **Google Cloud and Firebase**: databases and backend.
- **Hostinger**: the two servers that run the checks and send alerts.
- **Clerk**: sign-in and billing, with Stripe for the payments.
- **Day3 and Resend**: email. Day3 is our own product.
- **Twilio and Meta (WhatsApp)**: SMS and WhatsApp alerts, if you use them (Pro).
- **ipwho.is**: finding where a monitored server is. It gets that server's IP address.
- **Vercel and Cloudflare**: our website, and status pages on your own domain.
- **Google Analytics, Microsoft Clarity and Meta**: statistics and ads, as described above.

If you send alerts to Slack, Discord, Teams, PagerDuty or another tool, that company gets the alert too.

We have not published a data processing agreement. If your company needs one, write to us before you sign up.

## Set It Up With Little Personal Data

1. **Use a shared address for alerts**, such as `alerts@yourcompany.com`, and not each person's own mail.
2. **Watch public pages and health addresses.** Keep names, emails and customer numbers out of the address itself.
3. **Keep content rules on pages without personal data.**
4. **Give API keys an expiry** and only the scopes they need.
5. **Show only what customers need** on a public status page. Check names are visible there.
6. **Check your alert channels.** Slack and the others keep messages by their own rules.

Then write it down. Add monitoring to your record of processing activities: which addresses, which data, which suppliers, how long, and how it is deleted. A full impact assessment (DPIA) is for processing with a [likely high risk](https://gdpr-info.eu/art-35-gdpr/). Plain uptime checks rarely are, but that is your call to make.

## What to Ask Any Monitoring Tool

- In which country is the check history stored? And the account data?
- From which countries do the checks run?
- How long is history kept, and is it deleted or only hidden?
- Can I delete it earlier, and how?
- Does it store the content of my pages?
- Which other companies process the data? Is there a list?
- Is there a data processing agreement I can sign?
- Does the status page load trackers for my visitors?

Here is where to start with four well known options, as we read their pages on 1 January 2027:

| Tool | What they publish | Free plan |
|------|-------------------|-----------|
| **exit1.dev** | This page and our [privacy policy](/privacy). No published agreement | 50 monitors, 5-minute checks |
| [UptimeRobot](/compare/uptimerobot) | An agreement on request and a list of suppliers. We found no storage country in the [privacy policy](https://uptimerobot.com/privacy/) | 50 monitors, 5-minute checks |
| [StatusCake](/compare/statuscake) | Personal data mainly in the United Kingdom, and an [agreement with a supplier list](https://www.statuscake.com/gdpr-statuscake-data-processing-agreement/) | 10 monitors, 5-minute checks |
| [Pingdom](/compare/pingdom) | A [data processing addendum](https://www.solarwinds.com/legal/legal-documents/customer-data-processing-addendum) from its owner SolarWinds | No free plan, trial only |

You can also run your own script on your own server. Then the data stays where you put it, and keeping it running is your job.

## Final Take

Pick a tool that gives you straight answers, and check them against what your company needs. If check history in the US is fine for you, the free plan at exit1.dev gives you 50 monitors with 5-minute checks, SSL expiry alerts, one webhook and one status page. If it is not, pick a tool that stores everything in the EU.

---

## FAQs

### Do I need a cookie banner for uptime monitoring?
Not because of the checks. They run from server to server and put nothing in your visitors' browsers. A monitoring script that you add to your page is a different thing.

### How fast can I delete monitoring data?
Delete your account, and the history is gone within 30 days. You can also delete a single monitor at once, but its history is deleted by itself when your plan's limit is reached: 60 days on Free, 90 on Indie, a year on Nano and three years on Pro. To have it deleted earlier, write to connect@exit1.dev.

### Is all exit1.dev data stored in the EU?
No. Your monitors and settings are stored in Europe. Check history is stored in the United States, and some of our suppliers are there too.

### What can I show if somebody asks for evidence?
Your own record of processing, the storage and time limits on this page, and your uptime logs. You can save up to 10,000 log rows at a time as CSV, or read them over the API, on every plan.


## Recommended Free Monitoring Resources

- [Free Uptime Monitor Checklist](/blog/free-uptime-monitor-checklist): what to look for in a free uptime monitor.
- [Best Free Uptime Monitoring Tools (2026)](/blog/best-free-uptime-monitoring-tools): free plans compared, and when to upgrade.
- [Free Website Monitoring for Developers](/blog/free-website-monitoring-for-developers): checks, heartbeats and webhooks from code.
