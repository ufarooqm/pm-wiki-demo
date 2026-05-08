# Ticket #4445
**Date:** 2026-04-24 11:47
**Customer:** Tier-2 analyst, MSSP, mid-market client tenant
**Severity:** P2

Co-pilot's investigation summary on a Slack OAuth alert silently dropped the most relevant earlier event — a failed MFA challenge from the same IP 18 minutes prior. Analyst caught it manually by pivoting in raw logs. No error from co-pilot, no warning that the timeline was truncated.

Customer comment: "If our T1s trust the summary, they will close this as benign. The MFA failure is the lede."

**Tagged:** triage-flow, soc-copilot, dropped-event, OAuth
