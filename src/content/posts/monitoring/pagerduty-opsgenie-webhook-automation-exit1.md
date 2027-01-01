---
title: "Automating PagerDuty and Opsgenie with exit1.dev Webhooks"
author: "Morten Pradsgaard"
category: "monitoring"
excerpt: "Wire exit1.dev into PagerDuty and Opsgenie with webhooks. Free uptime monitoring, serious on-call automation."
date: "2025-02-14"
updated: "2027-01-02"
metaDescription: "Use exit1.dev's free uptime monitor to trigger PagerDuty and Opsgenie workflows. Learn how to set up each webhook, suppress noise, and automate incident response."
---

# Automating PagerDuty and Opsgenie with exit1.dev Webhooks

If an uptime monitor can’t trigger your incident platform, it’s a toy. exit1.dev ships webhook alerts in the free tier, with one webhook in total. PagerDuty and Opsgenie are built in, so there is no JSON to write. Here’s how to integrate with PagerDuty and Opsgenie without duct tape.

## Why webhooks matter

Email alerts are fine for awareness. On-call teams need automation:

- Trigger incidents instantly.
- Route based on service.
- Auto-resolve when things recover.

exit1.dev webhooks send each tool the format it expects, with none of the paywall games.

## PagerDuty integration

### 1. Get a routing key

In PagerDuty, add an Events API v2 integration to your service and copy its routing key (also called integration key).

### 2. Add the webhook in exit1.dev

Open **Webhooks**, click **Add Webhook** and set **Platform** to **PagerDuty**. Put your routing key at the end of the endpoint URL:

```
https://events.pagerduty.com/v2/enqueue?routing_key=YOUR_ROUTING_KEY
```

Pick your events. Take both down and up, so incidents can close again.

### 3. What we send

We build the PagerDuty event for you. When a check goes down, PagerDuty gets this, plus a link, the response time and the IP address when we have them:

```json
{
  "routing_key": "YOUR_ROUTING_KEY",
  "event_action": "trigger",
  "dedup_key": "the same for down and up",
  "payload": {
    "summary": "Production API is DOWN",
    "severity": "critical",
    "source": "https://api.example.com/health",
    "timestamp": "2026-12-30T09:43:00.000Z",
    "custom_details": {
      "url": "https://api.example.com/health",
      "previous_status": "online",
      "check_type": "rest_endpoint",
      "status_code": "HTTP 503",
      "error": "HTTP 503: Service Unavailable"
    }
  }
}
```

### 4. Incidents close by themselves

When the check is up again, we send `resolve` with the same `dedup_key`. PagerDuty closes the incident. You have nothing to map.

## Opsgenie integration

Opsgenie shuts down on 15 December 2027. If you use it for heartbeats, see [how to move your Opsgenie heartbeats](/blog/opsgenie-heartbeat-alternative).

Opsgenie works almost the same way.

- Create an API key scoped to the team handling uptime.
- In exit1.dev, add a webhook with **Platform** set to **Opsgenie** and the URL `https://api.opsgenie.com/v2/alerts`. In the EU it is `https://api.eu.opsgenie.com/v2/alerts`.
- Under **Advanced**, put this in **Custom headers**: `{"Authorization": "GenieKey YOUR_KEY"}`. The field takes JSON.
- Alerts carry the tags `exit1`, `uptime` and `down`. Use them for routing rules in Opsgenie.
- When the check is up again, we close the alert.

## Your own endpoint

Want full control? Use **Generic Webhook** and point it at your own code. Then you get our JSON with an `event` field: `website_down`, `website_up`, `ssl_warning` and more.

Set a signing secret, and each request has an `X-Exit1-Signature` header: `sha256=` and an HMAC SHA256 of the raw body. Check it to block spoofed calls. The [webhook docs](https://docs.exit1.dev/alerting/webhook-alerts) have the code and all fields.

## Noise suppression is built in

exit1.dev requires consecutive failures before firing webhooks. You also get one alert per outage, not a flood. Tune the failure threshold per monitor if you need more caution.

## Bonus automations

- Send recovery events to Slack to close the loop.
- Trigger runbook automation with serverless functions.
- Pipe alerts into other incident tools through your own endpoint.

## FAQs

### Do I pay extra for webhooks?

No. Free has one webhook in total, Indie 3, Nano 10 and Pro 100. PagerDuty and Opsgenie use one each.

### Can I use different webhooks per monitor?

Yes. A webhook can listen to all checks, or only to the checks and folders you choose. On Pro you can also add extra email addresses to a check.

### How do I rotate secrets?

A webhook has one signing secret. Let your code accept both the old and the new secret, change it in exit1.dev, then remove the old one.

### What payload fields are available?

A generic webhook gets the event, a time, the check’s ID, name, URL, type and status, the status before, the response time, the status code and the error. Fields we do not know are left out.

