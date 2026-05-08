---
status: HOT
last_updated: 2026-04-26
sources: 7
---

# SOC Co-Pilot Quality Cluster

Emerging customer-impact cluster — the triage co-pilot mishandles alerts whose source is OAuth / SaaS / cloud-identity. **7 escalations in 48h.**

## Pattern

Common shape across escalations:
- Alert source is a SaaS app OAuth grant (Microsoft Graph, Google Workspace, Slack, Okta) or a cloud-identity event.
- Co-pilot does ONE of three things: bails out ("I don't have a category for this alert source"), drops the most relevant earlier event from its summary, or recommends "contain" while the contain action is disabled with no fallback.
- Net effect: analyst either escalates manually (annoyed) or trusts a confidently-wrong recommendation.

## Severity

- 1 P1 (#4470 — Fortune-50 bank near-miss, dropped event)
- 5 P2 (functional but degraded)
- 1 P3 (recoverable — co-pilot guessed wrong but senior analyst caught it)

## Connected topics

- [[alert-triage-flow]] — root cause shared (this is the underlying cluster behind the triage rework)

## Sources

- raw/tickets/ticket-4421.md through ticket-4474.md
- raw/slack/eng-cortex.md (Alex 4/23)
- raw/meetings/2026-04-23-secops-team.md

## Open questions for next ingest

- Is this new in Q2 or has it been simmering since Q1 release? ([[Alex-Rivera]] pulling data)
- Are there matching escalations on [[Sarah-Kim]]'s Prisma Cloud findings side?
- Does [[detection-rule-migration]] interfere with the fix path?
