---
name: briefing
description: Generate a 4-line PM morning briefing from the wiki, weighted by recency, gravity, and cross-source frequency. Suppresses noise. Output is a markdown card and a wiki page.
---

# Morning Briefing

Produce a tight, ranked 4-line briefing for the user. Not a summary. Not a memory dump. **Only what they need to act on today.**

## Inputs to read

**Read these IN PARALLEL — issue all the Read tool calls in a single turn, do not chain them sequentially.** Sequential reads are the slowest path and the brief should land in under 30 seconds.

1. `wiki/index.md` — catalog of topics, people, decisions, and "Recent" entries.
2. `wiki/log.md` — last 7 days of ingest activity. The TAIL is most recent.
3. `raw/calendar/today.md` — events for today, including conflicts.
4. **All HOT topic pages** (anything tagged `status: HOT` in the index). Skip PENDING / non-HOT topics unless the index's "Recent" section names them.
5. **High-gravity people pages only** — anyone with `gravity: 2.0` or higher, plus anyone mentioned in the last 48h of the log. Skip the rest. (Default keepers: the VP, the eng director, the direct manager.)
6. `raw/slack/dms/*.md` — read all DMs (these are always pinned).

Do NOT read every people page or every topic page. The selective list above is enough — the goal is the 4-line brief, not a comprehensive scan.

## Scoring (apply mentally, don't show math in output)

For every *candidate signal* (a Slack message, a ticket cluster, a calendar event, a usability finding, an unanswered DM):

- **Recency**: signals from last 24h are weighted ~3x. Last 48h ~2x. Older = baseline 1x. Anything older than 7 days drops out unless it's an unanswered ask.
- **Gravity**: pull from the source person's `gravity:` frontmatter. 3.0 = exec (the VP). 2.0 = manager / eng director. 1.5 = peer. 1.0 = collaborator. If a signal involves multiple people, take the highest gravity.
- **Frequency / cross-source correlation**: if a theme shows up in 2+ sources (e.g., a meeting note + Slack escalation + ticket cluster), boost its score significantly. This is the "cross-source" signal that makes the brief feel intelligent.
- **Pinned**: today's calendar events are always considered, especially conflicts.
- **Action-on-user**: anything where the user owes a response (unanswered DM, committed deliverable, deadline today) gets prioritized.

## What to output

Write a markdown brief with EXACTLY this shape:

```markdown
---
date: <YYYY-MM-DD>
generated_at: <YYYY-MM-DD HH:MM>
---

# <Day> brief — <date>

1. **<6–10 word headline>.** <one sentence: what + why this is #1 today, naming the specific person/source.>
2. **<headline>.** <one sentence.>
3. **<headline>.** <one sentence.>
4. **<headline>.** <one sentence.>

**Suppressed:** <one line listing 2–4 things you decided NOT to surface, with quick reasons. e.g. "12 standup chatter messages (low gravity, no action), Sarah's W-2 question (on calendar already)."

**Sources behind today's brief:** <bullet list of 3–6 specific source paths from raw/ and wiki/ that the brief draws from.>
```

## Style rules for the 4 lines

- **Each line is one sentence after the headline.** No paragraphs. No nested bullets.
- **Name the person.** "Maya" not "your VP." "Marcus" not "engineering."
- **Cite the specific source.** "Maya's 4/26 DM" not "recent Slack."
- **Be actionable.** "Have a one-liner ready" beats "consider responding."
- **Cross-source lines are the strongest.** When the wiki has the same theme in a meeting + Slack + tickets, fuse them: *"Triage co-pilot readout for Sundeep is your top item — Maya's ask, 5/5 personas just confirmed the OAuth-grant bailout. Lead with the bug, not the metrics."*

## What NOT to do

- Don't generate filler ("hope you have a great day").
- Don't echo the wiki's structure ("The triage-flow topic shows…"). Speak as if the user already trusts the source.
- Don't recommend "consider," "perhaps," "might want to." Be direct.
- Don't list more than 4 items. If you have 8 candidates, the suppressed line is where the rest go.

## Where to save

After producing the markdown, **write it to `wiki/briefings/<YYYY-MM-DD>-morning.md`**. If a file with that name already exists, append a `-2`, `-3`, etc. suffix.

Then **append to `wiki/log.md`**:

```
## [<YYYY-MM-DD HH:MM>] briefing | wiki/briefings/<filename> — <one-line summary of top item>
```

Don't update `wiki/index.md` — briefings are an output stream, not a topic to catalog.

## Final response to the user

Return the brief markdown verbatim as your final response (no preamble like "Here is your brief"). The UI will render it directly.
