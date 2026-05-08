# Ticket #4467
**Date:** 2026-04-25 02:33
**Customer:** Tier-1 analyst, MSSP overnight shift
**Severity:** P3

Co-pilot recommended "dismiss as benign" on an OAuth alert because user geolocation matched their travel calendar. Co-pilot did not surface that the third-party app the user granted was flagged in a public threat-intel feed two days prior. Senior analyst flagged it as a confidently-wrong recommendation on shift handoff.

**Tagged:** triage-flow, soc-copilot, confidently-wrong, OAuth, threat-intel
