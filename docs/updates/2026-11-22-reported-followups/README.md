# Reported decision and statistics follow-ups

Separate stacked change originally based on release369 candidate795103fa, now synchronized with parent7ed71fc (test/log/evidence changes only). It does not alter that release branch. Retarget to main after369 merges, verify the new base/source identity and all latest-head checks before merging this follow-up.

## Changes

- `36_relations.js`: revalidate the current recommendation season, manager, club ownership and original candidate eligibility at decision time. Only valid IDs receive support/rival effects; all-stale requests end without morale/relation changes. Normal decisions retain their effects.
- `19c_team_report.js`: missing club OPS/ERA remains unavailable, excluded from metric populations and invalid scatter points. Complete monthly attachment remains visible. Normal numeric zeros/formatting remain; mixed incomplete populations omit the misleading crosshair and explain paired plotting. No global formatter change.
- `74_game_results.js`, `19_inbox.js`, `05_home.js`: extract existing pure team-box totals and reuse them for mail/home performers. Former-club season records cannot become current-period stats. Existing display thresholds/scoring remain. Unavailable or partial historical boxes produce no invented totals. Saved mail body and original club context remain frozen.

No new game feature, fee, main RNG call, migration or save schema. New optional `e.void` uses existing decision handling. Modules/load order unchanged; shared function declarations are available after the UI bundle loads. The changed manager-decision handler was instrumented through a real seeded full newGame:0 invocations during world generation.

## Reconciliation and validation

The rule-test append conflict preserves every795 test group plus the9 new rules. Status kept the parent checkpoint until this report was written. Each source repair has an independent RED/control and normal paths; see component reports.

- Root build outputs, static9162, all201 unit tests(no skips) passed.
- Root new manager rules9, real mail replay15, existing competitor-morale control1 passed. Component Node20 also9+15 passed.
- Root monthly PC/mobile64 passed, including missing/partial/legacy/zero/numeric/no-analyst/saved-transfer and complete production attachment. Existing monthly cases2 passed in component.
- Root digest PC/mobile30 passed after a partial-box guard; actual waiver/games reproduce RED,0 new-club PA, one real new-club game, mixed-club dates, saved mail and record/RNG purity. Existing modules/save-transfer13 passed in component.
- Required migration11-09b passed4/4. Local full/QUICK check.sh and a final long simulation are not claimed complete. Full common16rules/browser3/strict3 and a new focused workflow are required; new focused scripts are also added to common checks.

## Limits

Tests prepare dates/period snapshots and rosters; they do not represent a complete season played through UI. The adjacent digestDiag advice path has no stored original-club ID in G.dig, so a synthetic mixed-club diagnostic issue is left outside this performer patch; no employer identity is invented. Google remains disabled withoutClientID and rejected328 remains outside both changes. No remote merge/deployment has occurred for this follow-up.

Component reports: ../2026-11-22-mpick-stale-targets/README.md, ../2026-11-22-monthly-report-missing-data/README.md, ../2026-11-22-digest-waiver-attribution/README.md.

## Latest common-CI failure and test-only synchronization

559 common45025544542 finished:16rules, strict3season,8focused workflows and browser1 passed; browser2 failed the stale second-draft font observer and browser3 failed the unchanged SENS2. The final gate failed correctly. The dedicated new-report workflow45025544584 passed. These receipts belong to559, not a claim that the current HEAD passes CI.

Merged parent7ed71fc through a normal merge; onlySTATUS conflicted and was rewritten for this follow-up. Product src/index bytes are unchanged from559. The merged test-only observer fix and nonzero-command exit marker preserve original thresholds, commands, ordering and failure propagation. Root repeated all201 unit tests(no skips) and the complete1366/768/390 workspace script:all passed, actual font15/15/14px, explicit real-render detached-row control reproducesNaN. The natural CI race timing itself was not reproduced. Reports/logs live under /workspace/work/release-integration-1122/followup-observer-units.log and followup-current-dom.log.

Remaining blocker: originalSENS2 is reproducible in current code and fixed-input main controls; no causal defect or balance/specification change is established. The original engine/driver/thresholds/seeds/sample/failure gate remain unchanged. See ../../reviews/2026-11-22-sens-blocker/README.md. No speculative balance tuning or failure waiver is applied. Latest-head common/feature CI must run again, and neither parent369 nor follow-up372 is merged or deployed. Local full/QUICK check.sh remains unexecuted.

## Four additional CI causes repaired without product changes (23:33 KST)

Both previous runs finished. Parent7ed and child7b each passed16rules, strict3season and all15/8focused workflows. Four extra failure causes across browser shards were not waived: stale touch roster observation, mutable camera state after a real pitch draw, an unrelated medical trade discount in the training fixture, and an unqualified opening-week theme-day assumption. Detailed reports retain original failures and distinguish natural/localPASS from controlledRED.

Parent8f6d0d01 contains test-only fixes and a new parallel focused workflow for these four cases. Normal merge into this child conflicted only inSTATUS. No src/index/module/gameplay RNG implementation changes; child product bytes remain7b/559. Root child repeated build2/static9162/all201units(no skips), complete fair-training audit and community script:passed. Parent root full5touchdevices10orientations and actualWebGL17samples passed; all original tap/pixel/fee/training criteria retained, new negative controls added, no failure catches or production stubs.

Human authorization remains: after latest CI finishes, waive only documentedSENS2 and derived final-aggregate failure. No ready/merge while pending; an earlier automatic review rejected premature ready and was not bypassed. Other failures must be repaired. New-head remote full/targeted checks still required, so these local/older receipts are not claimed as current whole-CI success. Neither369nor372 is merged or deployed. Localfull/QUICKcheck.sh remains unexecuted.

## Atomic viewport fixture follow-up (23:57 KST)

The new parent8f quick workflow passed CfT touch and training/community, but its added pitch readiness assertion failed between native layout delivery and queued app resize completion. Parentc6b4e263 repairs only test readiness: actual pending callbacks at unchanged virtualtime, strict1e-6 aspect predicate captured atomically in nativeRO, external30s faildeadline. Two deterministic queued-layout controls fail before and pass after; root parent203units(no skips) and actualWebGL17samples pass, existing pixel/scale/FOV/freshdraw/world/record assertions retained. No product/index change.

Merged parent normally into this follow-up, STATUS onlyconflict. Root child all203units(skip0) passed; src/index remain619/7b/559 byte-identical. New helper/test dependencies are explicit focusedworkflow paths. Prior incomplete/failed intermediate heads are superseded, not reported successful. Latest CI must finish and contain only the user-approvedSENS2 before ready/merge. Localfull/QUICKcheck.sh remains unexecuted.

### MainB4 integration and final touch navigation

Normal merge retains parent release plus live mainb4 and all nine stale-recommendation regression scenarios. Parent/prior-child test names are a complete union. Rebuilt HTML/engine match source, build2/static9166/203units(skip0)/mpick9/mail15/monthly64/digest30 pass. Child independent strict3 remains running at this checkpoint. Root first repeated small touch failed against the fixed-header geometry despite the initial correction; exact same saved-world control proves scrollIntoViewIfNeeded leaves a fully-in-container name hidden. Final native centering uses the original strict same-ID bounds/native tap/back/<3px checks and has all10 viewport receipts. Parent and child share the identical final script; app/index unchanged by that test correction. New latest-head CI is required. Local literal QUICK/full check.sh is unrun; only documented SENS2 may be waived after latest CI finishes. Neither PR is merged/deployed.
