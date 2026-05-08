---
status: HOT
last_updated: 2026-04-27
sources: 13
---

# Alert Triage Flow (Cortex Co-Pilot)

The triage co-pilot helps a SOC analyst work through an alert: categorize the source, summarize related events, recommend a next action (escalate / contain / dismiss). Current focus: edge cases that hurt last quarter's NPS vs. CrowdStrike Charlotte AI.

## Why this is hot

[[Maya-Reyes]] has flagged the triage co-pilot **three times** in 5 days (4/21 RSA prep, 4/25 #leadership-security x2, 4/26 morning x2). She wants weekly status through RSA (May 11-15). Sundeep (CISO Advisory Board lead) is asking her for a clean comparison story against Charlotte AI on the SaaS / OAuth attack surface.

Customer impact compounding — Tom's field SE team forwarded **4 P1 escalations** on the co-pilot 4/25 (one is a Fortune-50 bank near-miss), and **2 more** OAuth-flavored tickets through 4/26 morning.

## Connected topics

- [[soc-copilot]] — root cause shared with the emerging escalation cluster (OAuth / SaaS co-pilot gaps)
- [[detection-rule-migration]] — competing for eng capacity (decision pending Friday)

## Action items (open)

- [ ] **Sundeep readout 1-pager** — top 3 risks + mitigation, OAuth/SaaS handling emphasis. Draft to [[Maya-Reyes]] by EOD Sun 5/3; readout Mon AM 5/4 with [[Marcus-Liu]] (per 4/27 DM)
- [ ] Weekly status doc, every Friday → [[Maya-Reyes]] (committed 4/24)
- [ ] Rollback plan for the co-pilot by 4/30 → me
- [ ] Design review with [[James-Okafor]] — Tues 2pm
- [ ] Coordinate with [[Tom-Anderson]] on triage tag for OAuth+SaaS co-pilot escalations

## Sources

- raw/meetings/2026-04-21-rsa-prep-weekly.md
- raw/meetings/2026-04-24-1on1-maya.md
- raw/slack/leadership-security.md (4/21, 4/25, 4/26)
- raw/slack/dms/maya.reyes.md (4/27)
- raw/tickets/ticket-4421.md through ticket-4474.md
