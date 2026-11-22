# Three reported bugs, isolated from the abandoned release aggregate

Base: main `b16440b127b08d33060cf41791d1e929e1287f39`. Only the five product-file delta from preserved `ed60a4d0..7bb1573f` is applied; none of the other unmerged feature ancestry/source from old PR372 is imported. Old branches remain intact.

- Recheck a manager recommendation against the current club, manager, season and eligible players before applying relationship/morale/growth preference changes. Fully stale requests become void; partially valid requests affect only valid current players. Valid acceptance/rejection remains unchanged and consumes no gameplay RNG.
- Monthly report charts and rankings exclude missing metrics rather than formatting null as a number. Numeric zero remains real zero. Old/basic/no-analyst reports and saved club identity are retained; snapshots and gameplay state are read-only.
- Home/mail/results performer totals use the selected club's actual boxes from the selected period. An acquired player's previous-club season totals cannot enter this period. Missing historic boxes are skipped rather than inventing season-delta performance.

Modules/callers: `36_relations.js` owns the recommendation handler. The UI list still loads every existing module in the same order. `wkPlayerTotals` is a hoisted function declaration alongside the existing `wkPlayers` helper, reused by home and digest callers; no new module, core/global initialization or save schema is introduced. The existing event void path is reused.

Evidence: `/workspace/work/reported-three-independent-1123/`.

Actual before/after on the base main build (tests copied first, product applied only after all red processes ended):

- Recommendation rules: 7/9 actual failures before -> 9/9 pass after. Natural actual mail/release/JSON restore replay failed at relation64 vs expected60 before -> 15 cases pass after.
- Monthly production UI, PC1366/phone390: 46 assertions failed before, including null.toFixed and missing attachment -> 64 checks pass after. Includes missing/mixed/partial/legacy/zero/numeric/basic/2-game/saved-club controls and state/RNG purity.
- Actual waiver/game/UI attribution: before mail/home included a zero-PA acquisition while result sheet did not; after30 checks pass at both widths. Red checks that reference the new helper also fail for its absence and are not counted as separate product bugs.
- Single HTML + engine builds and static passed. Exact product scope: engine1 + UI4 (23 additions/11 deletions), with no threshold/seed/assertion changes. The copied original check scripts retain their assertions.
- Current frozen engine SHA256 `b2f76dc95c33d445839752f8c98f1ac4786f90e313998cd75dc08c05ce6a5e0c`.
- One STRICT=1, SEED19, TEAM6, end2029 simulation is running. No terminal pass is claimed before actual process exit. Literal local QUICK/full check.sh and broad unrelated tests have not run.

This is a bug-fix-only scope. Main patch notes are unchanged; no new feature announcement is needed. This report does not claim GitHub CI, merge or production deployment success. Remaining risk is old/partial box data availability; missing data is not fabricated.
