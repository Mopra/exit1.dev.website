---
title: "Multi-Region Performance: What One Check Region Can and Cannot Tell You"
author: "Morten Pradsgaard"
category: "monitoring"
excerpt: "Exit1.dev checks from Frankfurt or Boston. Here is what that tells you about speed in other regions, what it does not, and how to fill the gap."
date: "2025-02-21"
updated: "2026-12-23"
metaDescription: "What uptime checks from Frankfurt or Boston can tell you about multi-region performance, what they cannot, and how to cover the regions you serve."
---

# Multi-Region Performance: What One Check Region Can and Cannot Tell You

Latency kills conversions. If you only look from one place, you miss what happens elsewhere. So know where your monitor stands before you trust its numbers.

Exit1.dev has two check regions: Frankfurt in Germany and Boston in the US. Each check runs from one of them. When a check fails, the other region tests the same address before you are alerted.

## Why the region matters

- CDNs misbehave in specific regions.
- Cloud regions drift in performance.
- DNS routing can send users to the wrong edge.
- A server in Singapore will always look slower from Frankfurt than from Tokyo.

## Setting the region

1. Add your monitor in exit1.dev.
2. Open its settings. Checks run from Frankfurt by default.
3. On Nano ($9/month) and Pro, choose Boston if most of your users are in North America.
4. Set the interval: 5 minutes on Free, 1 minute on Indie, 30 seconds on Nano, 15 seconds on Pro.

## Reading the numbers

A check always runs from the same place, so the trend is what counts. If response time doubles and nothing moved, something changed on your side or on the path to you.

When a check fails, the log shows which region ran it and what the other region saw. If only one of them failed, look at the network. If both failed, look at your server.

## What this will not show you

- Response times side by side from many countries.
- An outage that only hits users in Asia, Africa, Australia or South America.
- Speed as your visitors feel it, on their own phones and networks.

Your CDN's analytics and real user monitoring cover those. If you need the same address tested from many countries at once, pick a tool with more locations.

## Acting on it

- Tune CDN caching or edge rules where your CDN reports slow regions.
- Check DNS and traffic steering when Frankfurt and Boston disagree.
- Add origin capacity where latency spikes.

## FAQs

### Does confirmation from the second region cost extra?

No. It is on by default on every plan, including Free.

### Can I choose the region per monitor?

Yes, on Nano and Pro. You choose Frankfurt or Boston for each check. Free and Indie run from Frankfurt.

### Can one monitor run from both regions all the time?

No. A check has one home region. The other one is only asked when a check fails.

### Does this work with APIs too?

Yes. REST and GraphQL endpoints work the same way as websites.
