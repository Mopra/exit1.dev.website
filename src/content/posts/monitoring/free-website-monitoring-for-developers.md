---
title: "Free Monitoring for Devs: API, MCP, No Fluff"
author: "Exit1 Team"
date: "2025-01-04"
updated: "2026-12-30"
category: "monitoring"
excerpt: "Tools for devs: REST API, MCP, heartbeats, webhooks. Free."
readTime: "8 min read"
metaDescription: "Free monitoring for devs: a REST API, an MCP server for your editor, heartbeats for cron and CI, and signed webhooks. Examples you can copy."
---

# Free Monitoring for Devs: Skip the UI Fluff

Devs want code-friendly monitoring. Here's what fits. If you’re exploring AI-driven guardrails on top of these scripts, bookmark the [automation playbook](/blog/ai-integration-for-website-monitoring) so your workflows scale with the stack.

## Why Devs Need It

APIs automate. No point-and-click nonsense. When you need the broader context to sell leadership, hand them our [real-time vs five-minute monitoring breakdown](/blog/real-time-vs-5-minute-monitoring) so they understand why these hooks fire frequently.

## Top Free

exit1.dev: REST API and MCP server on every plan, Free included. 50 monitors free, up to 1,000 on Pro. Pair it with the [Slack integration guide](/blog/free-uptime-monitor-slack-integration) if you want alerts straight in your incident channels.

## exit1.dev Setup

There is no CLI to install. You use the REST API with `curl`, or you let your AI assistant do it over MCP.

### API key

Open **API** in the app and create a key. Free has one key. Give it the `checks:write` scope if it should create checks. Send it in the `X-Api-Key` header:

```bash
export EXIT1_API_KEY="ek_live_your_key_here"
export EXIT1_API="https://us-central1-exit1-dev.cloudfunctions.net/publicApi/v1/public"
```

### Add a check

```bash
curl -X POST "$EXIT1_API/checks" \
  -H "X-Api-Key: $EXIT1_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: site-com-001" \
  -d '{"url": "https://site.com", "name": "Site", "checkFrequency": 5}'
```

`checkFrequency` is in minutes. Free starts at 5. `Idempotency-Key` is required: use a new one for each check, so a retry never makes a double.

The answer has the new ID:

```json
{ "data": { "id": "abc123def456", "checkFrequency": 5 } }
```

### Get status

One call, all your checks:

```bash
curl -H "X-Api-Key: $EXIT1_API_KEY" "$EXIT1_API/checks/status"
```

Same thing in JavaScript:

```javascript
const response = await fetch(
  'https://us-central1-exit1-dev.cloudfunctions.net/publicApi/v1/public/checks/status',
  { headers: { 'X-Api-Key': process.env.EXIT1_API_KEY } }
);
const { data } = await response.json();
const down = data.filter((check) => check.status === 'offline');
```

You can call this one 6 times a minute per key, on every plan.

### From your editor (MCP)

Claude Code, Cursor and VS Code can add and read checks for you. In Claude Code:

```bash
claude mcp add --transport http exit1 https://app.exit1.dev/mcp/v1 && claude mcp login exit1
```

No API key needed. Other clients are in the [MCP docs](https://docs.exit1.dev/integrations/mcp).

### CI/CD and cron: heartbeats

A heartbeat works the other way round. Your job calls us when it is done. If the call does not come, you get an alert.

Add a heartbeat check in the app (**Add Check**, then **Beat**) and copy its address. It looks like `https://vps.exit1.dev/heartbeat/<token>`. The token is a secret, so keep it in your CI secrets:

```yaml
name: Nightly
on:
  schedule:
    - cron: '0 3 * * *'

jobs:
  nightly:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: ./scripts/nightly.sh
      - name: Tell exit1 it worked
        if: success()
        run: curl -fsS "$HEARTBEAT_URL"
        env:
          HEARTBEAT_URL: ${{ secrets.EXIT1_HEARTBEAT_URL }}
```

Plain cron is one line:

```bash
0 3 * * * /usr/local/bin/backup.sh && curl -fsS https://vps.exit1.dev/heartbeat/<token>
```

Set the interval to match the job. A ping may come up to 20% late before we call it down.

## Advanced

### Headers, status codes and JSON

Same endpoint, more fields:

```bash
curl -X POST "$EXIT1_API/checks" \
  -H "X-Api-Key: $EXIT1_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: api-health-001" \
  -d '{
    "url": "https://api.site.com/health",
    "name": "API health",
    "type": "rest_endpoint",
    "checkFrequency": 5,
    "requestHeaders": { "X-Health-Token": "your-token" },
    "expectedStatusCodes": [200],
    "responseValidation": {
      "jsonAssertions": [
        { "path": "$.status", "operator": "equals", "expectedValue": "ok" }
      ]
    }
  }'
```

The API refuses `Authorization` and `Cookie` in `requestHeaders`. Need a bearer token? Set that header on the check in the app.

### SSL

Every HTTPS check watches the certificate too. Nothing to turn on. You get a warning from 30 days before it expires. Read it with the API:

```bash
curl -H "X-Api-Key: $EXIT1_API_KEY" "$EXIT1_API/checks/CHECK_ID" | jq '.data.sslCertificate'
```

Need deeper certificate context? Cross-check against the [SSL email renewal workflow](/blog/free-ssl-certificate-monitoring) so alerts trigger actual ownership.

### Response Time

Set `responseTimeLimit` in milliseconds. A slower answer counts as down:

```bash
curl -X PATCH "$EXIT1_API/checks/CHECK_ID" \
  -H "X-Api-Key: $EXIT1_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"responseTimeLimit": 2000}'
```

Average, fastest and slowest response time plus uptime come from the stats call. It has no percentiles:

```bash
curl -H "X-Api-Key: $EXIT1_API_KEY" "$EXIT1_API/checks/CHECK_ID/stats?ranges=1d,7d,30d"
```

### Webhooks

Want the alert in your own code? Add a webhook. It gets a `POST` with this JSON when a check goes down:

```json
{
  "event": "website_down",
  "summary": "🚨 Site is DOWN",
  "timestamp": 1785945946203,
  "website": {
    "id": "abc123def456",
    "name": "Site",
    "url": "https://site.com",
    "type": "website",
    "status": "offline",
    "lastStatusCode": 503,
    "statusCodeInfo": "HTTP 503",
    "error": "Service Unavailable"
  },
  "previousStatus": "online",
  "userId": "user_abc123"
}
```

Set a signing secret and check the `X-Exit1-Signature` header. All fields are in the [webhook docs](https://docs.exit1.dev/alerting/webhook-alerts).

## Docker and Kubernetes

There is no exit1 image to run. We check from the outside, from Frankfurt or Boston, so nothing goes in your cluster. Point checks at your public addresses.

For jobs inside the cluster, use a heartbeat. Here the ping only runs if the job before it worked:

```yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: nightly-backup
spec:
  schedule: "0 3 * * *"
  jobTemplate:
    spec:
      template:
        spec:
          restartPolicy: Never
          initContainers:
          - name: backup
            image: your-registry/backup:latest
          containers:
          - name: ping
            image: curlimages/curl:latest
            command: ["sh", "-c", 'curl -fsS "$HEARTBEAT_URL"']
            env:
            - name: HEARTBEAT_URL
              valueFrom:
                secretKeyRef:
                  name: exit1-heartbeat
                  key: url
```

## Pitfalls/Fixes

Rate limits: On Free a key gets 5 requests a minute, and one a minute per endpoint. Use the status call instead of asking check by check. Bad data: Validate. For product teams juggling customers, apply the playbook from [free uptime monitoring for SaaS](/blog/free-uptime-monitor-for-saas) so dev automation aligns with customer promises.

## Free vs Paid

Free: up to 50 sites, SSL, heartbeats, one webhook, one API key, MCP access.

Paid: more than 50 sites, faster checks, longer history. Pro adds SMS and team seats.

## Conclusion

Tools that help code, not hinder. Start free.

[Sign up free](https://exit1.dev) 

## Sources

- [exit1.dev API reference](https://docs.exit1.dev/api-reference)
- [exit1.dev heartbeat checks](https://docs.exit1.dev/monitoring/heartbeats)
- MDN: Fetch API: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API
- GitHub Actions, cron schedule: https://docs.github.com/actions/using-workflows/workflow-syntax-for-github-actions#onschedule

## Recommended Free Monitoring Resources

- [Free Uptime Monitor Checklist](/blog/free-uptime-monitor-checklist) – Step-by-step actions to configure a free uptime monitor that catches incidents fast.
- [Best Free Uptime Monitoring Tools (2025)](/blog/best-free-uptime-monitoring-tools) – Compare the strongest free uptime monitor platforms and when to upgrade.
- [Free Website Monitoring Tools 2025 Guide](/blog/best-free-uptime-monitoring-tools) – Evaluate which free website monitor fits your stack and alerting needs.
- [Free Website Uptime Checker](/tools/uptime-checker) – Deep one-off check across DNS, SSL, security headers, TTFB and content health.

