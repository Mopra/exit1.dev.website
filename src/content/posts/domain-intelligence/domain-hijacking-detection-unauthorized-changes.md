---
title: "Domain Hijacking: How to Detect Unauthorized Changes Before It's Too Late"
author: "Exit1 Team"
date: "2026-01-09"
updated: "2027-01-02"
category: "domain-intelligence"
excerpt: "Your domain's lastUpdated timestamp just changed. Was it you? Here's how to catch hijacking attempts early."
readTime: "8 min read"
metaDescription: "Learn how to detect domain hijacking through monitoring nameserver changes, lastUpdated timestamps, and transfer status. Catch unauthorized modifications early."
---

# Domain Hijacking: How to Detect Unauthorized Changes Before It's Too Late

Domain hijacking doesn't start with your website going dark. It starts with small changes - a nameserver modification, a status flag removal, an unexpected update timestamp.

By the time traffic redirects to a phishing page, it's already too late. The attackers have control. Your customers are compromised. Your reputation is damaged.

The key to stopping domain hijacking is catching unauthorized changes before they become catastrophic.

## How Domain Hijacking Works

Domain hijacking follows predictable patterns. Understanding them helps you detect attacks in progress.

### The Registrar Account Compromise

A common attack begins with an attacker gaining access to your registrar account, usually through phishing, credential stuffing, or social engineering support staff. Once inside, they change the email address on file to one they control, ensuring future notifications and password resets go to them instead of you. Then they disable the transfer lock, initiate a transfer to a registrar they control, and wait. You have at most about five days to stop the transfer, and less if the attacker can approve it from your account or email. If you miss that window, your domain belongs to them.

### The DNS Redirect

This attack is faster and stealthier than transfer hijacking. After gaining registrar access, the attacker changes your nameservers to servers they control. Your domain now points wherever they want it - typically a phishing page designed to harvest your customers' credentials, or a malware distribution site. Because DNS changes propagate based on TTL settings, this attack can affect visitors worldwide within minutes or hours. By the time you notice something's wrong, your customers have already been exposed.

### The Insider Threat

More subtle attacks come from within. A disgruntled employee with domain access might make small changes over time, positioning for a larger attack or preparing to sell access. Sometimes they simply lock out legitimate administrators as revenge. These attacks are harder to detect because changes happen gradually and may appear to be routine administrative activity.

### The Registrar Breach

Rare but devastating, registrar-level breaches affect multiple customers simultaneously. When attackers compromise the registrar's own systems, they can modify domain records without any activity showing up in your account. You receive no notification because, from your perspective, nothing happened. These breaches make external monitoring essential - you can't rely on the compromised system to alert you about its own compromise.

## The Signals That Indicate Hijacking

Each type of attack creates detectable signals. Knowing what to watch provides your best chance of catching an attack in progress.

### Nameserver Changes

Any modification to NS records warrants immediate attention. Normal nameserver changes happen when you're migrating DNS providers or adding secondary DNS for redundancy - in both cases, you initiated the change and know it's coming. Suspicious changes happen without anyone on your team being responsible. Nameservers suddenly point to unknown providers. Changes occur outside business hours or during holidays when attention is minimal.

Monitoring should alert instantly when nameservers change. The alert should show both the previous and current configuration so you can immediately assess whether the change is legitimate.

To establish the baseline you are comparing against, or to check a domain right now if you suspect something already moved, run it through the [free nameserver lookup](/tools/nameserver-lookup). It shows the current NS records alongside the DNS provider operating them, which is usually the fastest way to spot delegation pointing somewhere it should not.

### LastUpdated Timestamp

Most domain records include a last updated date. It moves when nameservers, status codes or the registrar change. Contact changes do not always show there, and contact data is usually hidden, so turn on your registrar's own account alerts for those.

If this date changes and nobody on your team did anything, find out why. It can be the registrar's own maintenance or a renewal, but it can also be someone else at work.

### Status Flag Changes

Domains have protection flags that prevent unauthorized changes. The `clientTransferProhibited` flag prevents transfers without explicit approval. The `clientUpdateProhibited` flag prevents record changes. The `clientDeleteProhibited` flag prevents deletion.

Removing these flags is often the first step in a hijacking attack. The attacker needs to disable protections before they can transfer or modify the domain. If protection flags disappear without your knowledge, an attack may already be in progress.

Normal flag removal happens when you're legitimately transferring registrars or making administrative changes. Suspicious removal happens without corresponding action on your part, especially if multiple protection flags disappear simultaneously.

### Registrant Contact Changes

Attackers often change the email address associated with a domain as an early step in taking control. Once they control the contact email, password resets and transfer confirmations go to them. Changing the registrant name can affect ownership claims if disputes arise later.

Watch for any contact change you didn't initiate, especially changes to free email providers like Gmail or Outlook, or subtle modifications to organization names that might not immediately look wrong. Because public records usually hide contact data, look for these in your registrar account and its alert mails.

### Transfer Status

When a domain enters `pendingTransfer` status, you have at most about five days to stop an unauthorized transfer, and less if the attacker can approve it. Most registrars send transfer notifications, but these can be missed due to spam filters or email address problems. External monitoring that detects transfer status changes provides independent confirmation that something needs immediate attention.

## Building a Detection System

Catching hijacking attempts requires active monitoring, not periodic manual checks that happen too late.

Start by establishing a baseline for each domain. Document the expected nameservers, expected status flags, expected registrar, and expected contacts. Store this baseline somewhere accessible so you can quickly compare against current state when alerts fire. Any deviation from baseline triggers investigation.

Configure monitoring to alert on changes to critical fields. Nameserver changes require immediate alerts regardless of time of day. Status flag changes, especially removal of protection flags, need prompt notification. Unexpected modifications to the lastUpdated timestamp indicate something changed even if you don't know what. Registrar changes indicate transfers that may or may not be legitimate. Even expiration date changes deserve attention - the date moving backward shouldn't happen and might indicate tampering.

Scale check frequency based on domain criticality. Your primary business domain should be checked every four to six hours with immediate SMS alerts for any change and multiple team members notified. Important secondary domains can be checked every twelve to twenty-four hours with email and Slack alerts. Standard domains can be checked daily with email alerts and regular review.

For hijacking detection, alerts must reach the right people immediately. SMS is appropriate for critical domains because someone may need to wake up and respond. A phone tree with automated escalation handles after-hours incidents. Team chat channels provide visibility across the organization. Email creates a documentation trail for post-incident review.

## Response Playbook

When alerts fire, having a plan means the difference between stopping an attack and becoming a victim.

Within fifteen minutes of an alert, verify whether the change was authorized. If anyone on your team made the modification, you can stand down. If not, contact your registrar's emergency line immediately. Lock the account if you still have access, and begin documenting everything - you may need records later for legal or law enforcement purposes.

Within one hour, assess the scope of what changed. If possible, revert unauthorized changes before they propagate further. Rotate all registrar credentials and enable additional authentication. If the breach appears serious, contact law enforcement.

Within twenty-four hours, conduct a full security audit to understand how access was compromised. If customer data may have been exposed, begin notification procedures. Implement additional monitoring to catch any residual attacker access. Hold a post-incident review to prevent similar incidents.

## Real-World Hijacking Examples

In February 2015, attackers using the name Lizard Squad hijacked lenovo.com by breaking into its registrar, Webnic. Visitors were sent to a slideshow of webcam photos, and the attackers changed the mail records so they could intercept email sent to Lenovo. Lenovo's own account security could not have stopped it, which is why monitoring from outside the registrar matters. Brian Krebs [told the story at the time](https://krebsonsecurity.com/2015/02/webnic-registrar-blamed-for-hijack-of-lenovo-google-domains/).

In August 2013, the Syrian Electronic Army changed the DNS of nytimes.com through a phished reseller login at the registrar Melbourne IT. The site was unreachable for many readers for hours.

In November 2014, the DNS records of craigslist.org were changed at a registrar, and visitors landed on another site. The records were fixed the same night, but many providers kept the false ones cached for hours.

In all three cases the nameserver or DNS records changed first. An alert on that change would have given the team an early warning.

## Integration with Domain Intelligence

Exit1 covers part of this. A DNS check on your domain's NS records alerts you by email or webhook when the nameservers change. DNS checks start on the Indie plan. Domain Intelligence (Nano and Pro) shows the registrar, nameservers, status codes and last updated date for each domain, and alerts you before the domain expires. It does not alert on changes to those fields, so compare them with your baseline yourself.

Combined with uptime monitoring, you see both a nameserver change and its effect on your site.

## Prevention Plus Detection

Detection is your last line of defense. Prevention should come first.

Secure your registrar account with a strong unique password and hardware-based two-factor authentication rather than SMS codes, which can be intercepted through SIM swapping attacks. Enable all available registrar account alerts. Limit account access to only those who genuinely need it.

Keep all protection flags enabled at all times. The `clientTransferProhibited` flag should always be active unless you're legitimately transferring. The `clientDeleteProhibited` flag prevents accidental or malicious deletion. The `clientUpdateProhibited` flag can be enabled when you're not making changes, though it requires more active management.

For truly critical domains, consider registry-level locks. These require out-of-band verification, often a phone call with identity verification, before any changes can be made. They're more cumbersome for routine administration but significantly more secure against sophisticated attacks.

And always maintain monitoring. Automated checks for unauthorized changes, multiple alert channels, clear escalation procedures, and regular testing of detection systems ensure you'll know when something goes wrong. Run a quick [domain expiration checker](/tools/domain-expiration-checker) lookup to verify your domain's current registration data and spot anything unexpected.

## The Bottom Line

Most domain hijacking can be prevented or caught early. Attackers often get in with a stolen or phished login, not a clever exploit, and they gain time when nobody is watching.

Monitor for unauthorized changes. Alert immediately when they occur. Have a response plan ready. The difference between a near-miss and a catastrophe can be just a few hours of detection time.

Don't give attackers those hours.

---

## Recommended Reading

- [Understanding Registry Status Codes](/blog/registry-status-codes-business-guide) - What those status flags mean
- [Is Your Domain Really Secure?](/blog/domain-transfer-lock-security) - Transfer lock best practices
- [Free Domain Expiration Checker](/tools/domain-expiration-checker) - Verify domain registration data instantly
- [Free Nameserver Lookup](/tools/nameserver-lookup) - Spot delegation pointing somewhere it shouldn't
- [Domain Intelligence Feature](/domain-intelligence): Domain expiry alerts and registration details
