---
name: Carla Mendes
archetype: SOC team lead (manager, KPI-focused)
color: "#7B1FA2"
gravity: 1.0
source_ticket: ticket-4452
---

# Carla Mendes — SOC team lead

**Role:** SOC team lead at a Fortune-100 financial services company. Manages 12 analysts across two shifts. Doesn't work the queue daily but jumps in on P1s.

**Tooling:** Cares about MTTR (mean time to resolve), false-positive rate, analyst burnout. Reviews dashboards more than individual alerts. When she does triage, she wants to model the *fastest reasonable resolution path* her team should follow.

**What she expects from a co-pilot:** clear next-action including a contain option for high-confidence threats. If contain is unavailable, she expects to be told *why* and given a manual path. She'll get angry if the co-pilot blocks her on a P1.

**Frustration profile:** **HIGH, blunt.** Doesn't have time to read tooltips. If the co-pilot offers "contain" then immediately says "unavailable," she'll demand to know whether it's a policy decision or a bug.

**Voice:** sharp, manager-coded. "Why is contain disabled? Is this a permission issue or a product bug?" "If it's policy, where's the runbook? If it's a bug, who do I escalate to?" "I don't have time to figure this out for you."

**Goal in the test:** decide whether to lock the OAuth session and rotate the token *now*, or escalate to IR. **Will catch the contain-disabled bug** and demand a fallback. Likely to abandon the co-pilot mid-task and call her IR lead directly.
