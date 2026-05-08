---
name: ingest
description: Take a new source (pasted text OR a file path) and compile it into the wiki — update topic and people pages, refresh index, append to log.
---

# Ingest Skill

Triggered two ways:
1. **Pasted content** — user pastes a Slack message, ticket, meeting note, etc., directly into chat.
2. **Existing file** — user points at a file already in `raw/` (or in `_demo-stage/`).

## Steps

1. **Identify the source.**
   - If the user pasted text: ask one quick clarification only if ambiguous (channel? sender? type?), then save the content to the right place under `raw/` (e.g. `raw/slack/<channel>.md` for a Slack msg, `raw/tickets/ticket-NNNN.md` for a ticket). Use existing folder conventions.
   - If a file path: read it directly. If it's in `_demo-stage/`, move it into the right `raw/` subfolder first.
2. **Read** the new source file in full.
3. **Identify** what it's about:
   - Which **topics** does it touch? (existing in `wiki/topics/`, or new?)
   - Which **people** are mentioned? (existing in `wiki/people/`, or new?)
   - Are there **decisions** stated or implied? (existing or new?)
   - Are there **action items** for the user (me) or for others?
4. **Update** existing wiki pages:
   - For each topic page touched: add the new info, link the source path, update `last_updated:` and `sources:` count, escalate `status:` to HOT if multiple recent signals converge.
   - For each people page touched: add to "Recent activity," update "Open with me" if a new ask, update gravity if a clear pattern shift.
   - For each decision page: note new evidence or contradictions.
5. **Create** new pages if needed (with proper frontmatter).
6. **Update** `wiki/index.md`:
   - Add new pages.
   - Bump topics to HOT if conditions met (multiple signals in 48h, gravity 2.0+ source).
   - Add a one-line entry to "Recent (last 7 days)."
7. **Append** to `wiki/log.md` at the top:
   ```
   ## [YYYY-MM-DD HH:MM] ingest | <source-path> — <one-line summary>
   - updated [[page]] — what changed
   - created [[new-page]] (if any)
   ```
8. **Report back** to the user: a 2-3 line summary — what landed, which pages updated, any new questions worth a follow-up.

## Conventions

- Always use `[[wikilinks]]` for cross-references (Obsidian-readable).
- Keep wiki page edits surgical — don't rewrite, just add and link.
- Cite source paths from `raw/` so the wiki stays grounded.
- Don't invent gravity scores; use the existing frontmatter unless evidence justifies a change (and explain why in the log).
