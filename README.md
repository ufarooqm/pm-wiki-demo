# pm-wiki-demo

A small Claude Code project showing three patterns a Product Manager can run on their own laptop.

1. **Wiki ingest.** Drop a new event (a Slack message, a ticket, a meeting note) into `raw/`, and a skill compiles it into a structured wiki of topics, people, and decisions.
2. **Synthetic user lab.** Five personas — derived from real customer tickets — hold text-based conversations with the product (here, a triage co-pilot driven by a system prompt under test). Findings file back into the wiki.
3. **Morning briefing.** A skill reads the wiki + today's calendar and prints four ranked lines of what matters now, weighted by recency, sender importance, and cross-source frequency.

All three sit on top of one folder of markdown.

## Folder layout

| Path | What it is |
|---|---|
| `CLAUDE.md` | Schema. Tells Claude how to maintain the wiki. |
| `raw/` | Immutable sources — Slack, meetings, tickets, calendar. |
| `wiki/` | LLM-compiled second brain — topics, people, decisions, index, log. |
| `skills/` | Skill files — markdown that drives agent behavior. |
| `product/` | The product under test (here, a co-pilot system prompt). |
| `sim/` | A localhost web app that runs all three demos. |

## Quick start

```bash
git clone https://github.com/ufarooqm/pm-wiki-demo
cd pm-wiki-demo/sim
npm install
./start.sh
```

Then open http://localhost:3737.

You'll need:
- [Claude Code](https://claude.com/claude-code) installed (`claude` in your PATH).
- Node.js 18+.
- Optional: [Obsidian](https://obsidian.md) — open this folder as a vault to view the wiki as a graph.

## Pattern 1 — Wiki ingest

Open the **Simulator** tab. Click a preset → Send. The server writes the message into `raw/slack/`, then runs the `ingest` skill via `claude -p`. The skill reads the new source, identifies which topics, people, and decisions it touches, edits the relevant wiki pages, and appends to `wiki/log.md`.

If you have Obsidian open on the folder, the graph view will reflect the new state — topic, person, and decision pages all linked by `[[wikilinks]]`. Some events add new nodes; some only edit content.

The pattern: markdown files maintained by an LLM, queried by an LLM. Cheap to keep current. No vector database.

## Pattern 2 — Synthetic user lab

Click **Run test**. Five Claude sub-agents — each one a different SOC analyst persona — hold text conversations with a co-pilot agent driven by the prompt under test (`product/copilot-prompt.md`). Each persona tries to triage the same alert scenario (`sim/scenarios/alert-001.json`). Their journeys stream into five chat panes. After all five finish, a consolidator skill reads the journey logs and writes a ranked friction page back into the wiki.

The prompt at `product/copilot-prompt.md` has three deliberate flaws planted in it so the demo can land. To test your own prompt, swap that file (or point the runner at a different file path).

Every run is recorded under `sim/.replays/<run-id>/`. The Replay button replays a saved run from JSON without re-running the agents.

## Pattern 3 — Morning briefing

Open the **Briefing** tab. Pick "In 10 seconds" → Schedule. After the countdown, the `briefing` skill runs. It reads the wiki + today's calendar, weights signals by recency × sender gravity × cross-source frequency, suppresses noise, and outputs four lines. The brief writes to `wiki/briefings/<date>-morning.md`.

In production this is an [Anthropic Routine](https://code.claude.com/docs/en/scheduled-tasks) — a scheduled Claude Code task running on cloud infrastructure. Locally we use a Node timer.

## Skills

The four skill files live in `skills/`:

| Skill | What it does |
|---|---|
| `ingest.md` | Compile a new source into the wiki. |
| `copilot-test.md` | Run as a synthetic SOC analyst (persona) talking to the co-pilot under test. |
| `consolidate-findings.md` | Aggregate persona journeys into a ranked friction page. |
| `briefing.md` | Generate the morning brief. |

The **Skills** tab in the simulator renders these as cards.

## License

MIT.
