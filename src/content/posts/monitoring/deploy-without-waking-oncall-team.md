---
title: "How to Deploy Without Waking Up Your On-Call Team"
author: "Morten Pradsgaard"
category: "monitoring"
excerpt: "Deployments can trigger alerts. Here's how to suppress monitoring noise during planned work so your on-call team sleeps through the deploy."
date: "2026-02-13"
updated: "2027-01-02"
metaDescription: "Stop uptime monitoring alerts during deployments. Use maintenance mode to suppress false alarms, protect uptime stats, and let your on-call team sleep."
---

# How to Deploy Without Waking Up Your On-Call Team

You ship a release at 11 PM. The health check returns a 503 for eight seconds while containers restart. Your monitoring tool fires an alert. Slack lights up. The on-call engineer's phone buzzes. They open their laptop, check the dashboard, see the deploy, close the laptop, and try to fall back asleep. Repeat next Tuesday.

This is a common way to waste on-call energy: **planned work triggering unplanned alerts**. The fix isn't turning off monitoring. It's telling your monitoring tool you're about to do maintenance.

## The real cost of deploy alerts

False alerts during deployments aren't harmless. They train your team to ignore pages. After a few cycles of "oh, it was just a deploy," the reflex changes from "investigate immediately" to "probably nothing." That's how a real incident gets a head start. This is textbook [alert fatigue](/blog/alert-fatigue-starts-with-maintenance-process), and your deployment process is feeding it.

There's also the data pollution problem. If your monitoring tool counts 26 minutes of planned work as downtime, your monthly uptime drops from 99.99% to 99.93%. That's not a real incident, it's noise in your [SLA reports](/blog/free-sla-monitoring-reporting-playbook).

## Why pausing checks doesn't work

The obvious move is to disable the monitor before you deploy and re-enable it after. Three problems when you do it by hand:

1. **You forget to re-enable.** It happens. The deploy goes fine, everyone moves on, and the monitor sits paused for hours or days. Real downtime goes undetected.
2. **You lose data.** Paused monitors don't collect response times during the deploy. You can't verify the service came back healthy, so you're flying blind during the riskiest window.
3. **It doesn't scale.** If you're deploying microservices, you might need to pause 10+ checks. Manually. Then re-enable 10+ checks. Manually.

## Maintenance mode: the clean solution

[Maintenance mode](/maintenance-mode) solves all three problems. When you enter maintenance on a check:

- **Alerts about the check are suppressed**: email, SMS, webhook, Slack, Discord. No false alarms. Only warnings about a domain that is about to expire still come through.
- **Checks keep running**: response times and status codes are still recorded. You can verify the deploy succeeded by looking at the data.
- **Uptime stats are protected**: maintenance periods are never counted as downtime. Your [SLA numbers stay honest](/blog/planned-maintenance-destroying-uptime-numbers).
- **It auto-exits**: set a duration (5 min, 15 min, 1 hour) and it ends by itself. A verification check runs immediately on exit to confirm the service is healthy.

No forgotten pauses. No data gaps. No manual cleanup.

## Match your deploy workflow

Different deploy patterns need different maintenance approaches:

**Quick hotfix (< 5 min):** Enter immediate maintenance with a 5-minute window. Deploy, verify, move on. The window closes itself.

**Scheduled release window:** Set a scheduled maintenance window ahead of time. The team knows when it starts, the monitors know when it starts, and nobody gets paged. Pair this with your [incident runbook](/blog/free-incident-management-runbook) so the team knows the process.

**Weekly deploys or nightly builds:** Set a recurring maintenance window, say every Tuesday at 10 PM for 30 minutes. It repeats automatically and handles timezone and DST changes. Zero manual steps after the initial setup.

**Multi-service deploys:** Use bulk actions to enter maintenance on multiple checks at once. Deploy your services, then exit maintenance in bulk. Every check runs a verification probe on exit.

## Wire it into your CI/CD pipeline

The ideal state is zero human steps. There are two ways to get there.

**Fixed deploy times:** use a recurring maintenance window. You set it once in the app, and your pipeline needs no extra step. This is the better way, because the check keeps running.

**Deploys at any time:** the REST API cannot start maintenance mode yet. What it can do is pause a check and start it again. Let the pipeline do both, so nobody can forget the second half:

```yaml
# Example: GitHub Actions
env:
  EXIT1_CHECK: https://us-central1-exit1-dev.cloudfunctions.net/publicApi/v1/public/checks/YOUR_CHECK_ID
  EXIT1_API_KEY: ${{ secrets.EXIT1_API_KEY }}

steps:
  - uses: actions/checkout@v4

  - name: Pause the check
    run: |
      curl -fsS --retry 5 -X POST "$EXIT1_CHECK/toggle" \
        -H "X-Api-Key: $EXIT1_API_KEY" \
        -H "Content-Type: application/json" \
        -d '{"disabled": true, "reason": "Deploy"}'

  - name: Deploy
    run: ./deploy.sh

  - name: Start the check again
    if: always()
    run: |
      curl -fsS --retry 5 -X POST "$EXIT1_CHECK/toggle" \
        -H "X-Api-Key: $EXIT1_API_KEY" \
        -H "Content-Type: application/json" \
        -d '{"disabled": false}'
```

`if: always()` matters. It starts the check again even when the deploy fails. `--retry 5` waits and tries again if you hit the rate limit: Free allows one toggle a minute.

Know the trade-off:

- The key needs the `checks:write` scope.
- A paused check records nothing, so you have no data from the deploy itself.
- You get an email each time a check is paused, with the reason you sent.
- If the pipeline dies before the last step, the check stays paused. Look at your check list now and then.

This way works on every plan. Maintenance mode is on Nano and Pro.

## The outcome

After wiring up maintenance mode, here's what changes:

- On-call engineers stop getting paged for deploys. Trust in alerts goes up.
- Uptime reports reflect actual incidents, not deploy artifacts.
- You can deploy more often, because the team isn't afraid of alert noise.
- Post-deploy verification is automatic, with no manual "go check the dashboard" step.

Your monitoring should make deploys safer, not louder. Maintenance mode is how you get there.

## Recommended Reading

- [Maintenance Mode: Suppress Alerts During Planned Downtime](/maintenance-mode): Full feature overview with FAQ.
- [Why Planned Maintenance Is Destroying Your Uptime Numbers](/blog/planned-maintenance-destroying-uptime-numbers): The SLA impact of counting deploys as downtime.
- [Why Your Free Uptime Monitor Throws False Positives](/blog/troubleshooting-false-positives-free-uptime-monitor): Other sources of alert noise and how to fix them.
- [The Free Incident Management Runbook](/blog/free-incident-management-runbook): Codify your response process so planned and unplanned events are handled cleanly.
