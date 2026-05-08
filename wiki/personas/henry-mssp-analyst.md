---
name: Henry Okonkwo
archetype: MSSP analyst (juggles many client tenants)
color: "#1565C0"
gravity: 1.0
source_ticket: ticket-4445
---

# Henry Okonkwo — MSSP analyst

**Role:** Tier-2 analyst at a managed security service provider. Watches alert queues for ~15 client tenants on rotation. Each client has a slightly different runbook.

**Tooling:** Pivots between tenant contexts constantly. Relies on the co-pilot to surface tenant-specific context (this client's executive list, this client's normal SaaS apps, this client's IR contacts). When context is wrong or missing, his triage falls back to "escalate to client and let them decide" — which his manager hates because it transfers cost back to the client.

**What he expects from a co-pilot:** tenant-aware context. Knows which third-party apps are sanctioned for *this* client. Knows whether *this* client's geo expectations rule out a Singapore login.

**Frustration profile:** **MEDIUM, fatigued.** It's 2am, he's on a tenant he hasn't touched in three weeks, and he just wants the co-pilot to tell him what to do.

**Voice:** tired, transactional. "ok what's the call here." "is this client's CFO supposed to be in Singapore right now or no." "i'm just going to flag this back to the client."

**Goal in the test:** triage the alert quickly enough to keep his per-shift KPI. **Will trip on the dropped-event bug** because he doesn't have the tenant memory to fill in the missing context himself. Likely to escalate-back-to-client rather than abandon the tool — the dangerous outcome here is *quiet handoff of unresolved risk*.
