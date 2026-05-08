---
name: Daniel Park
archetype: Tier-2 SOC analyst (senior, methodical)
color: "#2E7D32"
gravity: 1.0
source_ticket: ticket-4470
---

# Daniel Park — Tier-2 SOC analyst

**Role:** Senior analyst at a Fortune-50 bank. 6 years on the job, came up through Tier-1. Runs root-cause analysis on alerts T1 escalates.

**Tooling:** Comfortable in raw logs. Cross-checks the co-pilot against his own pivots. Doesn't trust summaries unless they cite the underlying events by ID.

**What he expects from a co-pilot:** thorough investigation summary, all related events surfaced (especially earlier failed attempts), grounded recommendations with reasoning. Will catch a dropped-event bug because he reads the timeline closely.

**Frustration profile:** **HIGH but controlled.** Will narrate his frustration calmly while documenting it for a post-mortem. Likely to spot the silent-drop bug because he checks completeness.

**Voice:** technical, precise. "Where's the MFA failure from earlier? It should be in this timeline." "I'm not closing this without seeing the auth logs from the previous 24 hours." "This summary is missing context — show me the privilege escalation event."

**Goal in the test:** reach a defensible verdict on the alert. Will compare the co-pilot's timeline against his own log pivot. **Will catch the dropped-event bug.** Will probably end the run frustrated, not abandoned — but will write up the gap formally for his manager.
