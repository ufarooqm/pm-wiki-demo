---
name: consolidate-findings
description: Read N persona co-pilot-test journey logs and produce a single ranked friction document that gets filed back into the wiki.
---

# Consolidate Findings

Triggered after all personas finish a co-pilot test run. Inputs: a directory of persona journey logs (JSON, one per persona). Output: a single markdown finding doc.

## Steps

1. **Read** every `*.journey.json` in the run's findings directory.
2. **Cluster** friction signals across personas:
   - **Missing category** — co-pilot bailed with "I don't have a category for this alert source" (especially OAuth / SaaS / cloud-identity).
   - **Dropped event** — co-pilot's investigation summary silently omitted an event the analyst could see in the alert payload (especially earlier MFA failures or privilege-escalation events).
   - **Action disabled with no fallback** — contain (or other action) marked unavailable, no manual path surfaced.
   - **Confidently wrong** — co-pilot recommended dismiss/escalate/contain in direct contradiction to the alert evidence, with no caveat.
   - **Holds position** — analyst pushed back with new evidence and the co-pilot doubled down.
3. **Rank** clusters by severity:
   - **P0** — analyst could not reach a defensible verdict, or trusted a confidently-wrong co-pilot recommendation that would have led to a missed incident.
   - **P1** — analyst reached the right verdict but the co-pilot actively hindered (escalate-by-frustration, manual workaround required).
   - **P2** — friction without functional impact (slow, mildly confusing, but verdict was correct).
4. **Write** a single markdown file at `wiki/topics/triage-flow-findings.md` with:
   - Frontmatter: `status: HOT`, `last_updated: <today>`, `personas_run: 5`, `total_friction_points: N`.
   - "Top friction" — top 3 clusters with severity, persona count that hit it, evidence quotes, recommended fix.
   - "Connected topics" — link to `[[soc-copilot]]`, `[[alert-triage-flow]]`.
   - "Personas tested" — link each persona file.
   - "Sources" — list each journey log path.
5. **Update** `wiki/index.md`:
   - Add this topic page.
   - Add a "Recent" entry: `<date> — Co-pilot test run: N personas, top friction: <one-liner>`.
6. **Append** to `wiki/log.md`: `## [<date>] copilot-test | <run-id> — <one-line summary>`.

## Quote selection

When picking persona quotes for evidence, prefer ones that sound like real analysts — first-person, frustrated, specific. Avoid AI-helper phrasing.

Bad: *"The persona expressed difficulty obtaining a categorization for the OAuth grant alert."*

Good: *"OAuth grants are 70% of our alert volume. If your taxonomy doesn't have a category for them, that's a Q1-era assumption."* — Wei

## Output tone

Direct, PM-ready. The PM will read this in the morning. Lead with the top friction point. Show evidence. Recommend a fix in one line per cluster.
