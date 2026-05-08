# #eng-cortex

Engineering channel for the Cortex security operations platform.

---

[2026-04-22 11:32] @marcus.liu
detection rule migration — design doc is in linear, looking at 3-week effort to move legacy rules off the old engine. need to start before RSA if we're doing it.

[2026-04-23 14:08] @alex.rivera
co-pilot quality — 6 escalations in 24h, all OAuth / SaaS-source alerts. pattern: co-pilot can't categorize cloud alerts and bails out. data is in linear.

[2026-04-23 14:19] @marcus.liu
@alex.rivera that's a pattern. cluster?

[2026-04-23 14:22] @alex.rivera
yep. opened linear ticket COR-4471. tagging mfarooq.

[2026-04-25 18:44] @marcus.liu
mfarooq — ping me when you're free. need to talk rule migration vs. triage flow tradeoff. friday's standup is too late if we want eng to start monday.

[2026-04-25 18:45] @marcus.liu
(also still waiting on your reply to my dm from friday)
