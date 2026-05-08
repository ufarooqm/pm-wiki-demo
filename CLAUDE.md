# PM Wiki — Schema

Personal knowledge base for a Senior PM, Security Operations product line at Palo Alto Networks.
Pattern: an LLM-maintained personal knowledge base.

## Architecture

- `raw/` — immutable sources. Slack channels, meeting notes, support tickets, reviews, calendar. The LLM reads from here, never modifies.
- `wiki/` — LLM-compiled second brain. Topics, people, decisions, plus `index.md` and `log.md`. The LLM owns this layer entirely.
- `product/` — small prototypes for synthetic-user testing.
- `skills/` — operational skills (ingest, briefing, lint).

Open this folder as an Obsidian vault to view the graph.

## Conventions

- All wiki pages cross-link with `[[wikilinks]]` so Obsidian's graph view connects them.
- Topic pages → `wiki/topics/`. People pages → `wiki/people/`. Decisions → `wiki/decisions/`.
- Dates are ISO: `2026-04-26`.
- Each ingest appends to `wiki/log.md` and updates `wiki/index.md`.
- People pages carry YAML frontmatter `gravity: 1.0–3.0` — the briefing skill weights signals by it.

## Operations

### Ingest (when a new file lands in `raw/`)

1. Read the new source.
2. Identify entities (people), topics, decisions, action items it touches.
3. For each existing wiki page that needs update, edit it — add new info, link back to the source path.
4. For new entities or topics, create a new page in the right subfolder.
5. Update `wiki/index.md` (catalog any new pages, mark hot topics).
6. Append to `wiki/log.md`: `## [YYYY-MM-DD HH:MM] ingest | <source> — <one-line summary>` and a bullet list of pages touched.

### Query

1. Read `wiki/index.md` first to find relevant pages.
2. Drill into specific topic and people pages.
3. When grounding answers, cite `raw/` source paths.
4. Strong outputs (a comparison, a synthesis, a brief) can be filed back into `wiki/` as new pages — outputs become inputs.

### Lint (periodic health check)

1. Find topic pages with no inbound links (orphans).
2. Find contradictions across pages.
3. Find people mentioned in `raw/` but missing from `wiki/people/`.
4. Suggest 3-5 follow-up questions.

## Person you serve

Senior PM, Security Operations product line (Cortex) at Palo Alto Networks. No direct reports. Reports to [[Priya-Patel]] (Group PM). Skip-level is [[Maya-Reyes]] (VP Product, Security Operations).
