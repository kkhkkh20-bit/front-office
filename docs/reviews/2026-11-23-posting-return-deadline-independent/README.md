# Independent PR #354 refresh

The original posting-return deadline fix is prepared independently against main `9c911a07`. Normal merge `8a7befbe0ce12197abac4b4b3e2e43ff6817bd1b` preserves both main and original PR head `c0b10018fd43a839b821916addc292c2e05aa58c`, so the original PR branch can advance without rewriting history. The prior release-bundle candidate `6aead79a` and its receipts remain separate backups.

The root-reviewed shared test-only baseline `4319290ec23370492745434b532d27526127aba1` is additionally merged normally. It changes five shared check scripts plus its report, with no product/index change. The runtime diff from main still contains exactly the two approved original files: `35_abroad.js` and `25_gm_events.js`. The original dedicated workflow, inbox test, five rule scenarios and historical PR evidence are retained. No other pending feature source or patch-note feature was imported. This is a bug fix.

## Behavior and proof

A rejected adjustment or cap-blocked accepted adjustment creates its next decision using the remaining original negotiation time. On the deadline itself, numeric zero means today. Other false/default/positive expiration values retain their original behavior. Old-save repair synchronizes only unfinished decision/mail dates to a finite existing demand deadline; it neither extends an expired right nor runs the daily expiration path during loading. Completed events and demands without a finite deadline remain untouched.

Before the product patch, the original five scenarios on current main produced four failures: reissued deadline 1081 versus original 1068, stale old-mail date, cap-rejection extension, and zero-day expiration becoming five days. The missing-deadline control already passed. After the original two-file patch, all five passed on Node 24 and Node 20. The normal merge has the exact same tested engine bytes.

The unchanged Node 20 inbox test at 390px clicked the actual adjustment button on the final day. It observed decision deadline=actual deadline=1068, displayed December 4, retained priority rights, two remaining choices, no horizontal overflow and no page errors.

Module order remains unchanged: event support loads before overseas-market routines. Runtime callers are daily overseas processing and the existing decision handler; save loading already reaches state repair through `ovsPostFix`. No save schema or new field is introduced. An AST audit finds unchanged main-R call counts (35_abroad: 27→27; 25_gm_events: 11→11). Of 46 explicit event-expiration call sites, none uses a literal zero; other dynamic sites enforce a positive minimum or use the existing positive owner-window constant. The new return-deadline expression is the intended zero-day path.

## Current receipts

- Build twice: PASS; static: PASS, 9115 declarations.
- Original deadline rules: 5/5 PASS on Node v24.22.1 and v20.20.2.
- Original posting/migration workflow groups: 7/7 PASS on Node 20, exactly three posting-return and four 11-09b scenarios.
- Node 20 inbox UI: PASS, 390px, actual click and original deadline/rights assertions.
- Full current-main unit suite on Node 24: 154/154 PASS, 0 skips, 0 failures. The larger bundle's additional unit files are excluded.
- Node 20 unit suite: exit0, 91 pass and 63 pre-existing SQLite-version skips; this is not claimed as the no-skip receipt. Node 24 supplies the complete 154-test receipt. A dedicated tmpfs TMPDIR accommodated the actual deployment-bundle test and was removed afterward.

Raw current evidence is retained in `/workspace/work/posting-return-deadline-independent-1123/`. Engine SHA256: `6fcf3e7f067a29c5d63dba37f67be49fdef2f55bd9fa0c603ed316faa81020ef`.

## Original common-CI blockers: shared harness ownership

[Original CI job](https://github.com/kkhkkh20-bit/front-office/actions/runs/44914461691/job/136876978057) failed the trade-listing paired reference and scouting #77 fixture; original rules 16/16 and dedicated posting checks succeeded. Shared repairs were prepared and independently reviewed separately by root, then merged as the explicit test-only baseline above. They introduce no additional product behavior.

The current original trade script reproduced 1/22 failures. Its supposed historical evaluator copied only the wrapper, which still called the live `evalTrade0`: repeated/anchored/fixed quotes were all 1.335176. An observation-only intermediate reference that also copied the implementation restored the real anchor: 1.816790−1.335176=1.926454×25%. The former comparison against ordinary listing price 3.143602 still failed because current ordinary-listing policy changed independently. This provides exact causal evidence for the existing shared reference/anchor repair; no trade coefficient or threshold was changed here.

The unmodified scouting script naturally passed 15/15 locally; this is not described as reproducing the original CI failure. An independent identical-state control changed only age: 22 produced the initial 76-point draft report, 29 produced the current 48-point report and 35 the current 44-point report. The engine explicitly limits initial-report reuse to age<29. The shared fixture needs an eligible young player, retaining the original 76 assertion and historical labels. Unrelated scouting-cache changes were not imported.

The temporary reference experiment was preserved outside the repository and restored afterward. Feature merge `8a7befbe` itself contains no shared harness repair. The current candidate explicitly merges root baseline `4319290e`; root owns its separate gameplay verification and this report makes no claim about that check's terminal result. No remote write, ready transition, merge to main, deployment, broad rule suite or long-season simulation is claimed by this receipt.
