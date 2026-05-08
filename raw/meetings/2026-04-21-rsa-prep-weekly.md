# RSA Prep — Weekly
**Date:** 2026-04-21
**Attendees:** Maya Reyes, Priya Patel, Marcus Liu, mfarooq, Sarah Kim, James Okafor
**Format:** Granola transcript + decisions

## Key decisions

- Alert triage flow rework is in scope for RSA (May 11-15).
- Detection rule migration delayed pending capacity review by Friday.
- mfarooq owns the triage co-pilot side; Sarah owns Prisma Cloud findings handoff.

## Action items

- [ ] mfarooq — scrub triage co-pilot prompt with James, target review by Tues 4/23.
- [ ] Marcus — eng capacity tradeoff doc by Friday.
- [ ] Priya — flag to Maya if we slip.

## Notes

Maya opened by emphasizing RSA is **three weeks away** and the CEO keynote is built around the AI co-pilot story. CrowdStrike's last earnings call called out Charlotte AI as a competitive moat — Maya wants Cortex's co-pilot demo "tight enough that the booth team can hand a laptop to a hostile CISO without flinching." Specifically called out OAuth and SaaS-source alerts as areas where last quarter's NPS dipped.

Marcus raised eng capacity concern — the rule migration and the triage rework are colliding. Priya suggested deciding by Friday.

James is starting wireframes for the co-pilot conversation flow Friday.

Sarah raised that Prisma Cloud findings will increasingly route into Cortex via the new ingestion bridge — needs cross-team coordination so the co-pilot doesn't choke on cloud-native alert shapes.
