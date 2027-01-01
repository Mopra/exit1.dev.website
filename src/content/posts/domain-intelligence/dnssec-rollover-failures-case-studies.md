---
title: "DNSSEC Gone Wrong: Lessons from High-Profile Failures"
author: "Exit1 Team"
date: "2026-01-23"
updated: "2027-01-02"
category: "domain-intelligence"
excerpt: "When NASA, Slack, and major TLDs got DNSSEC wrong, people noticed. Here's what happened and what we can learn."
readTime: "10 min read"
metaDescription: "Case studies of DNSSEC failures at NASA, Slack, .gov and .se, with sources. Learn what really went wrong and how to avoid it in your own DNSSEC deployment."
---

# DNSSEC Gone Wrong: Lessons from High-Profile Failures

DNSSEC is unforgiving. A small mistake can take a domain down for hours or a full day. It's happened to some of the most sophisticated organizations in the world.

Only one of these failures was a key rollover. The others were a first rollout, a software defect and a broken zone file. That is a lesson in itself: every step that touches a signed zone can break it.

## The NASA Outage (2012)

### What Happened

On 18 January 2012, nasa.gov stopped resolving for users with DNSSEC-validating resolvers. Everyone else could still reach it.

### The Cause

It was a key rollover done in the wrong order:
1. NASA made a new Key Signing Key (KSK)
2. It signed nasa.gov with the new key only, not with the old and the new key together
3. The DS record in .gov still pointed to the old key
4. The chain of trust broke, and validating resolvers returned SERVFAIL

NASA fixed it by going back to the old key. Comcast, whose resolvers validate DNSSEC, described the failure in a report dated 24 January 2012, written together with NASA.

### Key Lesson

**Order is critical.** Sign with both keys until the new DS record is published and the old DS record has expired from caches.

Safe rollover requires:
- Publish the new key and sign with both keys
- Wait for the DNSKEY TTL
- Update the DS record at the parent
- Wait for the old DS record to expire from caches
- THEN remove the old key

Plan for days or weeks, not hours.

## The Slack DNSSEC Rollout (2021)

### What Happened

On 30 September 2021, Slack tried for the third time to enable DNSSEC on slack.com. Some users could no longer reach Slack. By Slack's own count it hit less than 1% of its online users and lasted about 24 hours.

### The Cause

Two things went wrong, one after the other.

**First, a bug in the signed answers.** slack.com has wildcard records. For those names, Route 53 returned incomplete NSEC records, the records that prove what does not exist. When somebody asked for an IPv6 address, which Slack does not publish, some resolvers concluded that the name had no records at all. They then stopped asking for the IPv4 address too.

**Then, the rollback.** Slack removed the DS record and, when error rates stayed flat, turned signing off. Slack believed the DS record was not cached. In fact the .com zone asks resolvers to keep it for 24 hours. Resolvers that still held it expected signatures, found none, and returned SERVFAIL. In Slack's words, things got much worse.

### The Recovery

Slack could not simply turn signing back on, because that would have created a new signing key that didn't fit either. It asked large resolver operators to flush slack.com from their caches, and waited for the rest to expire.

Slack wrote an open and detailed account: [What happened during Slack's DNSSEC rollout](https://slack.engineering/what-happened-during-slacks-dnssec-rollout/).

### Key Lesson

**Never turn signing off before the DS record has expired from every cache.** The safe way out is to remove the DS record, wait out its TTL, and only then stop signing.

Also: **Test the odd names first.** Slack had tried DNSSEC on its other domains, but not on one with a wildcard record.

## The .gov DNSSEC Incident (2013)

### What Happened

On 14 August 2013, lookups under .gov could fail for users with DNSSEC-validating resolvers.

### The Cause

The problem was in the .gov zone itself, not in single domains under it:
1. Verisign, which ran the .gov registry, was preparing to move the zone from algorithm 7 to algorithm 8
2. The plan was to sign with both for a while
3. A software defect published the zone signed with algorithm 8 keys only
4. Validating resolvers could not trust the zone

Verisign restored a valid zone, and said a relatively small number of networks may have been affected. Its [message to the DNS operations list](https://lists.dns-oarc.net/pipermail/dns-operations/2013-August/010473.html) is public.

### Key Lesson

**A failure at the TLD affects the names below it.** If you depend on a signed TLD, you depend on how well the registry runs it.

There is nothing you can fix yourself if the registry breaks. This is an accepted risk of DNSSEC.

## The Swedish TLD (.se) Incident (2009)

### What Happened

On 12 October 2009, lookups failed for all of Sweden's almost one million .se domains. It hit everybody, with or without DNSSEC.

### The Cause

This one started as a plain DNS mistake:
1. A faulty software update was used to build the .se zone
2. It left out the trailing dot at the end of names
3. Without that dot, a name such as `example.se` turned into `example.se.se`
4. The broken zone was published, and .se lookups failed

Then came the DNSSEC part. To get .se back quickly, the registry sent out a replacement zone without proper DNSSEC signatures. Validating resolvers now had a second problem.

The worst was over within hours, but old data stayed in some caches for longer. Computerworld [covered it at the time](https://www.computerworld.com/article/1559783/missing-dot-drops-sweden-off-the-internet.html).

### Key Lesson

**DNSSEC doesn't check that your data is right.** It proves data wasn't tampered with. A wrong record can be signed just as well as a right one.

Check the zone before it is signed and published, not after. And have a way to publish a correct, signed zone in a hurry.

## The Root Key Rollover (2018)

### What Happened

On 11 October 2018, ICANN performed the first-ever root zone KSK rollover, changing the ultimate trust anchor for all of DNSSEC.

### The Risk

If this went wrong, every resolver that still trusted only the old key would have failed to validate anything, for all of its users.

### The Preparation

ICANN spent years preparing:
- A one year postponement to assess readiness
- Extensive communication with operators
- Fallback plans

### The Result

The rollover succeeded with few problems:
- Some resolvers had not picked up the new trust anchor
- A small number of outages were reported
- Overall: success

### Key Lesson

**Operational excellence is possible for DNSSEC**, but requires:
- Extensive planning
- Clear communication
- Fallback procedures
- Patience (ICANN postponed it by a year to get it right)

## Common Patterns in DNSSEC Failures

These incidents, and the way DNSSEC works, point to a few patterns:

### Pattern 1: Timing Violations

NASA and Slack both changed one side while the other side, or its cached copy, still expected the old state:
- Removing keys or signatures too early
- Not waiting for the DS record to expire
- Ignoring TTLs and caching

**Rule:** When in doubt, wait longer.

### Pattern 2: Automation Failures

Both .gov and .se were hit by software that built a bad zone. Automated signing can also stop when:
- A cron job stops running
- Permissions change
- A disk fills up
- A process gets killed

**Rule:** Monitor your automation. Check the zone it makes before you publish it.

### Pattern 3: Incomplete Testing

Testing with non-validating resolvers misses:
- Expired signatures
- Chain of trust issues
- Algorithm problems

And testing only your simplest domain misses wildcards, as Slack found out.

**Rule:** Test with several validating resolvers. Use DNSViz.

### Pattern 4: Coordination Gaps

Complex environments need coordination:
- Multiple DNS providers
- Registry and registrar
- Internal teams

**Rule:** Document dependencies. Communicate changes.

### Pattern 5: Partial Outages

A DNSSEC failure often hits only some users:
- It works for some, not for others
- Diagnosis is difficult
- It can take time before anyone sees the pattern

**Rule:** Have runbooks for partial outages.

## Preventing Rollover Disasters

### Before Rollover

1. **Verify current state is healthy**
   - All signatures valid
   - Chain of trust intact
   - No existing issues

2. **Document the plan**
   - Specific steps and timing
   - Who does what
   - Success criteria
   - Rollback procedure, with the DS TTL in it

3. **Communicate**
   - Internal teams aware
   - Monitoring enhanced
   - On-call briefed

### During Rollover

1. **Follow the timeline exactly**
   - Don't rush
   - Don't skip steps
   - Wait for caches to expire

2. **Monitor continuously**
   - Validation status
   - Error rates
   - User reports

3. **Have rollback ready**
   - Know exactly how to undo
   - Keep old keys available
   - Test rollback on a test domain if possible

### After Rollover

1. **Verify from multiple locations**
   - Different resolvers
   - Different ISPs
   - Different countries

2. **Monitor for delayed issues**
   - Cache expirations
   - Edge cases
   - Late reporters

3. **Document what happened**
   - Update runbooks
   - Share learnings
   - Improve for next time

## When to Abort

Signs you should stop:

- SERVFAIL from validating resolvers
- DNSViz showing chain of trust errors
- User reports of unreachable site
- Monitoring alerts for DNS failures
- Any unexpected behavior

**Stop first, then roll back in the right order.** If the old key still matches the DS record in caches, go back to signing with it, as NASA did. If you want DNSSEC off, remove the DS record, wait until it has expired everywhere (24 hours for .com), and only then stop signing. A rushed rollback made Slack's outage worse.

## The Bottom Line

DNSSEC failures at major organizations show that:
- DNSSEC is operationally complex
- Even experts make mistakes
- Timing and coordination are critical
- A rollback needs as much care as the change itself

What would have helped in these cases: a tested plan, validation checks from several resolvers, and a rollback that respects cached DS records.

Learn from their failures. Your rollout or rollover doesn't have to be a disaster.

---

## Recommended Reading

- [DNSSEC Explained](/blog/dnssec-explained-what-it-is-why-you-need-it): Basics
- [Common DNSSEC Misconfigurations](/blog/dnssec-misconfigurations-detection-guide): Detection
- [Is DNSSEC Worth It?](/blog/dnssec-worth-the-complexity-analysis): Risk/benefit analysis
- [DNSViz](https://dnsviz.net): Check the whole chain of trust after a change
- [Free DNS Lookup Tool](/tools/dns-checker): Confirm the zone still answers for the main record types
