---
title: "How to Monitor Static Sites on Netlify, GitHub Pages, Gatsby, Hugo, and Cloudflare Pages With a Free Uptime Monitor"
seoTitle: "Monitor Jamstack & GitHub Pages Uptime, Agentless"
author: "Morten Pradsgaard"
date: "2025-12-02"
updated: "2027-01-02"
category: "monitoring"
excerpt: "Static sites still fail. Here’s the pragmatic, free uptime monitor recipe that keeps Jamstack builds honest across Netlify, Gatsby, Hugo, and Cloudflare Pages."
readTime: "11 min read"
metaDescription: "Free agentless uptime monitoring for Jamstack static sites on Netlify, GitHub Pages, Gatsby, Hugo, and Cloudflare Pages. Covers probes, build endpoints, SSL, status pages, and alerting."
---

# How to Monitor Static Sites on Netlify, Gatsby, Hugo, and Cloudflare Pages With a Free Uptime Monitor

Static hosting is sold as “set it and forget it.” Reality: CDNs cache the wrong thing, deploy hooks choke, DNS propagation drifts, and you end up debugging a 404 behind a shiny status page. You need a free uptime monitor that mirrors how Jamstack actually fails, not a checkbox ping that fires once an hour.

## Map every surface your visitors touch

Start with a coverage map. If a user can hit it, you monitor it. Track the apex, `www`, and any vanity or campaign domains with the **Free Website Monitor** so a lazy DNS change doesn’t silently break the funnel. Point probes at the primary HTML route plus a critical asset (CSS or hero image) to detect half-baked deploys that return `200` but ship broken bundles. Deploying globally? Exit1.dev checks from Frankfurt, or from Boston on Nano and Pro, so it shows the edge near those cities. For São Paulo or Singapore, use your CDN’s own analytics.

Pair the uptime checks with an SSL monitor and the [free SSL checklist](/blog/free-ssl-certificate-monitoring). Static sites die just as easily from an expired cert as from a bad build. Treat cert expiry as downtime. To your visitors it is.

## Netlify-specific guardrails that save launches

Netlify’s pipeline is fast until it isn’t. Keep a check every minute (Indie, $4 a month, or every 5 minutes on Free) with a response time limit; slow edge middleware can surface as a random `500`. Add a **Redirect** check on your redirects, so you hear about it when one points to the wrong place. Ship alerts to the front-end crew via the [free uptime monitor Slack integration](/blog/free-uptime-monitor-slack-integration). Marketing should never be the first to spot a broken landing page.

## Gatsby and Hugo: don’t trust the happy path

Preview builds love to rot. Monitor previews just like production or you’ll publish bad bundles next week. Put `src="http://` under **Must not contain**, because static generators make it too easy to sneak in plain HTTP assets. After each deploy, look at the response time of the check on your home page. Combine that data with the [real-time vs 5-minute monitoring](/blog/real-time-vs-5-minute-monitoring) guidance to avoid chasing noise while still catching real slowdowns.

## Cloudflare Pages and edge hosts

Edge functions are fantastic until cold starts slap you. Add a check with a response time limit, so a slow answer alerts you. It only reaches, and only warms, the edge near Frankfurt or Boston. Our checks run from outside Cloudflare’s network, so they can show routing loops and DNSSEC misfires too. Pipe failures to your warehouse with the [API (every plan) or the bulk CSV export (Pro)](/blog/exit1-logs-to-warehouse-csv-excel) so you can show stakeholders when the edge flinched.

## GitHub Pages specifics

GitHub Pages sometimes lags after a new commit, so the deploy "succeeding" tells you very little about what visitors are currently served. Monitor both your custom domain and the `*.github.io` address. If the custom domain fails while the github.io address works, look at DNS or the certificate first, not your build. GitHub may redirect the github.io address to your custom domain. If it does, a check on it only tells you that the redirect answers.

Use keyword validation to confirm the new Markdown actually reached production, and add monitors for the sitemap and RSS feed so search and syndication traffic don't quietly die while the homepage looks fine.

GitHub Pages also rides on GitHub's own infrastructure, so when your site misbehaves it's worth ruling out an upstream problem first. We track [github.com's live status and uptime](/status/github.com) independently, so you can tell a GitHub-wide incident apart from something in your own pipeline.

## Watch build endpoints, and staging too

If your builds have a status address that answers with JSON, add it as a monitor and assert on the payload. For a scheduled build, such as a GitHub Actions job, use a [heartbeat check](https://docs.exit1.dev/monitoring/heartbeats): the job calls us when it is done, and you get an alert when the call does not come.

Monitoring staging costs nothing extra as long as you have monitors left. Add monitors for preview URLs at slower intervals and keep them clearly labelled. Environment drift shows up before promotion rather than after.

## Publish the truth with a status page

A status page is your public memory. Reuse the [free uptime monitor checklist](/blog/free-uptime-monitor-checklist) to make sure every probe shows up with honest history. Add a “last deploy hash” to the footer so you can connect downtime to a commit without playing detective. The goal is boring transparency: when something breaks, you already know which lever to pull.

## The lean Jamstack monitoring stack

1. **HTTP checks** on the main route and one critical asset per domain.
2. **SSL monitor** so renewal day is uneventful.
3. **DNS checks** on apex and CNAMEs (from Indie).
4. **1-minute checks** (Indie, $4/month) on the pages that matter. Free checks every five minutes.
5. **Slack and email alerts** wired to a real rotation, not an abandoned inbox.

Static sites are supposed to be the simple part of your architecture. Make the monitoring just as disciplined: cheap, steady, and brutally clear. That’s how you keep the Jamstack promise without pretending CDN magic makes you invincible.
