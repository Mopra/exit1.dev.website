---
title: "Real-Time Alerts: Speed or Bleed Money"
author: "Morten Pradsgaard"
date: "2025-01-14"
updated: "2027-01-02"
category: "monitoring"
excerpt: "Real-time catches issues fast, minimizes loss."
readTime: "4 min read"
metaDescription: "Importance of Real-Time Alerts: Why Speed Matters for Website Monitoring - Learn how real-time alerts cut downtime, save money, and prevent revenue loss with instant notification setup."
---

# Real-Time Alerts: Don't Delay

Delays cost. Real-time fixes quick.

## Why Immediate

An example: say a payment gateway fails at 2:00 PM and the shop loses $2,000 a minute. With 5-minute checks you know by 2:05 and fix it at 2:25: $50,000 lost. With 1-minute checks you know by 2:01 and fix it at 2:21: $42,000 lost. Four minutes saved $8,000.

Another example: a SaaS database stops at 10:30. 5-min detect 10:35, restart 10:37 (7 min down). 1-min: 10:31 detect, 10:33 restart (3 min down). Fewer users notice, fewer write to support.

Both leave out the time a monitor takes to confirm a failure before it alerts.

API: 500s that go unseen for 8 min can cascade. Fast alerts help you stop it.

## Benefits

### Quick Response

- Seconds notify
- Stop escalation
- Mobilize fast
- Communicate proactive

### Less Downtime

- Faster fixes
- Fewer users hit
- Trust preserved
- Losses lowered

### Better UX

- Always available
- Seamless
- Perf maintained
- Confidence built

### Team Boost

- Solve focused
- Less stress
- Better balance
- Data decisions

## Alert Types

### Availability

HTTP:
```javascript
const availability = {
  trigger: {
    statusCode: [500, 502, 503, 504],
    consecutiveFailures: 1,
    timeout: 30000
  },
  notification: {
    channels: ['slack', 'email', 'sms'],
    severity: 'critical',
    escalation: {
      afterMinutes: 5,
      toTeam: 'on-call'
    }
  }
};
```

DNS/connectivity, SSL, CDN.

### Performance

Response:
```yaml
response_time_alerts:
  warning_threshold: 2000ms
  critical_threshold: 5000ms
  measurement_window: 3

  actions:
    warning:
      - notify_chat
      - log_issue
    critical:
      - page_engineer
      - auto_scale
      - notify_stakeholders
```

Resource: CPU, memory, disk, DB pools.

### Biz Logic

Journeys: Reg, payment, search, APIs.

Custom: Cart abandon, login success, uploads, integrations.

## Setup

### Channels

Multi:
```python
class Notifier:
    def __init__(self):
        self.channels = {
            'slack': SlackNotifier(),
            'discord': DiscordNotifier(),
            'email': EmailNotifier(),
            'sms': SMSNotifier(),
            'webhook': WebhookNotifier()
        }
    
    def send(self, alert, severity='medium'):
        if severity == 'critical':
            for channel in self.channels.values():
                channel.send_immediate(alert)
        
        elif severity == 'high':
            self.channels['slack'].send(alert)
            self.channels['email'].send(alert)
            self.channels['webhook'].send(alert)
        
        elif severity == 'medium':
            self.channels['slack'].send(alert)
            self.channels['email'].send(alert)
        
        else:
            self.channels['slack'].send(alert)
```

Team routing: Time, type, expertise, escalation.

### Frequency/Timing

Group:
```javascript
const grouping = {
  groupingWindow: 300000, // 5 min
  
  shouldGroup: (newAlert, groups) => {
    return groups.find(group => 
      group.service === newAlert.service &&
      group.alertType === newAlert.alertType &&
      (Date.now() - group.lastAlert) < grouping.groupingWindow
    );
  },
  
  createMessage: (alerts) => ({
    title: `${alerts.length} alerts for ${alerts[0].service}`,
    summary: alerts.map(a => a.message).join('\n'),
    severity: Math.max(...alerts.map(a => a.severity)), // a number here: 1 low, 4 critical
    actions: ['View', 'Ack All', 'Escalate']
  })
};
```

Escalation: 0 min primary, 5 min secondary, 15 min manager, 30 min exec.

### Content

Actionable:
```json
{
  "alert": {
    "title": "API Down - Payments",
    "severity": "critical",
    "timestamp": "2024-01-15T14:30:00Z",
    "service": {
      "name": "Payment API",
      "url": "https://api.example.com/payments",
      "environment": "prod"
    },
    "issue": {
      "status_code": 500,
      "response_time": "timeout",
      "error_message": "Server Error",
      "affected_users": "150+"
    },
    "context": {
      "recent_deployments": "v2.1.3 2 hours ago",
      "traffic_pattern": "normal",
      "dependencies": ["db", "redis", "gateway"]
    },
    "suggested_actions": [
      "Check logs",
      "Verify db",
      "Rollback v2.1.2",
      "Contact gateway"
    ],
    "runbook": "https://docs.company.com/runbooks/payment-api-issues",
    "dashboard": "https://monitor.company.com/payment-api"
  }
}
```

## Quickstart exit1.dev

App: add the check, then an address under **Emails** and a channel under **Webhooks**. Or use the REST API. Create a key under **API**, with the scopes `checks:write` and `alerts:write`.

Add the check:
```bash
export EXIT1_API="https://us-central1-exit1-dev.cloudfunctions.net/publicApi/v1/public"

curl -X POST "$EXIT1_API/checks" \
  -H "X-Api-Key: $EXIT1_API_KEY" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: api-health-001" \
  -d '{
    "url": "https://api.myapp.com/health",
    "name": "API Health",
    "type": "rest_endpoint",
    "checkFrequency": 5,
    "expectedStatusCodes": [200]
  }'
```

`checkFrequency` is minutes: 5 on Free, 1 on Indie, faster on Nano and Pro.

Slack or Discord:
```bash
curl -X POST "$EXIT1_API/alerts/webhooks" \
  -H "X-Api-Key: $EXIT1_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Alerts channel",
    "url": "https://hooks.slack.com/services/...",
    "events": ["website_down", "website_up"]
  }'
```

Email:
```bash
curl -X PATCH "$EXIT1_API/alerts/email" \
  -H "X-Api-Key: $EXIT1_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "recipients": ["team@company.com", "oncall@company.com"],
    "events": ["website_down", "website_up", "ssl_warning"]
  }'
```

## Advanced

### Predictive

Trend:
```javascript
const predictive = {
  metric: 'response_time',
  analysis_window: '15_minutes',
  prediction_window: '5_minutes',
  
  trigger: {
    trend_direction: 'increasing',
    trend_slope: 0.2,
    confidence_threshold: 0.8
  },
  
  action: {
    message: "Response time trending up - issue brewing",
    severity: 'warning',
    suggested_actions: [
      'Check resources',
      'Review deploys',
      'Monitor spikes'
    ]
  }
};
```

### Context Alerting

Business-aware:
```python
from datetime import datetime, timezone

class AwareAlerting:
    def __init__(self):
        self.business_hours = {
            'start': 9,
            'end': 17,
            'timezone': 'UTC',
            'weekdays_only': True
        }
    
    def is_business_hours(self, dt):
        hours = self.business_hours
        if hours['weekdays_only'] and dt.weekday() >= 5:
            return False
        return hours['start'] <= dt.hour < hours['end']
    
    def adjust_severity(self, base_severity, timestamp):
        dt = datetime.fromtimestamp(timestamp, tz=timezone.utc)
        
        if self.is_business_hours(dt):
            severity_map = {
                'low': 'medium',
                'medium': 'high',
                'high': 'critical'
            }
            return severity_map.get(base_severity, base_severity)
        
        elif base_severity in ['low', 'medium']:
            return base_severity  # Delay escalation
        
        return base_severity
```

## Conclusion

Real-time necessary. Implement smart.

exit1.dev foundation: checks as fast as 15 seconds, confirmed from a second region. With config, escalation, improvement, first defense.

Goal: Right alerts, right time, right info. Reduces stress, boosts efficiency, keeps sites running.

*Try exit1.dev [here](https://exit1.dev). Alerts that help, not overwhelm.* 

## Sources

- Google SRE Book: Monitoring Distributed Systems: https://sre.google/sre-book/monitoring-distributed-systems/
- AWS Well-Architected: Reliability Pillar: https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/welcome.html

## Recommended Free Monitoring Resources

- [Free Uptime Monitor Checklist](/blog/free-uptime-monitor-checklist): Step-by-step actions to configure a free uptime monitor that catches incidents fast.
- [Best Free Uptime Monitoring Tools (2025)](/blog/best-free-uptime-monitoring-tools): Compare the strongest free uptime monitor platforms and when to upgrade.
- [Free Website Monitoring Tools 2025 Guide](/blog/best-free-uptime-monitoring-tools): Evaluate which free website monitor fits your stack and alerting needs.
- [Free Website Monitoring for Developers](/blog/free-website-monitoring-for-developers): See how engineering teams automate alerts, SLO tracking, and reporting with a free website monitor.

