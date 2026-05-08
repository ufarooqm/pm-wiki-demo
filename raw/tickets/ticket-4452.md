# Ticket #4452
**Date:** 2026-04-24 16:22
**Customer:** SOC manager, Fortune-100 financial services
**Severity:** P2

Asked co-pilot to "contain" a suspected compromised OAuth app token. Response: "Contain action unavailable for this alert source." No explanation, no fallback path, no link to a manual remediation runbook. Manager had to dig through internal docs to find the revoke flow.

Customer comment: "Why is this disabled? If it's a policy decision say so. If it's a bug fix it. Either way, surface the manual path."

**Tagged:** triage-flow, soc-copilot, contain-disabled, OAuth
