---
title: "Building Exit1.dev: How I Made Premium Website Monitoring Free"
author: "Morten Pradsgaard"
date: "2025-01-18"
updated: "2027-01-02"
category: "monitoring"
excerpt: "Tired of paying $50/month for basic HTTP requests? I built premium monitoring for free using modern cloud infrastructure."
readTime: "12 min read"
metaDescription: "How I built the first version of Exit1.dev on Firebase Functions, Firestore and BigQuery, what it cost to run, and what has changed since then."
---

# Building Exit1.dev: How I Made Premium Website Monitoring Free

> **This is the story of the first version.** The code and the costs below are from back then. What is different now: the checks run on our own servers in Frankfurt and Boston, and Firebase Functions runs the API and the work around the checks. We use more than the free tiers give, so the bill is higher. There are paid plans from $4 a month, and they help keep the free plan free.

*Tired of paying premium for basic tools.*

That's the simple truth that started this whole journey. I was paying $20-50/month for website monitoring services that, frankly, weren't doing anything particularly complex. They were mostly pinging URLs and sending me emails when things broke.

So I built my own. And I made it free.

## The Problem with Premium Monitoring

Let's be honest about what most monitoring services actually do:

1. **HTTP requests** - They make GET/HEAD requests to your URLs
2. **Status checking** - They verify response codes and response times  
3. **Alerting** - They send emails/webhooks when things go down
4. **Basic analytics** - They track uptime percentages and response times

That was most of what I got for $20 to $50 a month.

The "premium" features? SSL certificate monitoring, custom headers, response validation - a basic version of each is not hard to build. The real cost isn't in the features, it's in the infrastructure to run checks at scale.

But here's the thing: **modern cloud infrastructure makes this incredibly cheap to run at scale.**

Compare tools: [Best free uptime monitoring tools (2026)](/blog/best-free-uptime-monitoring-tools).

## The Architecture That Makes It Possible

The first version of Exit1.dev stood on cloud services with generous free tiers. Here's how I made premium monitoring free:

### The Core: Firebase Functions + Firestore

The entire backend ran on **Firebase Functions**, Google's serverless platform. No servers to manage, and almost no infrastructure cost until you grow.

```typescript
// The heart of the system - one function that checks everything
export const checkAllChecks = onSchedule(`every ${CONFIG.CHECK_INTERVAL_MINUTES} minutes`, async () => {
  // Get all checks that need checking
  const checksSnapshot = await firestore
    .collection("checks")
    .where("nextCheckAt", "<=", now)
    .where("disabled", "==", false)
    .limit(CONFIG.MAX_WEBSITES_PER_RUN)
    .get();

  // Process in optimized batches
  const batchSize = CONFIG.getOptimalBatchSize(filteredChecks.length);
  const maxConcurrentChecks = CONFIG.getDynamicConcurrency(filteredChecks.length);
  
  // Execute all checks with true parallelism
  await processBatchesInParallel(checks, batchSize, maxConcurrentChecks);
});
```

**One function on a timer, built to check thousands of websites per run.**

### The Cost Optimization Magic

Here's where it gets interesting. The obvious way to build this is one function call or container per check. That gets expensive.

I built a **single, highly optimized function** that:

1. **Batches everything** - Processes up to 5,000 websites per run
2. **Uses aggressive concurrency** - Up to 200 concurrent HTTP requests
3. **Implements smart timeouts** - Fast sites get a shorter timeout than slow or failing ones
4. **Auto-disables dead sites** - Stops wasting resources on permanently down websites
5. **Uses circuit breakers** - Prevents cascade failures

```typescript
// Dynamic performance optimization based on load
const batchSize = CONFIG.getOptimalBatchSize(filteredChecks.length);
const maxConcurrentChecks = CONFIG.getDynamicConcurrency(filteredChecks.length);

// Adaptive timeout calculation
getAdaptiveTimeout(website: { responseTime?: number; consecutiveFailures: number }): number {
  if (website.consecutiveFailures > 3) {
    return this.HTTP_TIMEOUT_MS; // Full timeout for problematic sites
  }
  
  if (website.responseTime && website.responseTime < 1000) {
    return this.FAST_HTTP_TIMEOUT_MS; // Shorter timeout for fast sites
  }
  
  return this.HTTP_TIMEOUT_MS; // Default timeout
}
```

### The Data Architecture

**Real-time state in Firestore** - For the dashboard and live updates
**Historical data in BigQuery** - For analytics and reporting

This dual approach gives you:
- **Instant updates** in the UI (Firestore real-time listeners)
- **Long retention windows** (BigQuery scales to petabytes, so Pro holds three years)
- **Cost efficiency** (Firestore for hot data, BigQuery for cold data)

```typescript
// Real-time updates via Firestore listeners
const unsubscribe = onSnapshot(
  query(collection(db, "checks"), where("userId", "==", userId)),
  (snapshot) => {
    const checks = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    setChecks(checks);
  }
);

// Historical analytics via BigQuery
const getCheckStats = async (websiteId: string, userId: string) => {
  const query = `
    SELECT 
      COUNT(*) as totalChecks,
      COUNTIF(status IN ('online', 'UP', 'REDIRECT')) as onlineChecks,
      AVG(response_time) as avgResponseTime
    FROM \`exit1-dev.checks.check_history\`
    WHERE website_id = @websiteId AND user_id = @userId
  `;
  return await bigquery.query({ query, params: { websiteId, userId } });
};
```

## The Features That Actually Matter

### SSL Certificate Monitoring
```typescript
// Built into every HTTPS check - no extra cost
const checkSSLCertificate = async (hostname: string, port: number = 443) => {
  return new Promise((resolve) => {
    const socket = tls.connect(port, hostname, { rejectUnauthorized: false });
    socket.on('secureConnect', () => {
      const cert = socket.getPeerCertificate();
      const validTo = new Date(cert.valid_to).getTime();
      const daysUntilExpiry = Math.ceil((validTo - Date.now()) / (1000 * 60 * 60 * 24));
      
      resolve({
        valid: socket.authorized,
        issuer: cert.issuer?.CN,
        subject: cert.subject?.CN,
        validFrom: new Date(cert.valid_from).getTime(),
        validTo,
        daysUntilExpiry
      });
    });
  });
};
```


### Advanced API Monitoring
```typescript
// Full REST API support with custom validation
const checkAPIEndpoint = async (website: Website) => {
  const options = {
    method: website.httpMethod || 'GET',
    headers: {
      'User-Agent': 'Exit1-Website-Monitor/1.0',
      ...website.requestHeaders
    },
    body: website.requestBody,
    timeout: CONFIG.getAdaptiveTimeout(website)
  };

  const response = await fetch(website.url, options);
  
  // Validate response
  if (website.expectedStatusCodes && !website.expectedStatusCodes.includes(response.status)) {
    throw new Error(`Expected status ${website.expectedStatusCodes}, got ${response.status}`);
  }
  
  if (website.responseValidation?.containsText) {
    const text = await response.text();
    const missing = website.responseValidation.containsText.filter(t => !text.includes(t));
    if (missing.length > 0) {
      throw new Error(`Missing required text: ${missing.join(', ')}`);
    }
  }
  
  return { status: 'online', responseTime: Date.now() - startTime, statusCode: response.status };
};
```

Learn more: [SSL Monitoring](/blog/free-ssl-certificate-monitoring), [Real-time Alerts](/blog/importance-of-real-time-alerts).

## The Frontend: Real-time React Application

The frontend is a **React + TypeScript** application with real-time updates:

- **Real-time updates** via Firestore listeners
- **Optimistic UI** - Changes appear instantly, sync in background
- **Cross-tab synchronization** - Changes in one tab appear in others

```typescript
// Real-time checks with optimistic updates
const { checks, updateCheck, deleteCheck, reorderChecks } = useChecks(userId);

// Optimistic reordering - UI updates immediately
const handleReorder = async (newOrder: Website[]) => {
  // Update UI immediately
  setChecks(newOrder);
  
  // Sync to backend
  try {
    await reorderChecks(newOrder.map((check, index) => ({ 
      id: check.id, 
      orderIndex: index 
    })));
  } catch (error) {
    // Revert on failure
    setChecks(originalOrder);
    toast.error('Failed to reorder checks');
  }
};
```

## The Business Model: How It Stays Free

Here's the beautiful part: **the first version cost almost nothing to run.**

### Firebase Functions Pricing
- **2 million invocations/month** - Free
- **400,000 GB-seconds compute** - Free  
- **5GB outbound data transfer** - Free

### Firestore Pricing
- **1GB storage** - Free
- **50,000 reads/day** - Free
- **20,000 writes/day** - Free

### BigQuery Pricing
- **1TB queries/month** - Free
- **10GB storage** - Free

**For a typical user with 10 websites checked every 3 minutes:**
- Functions: ~14,400 invocations/month (well under 2M free tier)
- Firestore: ~1,000 reads/day by my estimate (well under 50K free tier)
- BigQuery: ~144,000 rows a month (well under 10GB free tier)

**Cost for the first users: $0.00**

That does not last forever. At 1,000 reads a day each, 50 users fill the free Firestore reads. After that you pay for what you use, and that is when you need a paid plan.

## The Technical Challenges I Solved

### Spam Protection
```typescript
// Comprehensive spam protection
const detectSuspiciousPatterns = (checks: Website[], newUrl: string, newName: string) => {
  const newDomain = new URL(newUrl).hostname.toLowerCase();
  
  // Count checks with same domain
  const sameDomainCount = checks.filter(check => {
    try {
      return new URL(check.url).hostname.toLowerCase() === newDomain;
    } catch {
      return false;
    }
  }).length;
  
  if (sameDomainCount >= CONFIG.MAX_SIMILAR_URLS_PER_USER) {
    return { suspicious: true, reason: `Too many checks for the same domain` };
  }
  
  return { suspicious: false };
};
```

### Rate Limiting
```typescript
// Per-user rate limiting
const RATE_LIMITS = {
  CHECKS_PER_MINUTE: 10,
  CHECKS_PER_HOUR: 100, 
  CHECKS_PER_DAY: 500,
  MAX_CHECKS_PER_USER: 100
};

// Email throttling to prevent spam
const acquireEmailThrottleSlot = async (userId: string, checkId: string, eventType: string) => {
  const windowMs = CONFIG.EMAIL_THROTTLE_WINDOW_MS; // 1 hour
  const now = Date.now();
  const windowStart = Math.floor(now / windowMs) * windowMs;
  const docId = `${userId}__${checkId}__${eventType}__${windowStart}`;
  
  try {
    await firestore.collection('emailRateLimits').doc(docId).create({
      userId, checkId, eventType, windowStart,
      createdAt: now,
      expireAt: Timestamp.fromMillis(windowStart + windowMs + (10 * 60 * 1000))
    });
    return true; // Slot acquired
  } catch (error) {
    return false; // Already exists - throttled
  }
};
```

### Circuit Breakers
```typescript
// Circuit breaker to prevent cascade failures
const failureCount = (global as any).__failureCount || 0;
if (failureCount > 5) {
  logger.error(`Circuit breaker open: ${failureCount} consecutive failures. Skipping this run.`);
  return;
}
```

## What It Cost Back Then

**My rough monthly bill for the first version:**
- **Firebase Functions**: $0 (inside the free tier)
- **Firestore**: $0 (inside the free tier)
- **BigQuery**: $0 (inside the free tier)
- **Resend**: ~$20/month (email delivery)
- **Domain + hosting**: ~$10/month
- **Total**: ~$30/month for everything

Today's bill is higher. It also has the two servers that run the checks, SMS, and cloud use above the free tiers.

## What I Learned

Building this has been eye-opening. The biggest lesson isn't technical - it's about **questioning the status quo**.

Many "premium" SaaS tools are built on the same foundation:
- HTTP requests
- Database storage  
- Email delivery
- Basic analytics

Often the big difference between a $50/month service and a free one is the **business model and infrastructure choices**.

Modern cloud platforms (Firebase, Vercel, Supabase, etc.) have made it possible to build and scale applications that would have required massive infrastructure investments just a few years ago.

## The Real Question

The first version went a long way before I had to change it. But the real question is: **what else can we build this way?**

Every time I see a "premium" SaaS tool, I think: "What's the actual cost to run this? What's the real complexity?"

Often my answer is: "Less than the price suggests."

The tools are there. The infrastructure is there. The only thing missing is the willingness to question whether the current pricing makes sense.

## The Technical Stack (First Version)

### Backend
- **Firebase Functions** - Serverless compute
- **Firestore** - Real-time database
- **BigQuery** - Analytics and historical data
- **Resend** - Email delivery
- **Node.js** - Runtime environment

### Frontend  
- **React 19** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Clerk** - Authentication

### Infrastructure
- **Firebase Hosting** - Static site hosting
- **Cloudflare** - CDN and DNS

## What's Next

When I built the first version, I had no plan for it. Maybe open source, maybe a side project, maybe a case study in cheap SaaS.

It became a real product instead, with a free plan and paid plans. And it taught me that **modern cloud infrastructure makes monitoring cheap enough to give a lot of it away.**

The question is: what are you going to build with these tools?

## Why Exit1.dev

50 monitors free with 5-minute checks, dev-friendly, transparent. Failures are confirmed from a second region.

[Sign up free](https://app.exit1.dev/).

Related: [Free Tools](/blog/best-free-uptime-monitoring-tools), [Best Practices](/blog/website-monitoring-best-practices-2025), [Real-time vs 5-min](/blog/real-time-vs-5-minute-monitoring), [Free vs Paid](/blog/free-uptime-monitor-vs-paid)

## Sources

- Firebase Functions Documentation: https://firebase.google.com/docs/functions
- Firestore Real-time Updates: https://firebase.google.com/docs/firestore/query-data/listen
- BigQuery Analytics: https://cloud.google.com/bigquery/docs

## Recommended Free Monitoring Resources

- [Free Uptime Monitor Checklist](/blog/free-uptime-monitor-checklist): Step-by-step actions to configure a free uptime monitor that catches incidents fast.
- [Best Free Uptime Monitoring Tools (2026)](/blog/best-free-uptime-monitoring-tools): Compare the strongest free uptime monitor platforms and when to upgrade.
- [Free Website Monitoring for Developers](/blog/free-website-monitoring-for-developers): See how engineering teams automate alerts, SLO tracking, and reporting with a free website monitor.
