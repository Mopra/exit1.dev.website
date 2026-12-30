---
title: "Free SSL Certificate Expiry Monitoring: 4 Ways to Get Alerts"
seoTitle: "Free SSL Certificate Expiry Monitoring: 4 Ways"
author: "Morten Pradsgaard"
date: "2025-02-03"
updated: "2026-12-23"
category: "monitoring"
excerpt: "Four free ways to monitor SSL certificate expiration, from a one-line script to a hosted monitor, what each one misses, and why it matters more in 2027."
readTime: "5 min read"
metaDescription: "Monitor SSL certificate expiration for free: a one-line openssl script, a certificate service or a hosted monitor with email alerts. What each one misses."
---

# Free SSL Certificate Expiry Monitoring: 4 Ways to Get Alerts

You can monitor SSL certificate expiry for free in four ways: look it up by hand, run a small script, use a certificate service, or add the site to an uptime monitor that also reads the certificate. This page shows how each one works and what it misses.

I make exit1.dev, which is one of the options in number 4. The other three don't need us.

| Way | Good for | What it misses |
|-----|----------|----------------|
| 1. Look it up | One site, right now | Tomorrow |
| 2. A script | Servers behind a firewall | The machine it runs on, if that stops |
| 3. A certificate service | Many certificates, no uptime | Whether the site itself is up |
| 4. An uptime monitor | Public sites you need to keep online | Servers it can't reach from the internet |

## 1. Look it up by hand

Put the address in the [SSL checker](/tools/ssl-checker). You see the expiry date, the issuer and the chain. In a browser, click the icon left of the address and open the certificate.

This is fine for one site today. It is not monitoring, because you have to remember to do it again.

## 2. Run a script

This line prints the expiry date and fails when fewer than 14 days are left (1209600 seconds):

```bash
echo | openssl s_client -servername example.com -connect example.com:443 2>/dev/null \
  | openssl x509 -noout -enddate -checkend 1209600
```

Run it once a day from cron and send yourself a mail when it fails:

```bash
0 8 * * * /usr/local/bin/check-cert.sh example.com || echo "example.com: certificate expires soon" | mail -s "SSL expiry" you@example.com
```

Here `check-cert.sh` holds the first command, with `$1` in place of `example.com`.

It costs nothing and works for internal servers. The weak spot is silence: if cron stops, or the server can't send mail, you hear nothing and think all is well. A [heartbeat check](https://docs.exit1.dev/monitoring/heartbeats) on the script covers that.

## 3. Use a certificate service

Let's Encrypt sent expiry emails until 4 June 2025 and then [ended the service](https://letsencrypt.org/2025/06/26/expiration-notification-service-has-ended). They point people to Red Sift Certificates Lite, which they describe as free for up to 250 certificates.

Pick this kind of tool if certificates are all you need to watch.

## 4. Add the site to an uptime monitor

An uptime monitor already opens your site every few minutes, so it can read the certificate as well. At exit1.dev it is on for every HTTPS check, on every plan:

- You get an alert **30, 14, 7, 3 and 1 day** before the certificate expires.
- You get an SSL error alert if it expires.
- A broken chain or a wrong domain takes the check down, so you get a down alert.
- Renewing the certificate stops the reminders.
- The same check tells you when the site goes down for any other reason.

To set it up:

1. [Create a free account](https://app.exit1.dev/sign-up?ref=blog&ref_c=blog_ssl_monitoring). No credit card.
2. Add the https address of each site. Do you have many? Paste the list in **Bulk Import**.
3. Open **Emails**, add your address and press **Test Email**. SSL warnings and errors are on from the start.

The free plan has 50 monitors. It can also alert you through one webhook, which can go to Slack, Discord or Microsoft Teams. 100 monitors cost $4 a month. See [SSL certificate expiry monitoring](/ssl-monitoring) for the rest.

It can't see servers that are closed to the internet. Use the script for those.

## Why automatic renewal is not enough

Most certificates renew by themselves today. When that breaks, it breaks quietly:

- **The challenge fails.** Someone moved the DNS record, or a firewall rule blocks the check.
- **The renewal works, but the web server still serves the old file.** It was never reloaded.
- **One host is forgotten.** The main site is renewed, and `api` or `shop` is not.

So watch the certificate your visitors get, not the log of the tool that renews it.

## Certificates expire more often from 2027

The CA/Browser Forum, which sets the rules for public certificates, is [cutting the longest allowed lifetime](https://www.digicert.com/blog/tls-certificate-lifetimes-will-officially-reduce-to-47-days):

| Issued from | Longest lifetime |
|-------------|------------------|
| 15 March 2026 | 200 days |
| 15 March 2027 | 100 days |
| 15 March 2029 | 47 days |

Let's Encrypt [moves faster](https://letsencrypt.org/2025/12/02/from-90-to-45): from 90 to 64 days by default on 10 February 2027, and to 45 days on 16 February 2028.

Do you renew on a fixed schedule, for example every 60 days? With a 64 day certificate that leaves 4 days to fix a failure. Let your ACME client decide when to renew.

## Which reminder should make you act?

- **30 days:** nothing to do yet if renewal is automatic. With a 64 or 45 day certificate this one can come before the normal renewal.
- **14 days:** look at it. Automatic renewal should have run by now.
- **7 days or less:** renew by hand today.

## FAQ

### Is SSL monitoring free at exit1.dev?

Yes. It is part of the free plan: 50 monitors, checked every 5 minutes, with email alerts and no credit card.

### Can I get SSL expiry alerts in Slack and by email?

Yes. Email is on every plan. The free plan has one webhook, which can go to Slack, Discord or Microsoft Teams.

### Does it work with Let's Encrypt and wildcard certificates?

Yes. We read the certificate your site sends, whoever issued it. Add each hostname you want watched, because each server can serve a different certificate.

### What if I use a self-signed certificate on purpose?

Turn on **Ignore SSL errors** for that check. It then stays up as long as the server answers, and SSL alerts are off for it. You then hear nothing about an expired certificate, a broken chain or a wrong domain.

## Read next

- [How to check an SSL certificate](/blog/how-to-check-ssl-certificate)
- [SSL certificate errors explained](/blog/ssl-certificate-errors-explained)
- [Domain expiry checker](/tools/domain-expiration-checker), for the other date that takes a site down
