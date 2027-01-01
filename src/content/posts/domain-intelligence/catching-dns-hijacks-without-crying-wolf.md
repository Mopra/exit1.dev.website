---
title: "Catching DNS Hijacks Without Crying Wolf"
author: "Morten Pradsgaard"
category: "domain-intelligence"
excerpt: "Most uptime monitors check whether a site responds. Fewer check whether the site responding is actually yours. Here's the simple way we watch DNS records, and how to keep the alerts worth reading."
date: "2026-04-12"
updated: "2027-01-02"
metaDescription: "How to monitor DNS records for hijacks and mistakes: store a baseline, compare on every check, send one alert that names what changed."
---

# Catching DNS Hijacks Without Crying Wolf

Most uptime monitors check whether a site responds. Fewer check whether the site responding is actually *your* site.

DNS is one of the easier ways to lose a domain. A registrar account gets phished, records get rewritten, traffic flows somewhere you didn't authorize. And your HTTP monitor is perfectly happy because, hey, it got a 200 OK. From something. Somewhere.

We wanted to catch that. But DNS can also be noisy. Load balancers rotate IPs. CDNs shuffle edges. Resolvers time out. If every hiccup looked like an attack, we'd become the boy who cried DNS, and customers would mute us within a week.

The solution is a pattern that feels obvious once you see it: **store a baseline, compare on every check, and send one alert per change.**

## How it works

The first check stores a baseline: a snapshot of the record types you picked. You can watch A, AAAA, CNAME, MX, TXT, NS and SOA. That first check is silent.

Every later check compares the current records with the baseline.

If nothing changed, we move on.

If something *did* change, three things happen:

1. We send one alert that names the record type, the old values and the new values.
2. The new values become the baseline.
3. The check stays up.

So one change gives one alert, not the same alert again on every check. If the records change back, that is a new change, and you get a second alert.

## Why the check stays up

A record change is an event, not an outage. Your DNS still answers. It just answers something else, and only you know if that was the plan.

That means you should not wait for the check to go down after a hijack. It won't. **The change alert is the signal.** If you get one and nobody on your team touched DNS, treat it as real until you know better.

The check does go down when the domain stops existing in DNS (NXDOMAIN). That is an outage, and it alerts like one.

## What we do about the noise

Two things are filtered out:

- **Timeouts.** A query that times out is ignored, never read as a missing record.
- **Order.** DNS servers often return the same records in a different order. We sort them before we compare, so a shuffle is not a change.

Everything else alerts. We don't guess which changes are legitimate, because a hijack can look exactly like a planned migration.

That leaves one job for you: pick records that should hold still.

- **Good to watch:** NS, MX, TXT and CNAME. They rarely change, and a surprise there matters.
- **Be careful with A and AAAA.** If the name sits behind a load balancer or CDN that rotates IPs, every rotation is a change, and you get an alert for each one. Leave them out on those names.
- **SOA** holds a serial number that many DNS providers bump on every edit to the zone. Watch it only if you want to hear about every edit.

## How fast you hear about it

A DNS hijack is the kind of thing you want to know about within minutes, not hours. We check every minute on Pro and every 5 minutes on Indie and Nano. DNS checks are not part of the Free plan.

We ask public resolvers (8.8.8.8 and 1.1.1.1), so we see a change once they do. If they still hold the old record in cache, the alert comes after that record's TTL runs out.

Alerts go out by email and webhook, so they can land in Slack, Discord or wherever your team looks. For a webhook, pick the DNS change events when you set it up.

One gap to know about: if your DNS servers answer with an error such as SERVFAIL, the check shows as degraded, but no alert goes out. Keep an uptime check on the site next to it. For a webhook, pick the DNS change events when you set it up.

One gap to know about: if your DNS servers answer with an error such as SERVFAIL, the check shows as degraded, but no alert goes out. Keep an uptime check on the site next to it.

## What we like about it

This works without any machine learning, any anomaly detection, any "AI." It's a snapshot and a comparison. The logic fits on a postcard.

And yet it catches a class of attack that a plain HTTP check misses. An uptime check asks if your site is *up*. This asks if your DNS is still *yours*. Those are different questions, and when a registrar attack happens, the first one can keep returning yes while the answer to the second has already become no.

If you're building a monitor, or just thinking about your own infrastructure, add this pattern somewhere. It costs almost nothing, and it catches something an HTTP check cannot see.

## Recommended Tools & Reading

- [Free Nameserver Lookup](/tools/nameserver-lookup): Check a domain's current NS records and DNS provider
- [Free DNS Lookup Tool](/tools/dns-checker): The 8 main record types, plus SPF, DMARC, and CAA
- [Domain Hijacking Detection](/blog/domain-hijacking-detection-unauthorized-changes): The signals that indicate a takeover
- [DNS Provider Concentration Risk](/blog/dns-provider-concentration-risk): Why one provider is a single point of failure
