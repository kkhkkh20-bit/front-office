# Standalone streak display integration

Local branch: `codex/streak-standalone-1122`, based on main `9c911a07`. Original PR #359 tip `9a8411edaa258b481a107e8ecd26ee99daa0fe11` is retained as ancestry through merge `6728940b`. No other pending feature batch is integrated. No remote push, ready transition, main merge or deployment has been performed.

## Scope and review

The original feature changes three production files: `src/engine/media/52_interviews.js`, `src/ui/home/06_home_workspace.js`, and `src/ui/league/16_league.js`. The same-release player-facing note is added to `src/ui/media/75_patch_notes.js`.

Home and league standings use the existing `strkPill`/`streakOf` helpers to display consecutive wins/losses/draws. Their existing `tlOf`/spoiler wrapper continues to hide an unwatched result. Historical standings do not borrow this year's streak.

`prAfterGame` calls `ivNewsAfterGame` before updating `G.sea.streak`. Daily progression calls it for the first doubleheader record before handling the second record, and again for the final game. Therefore each headline computes the just-finished game's run from the prior counter. Postseason uses no regular-season prefix. The article explicitly belongs to the user club so its existing home news route can show it; publication count and zero-tone fan/press effects are retained.

Module order loads the interview engine before daily execution, and league helpers before home/league UI. No loader/core/module manifest or save schema change is made. A missing old-save counter falls back to zero. No main `R()` call is added or removed. Because an engine path changes, this is treated as high-risk despite the small presentation change.

The original PR carried unrelated legacy trade/scouting/community/gameplay/offer fixture adjustments. Those five files were kept at current-main versions during the original feature merge. Later, root-approved shared test-only commit `4319290ec23370492745434b532d27526127aba1` was normally merged through `c174599e`; it supplies independently reviewed fixture prerequisites without production/index changes. Root subsequently reported actual exit 0 for all five shared AFTER checks, including gameplay. The shared BEFORE run timed out in the 120-second benchmark callback before the relevant rendering assertion; it is not claimed as a paired assertion RED.

## Independent regression

Original streak rules were committed and run before production integration. They fail on the missing headline count; the original browser regression fails on absent streak columns/headline context and cannot select the incorrectly classified home article. These are recorded as RED results, not passes.

A separate boundary script runs the real `prAfterGame`/`ivNewsAfterGame` paths for wins, losses, streak reversals, ties, missing old-save counter, away wins, postseason, close games and same-date doubleheaders. The doubleheader numbers survive JSON serialization. An optional baseline mode runs the old and new engines against the exact same serialized world and compares main RNG call counts, following six RNG values, publication count and every non-news save-state field for every boundary, including the doubleheader.

The initial paired fixture built two independent worlds, exposing only their different `amBootMs` timing measurements. It was corrected to share the complete input world rather than exclude fields or weaken state equality. The initial postseason fixture also incorrectly used a regular-season date; it now explicitly uses after-season dates. No product code was changed for either fixture correction. One initial compound ONLY value selected zero scenarios and correctly failed; the streak and migration filters were then executed separately, with their real 2/2 and 4/4 receipts retained.

The boundary script is included in the original feature's related workflow; the normal full engine CI remains required. Historical evidence imported with PR #359 is retained as historical evidence only, not described as fresh-main verification.

## Historical receipts at published head 4deac5a6

Fresh-main builds (both HTML and engine), static analysis (9,115 declarations), 154/154 unit tests and final PC1366/phone390 browser streak checks passed (23 assertions including actual rendering RNG checks). Browser coverage includes both teams' 13-game runs, home/default standings, hidden results, stored article numbers, away/postseason distinction, zero-tone effects, old-season/no-game/draw displays and layout containment.

Independent boundary checks passed 12 scenarios, including exact baseline RNG/non-news state equality for the doubleheader. The final browser run additionally proves zero actual main RNG calls during home, standings and hidden-result rendering (rather than comparing the RNG function text). Dedicated streak rules passed 2/2, migration passed 4/4, and the four existing caller-related rule groups passed 5 tests. The one strict three-season run (`STRICT=1 SEED=19 TEAM=6 node tools/check-sim.js 2029`) completed with actual process exit 0 through 2029-01-01 in 1,297 seconds. There was no hidden-error or invariant-failure output. Engine and index hashes remained unchanged before and after the run.

Frozen artifacts: engine SHA256 `b266ec405cec7feabb2d979dcd9f63c5154b70d7a2640278e60a236ec0405496`; index SHA256 `03eac077747c52416016ef563da325dfa291969c3522d9c1837ef9378ec43359`. Engine changes are restricted to the one interview source file; core and modules are unchanged.

Local evidence: `/workspace/work/streak-standalone-1122/` (`before-*`, `after-*`, `boundaries-before.log`, `boundaries-shared-world.log`, builds/static/units, migration, related rules and strict3season logs).

Full/QUICK `tools/check.sh` and final GitHub CI have not been run by this task. They are not waived. Root review, shared-fixture synchronization if required, final per-PR CI and deployment verification remain gates. The original PR's historical common CI failed sensitivity thresholds; that historical failure is not relabeled as success or waived here.

Root explicitly approved a date-only finalization for the 11/23 KST release. Only the new entry's displayed date changed from 11/22 to 11/23; its stable ID and all 472 main notes remain unchanged. HTML and engine builds, static9115, generated-script syntax and the real `patchCard` rendered output passed. Final engine SHA256 is unchanged; only the date-bearing HTML hash changed. Full UI/boundary/strict runs were not repeated for this approved displayed-date-only edit. Evidence: `date-build-ui.log`, `date-build-engine.log`, `date-static.log`, `date-proof.log`.

## Synchronization checkpoint at B164

The published head `4deac5a6490b45b5ac4b9aaafb980d28a81eeefc` was normally merged with main `ed21d3a7`, then latest main `b16440b127b08d33060cf41791d1e929e1287f39` (PR351). Original359's engine/league/standings implementation remains unchanged. All12 checked main350/353/351 source files match latest main byte-for-byte, every other home function matches main, and the patch list is the exact existing359 entry plus all473 main entries (474 total). Rule conflicts were rebuilt as untouched main source plus both original359 cases; generated HTML was rebuilt from source. No360 branch/worktree is changed.

Current build2, static9123, source syntax and whitespace checks passed. Targeted module/save-transfer units13/13 passed; actual desktop/phone streak checks23/23 and postseason single-file compatibility55/55 passed. Streak rules2/2 and migration4/4 passed. Boundary cases12/12 passed against the latest-main engine with identical main RNG call counts, following RNG values, publication counts and every non-news save-state field, including the doubleheader. Evidence: `/workspace/work/news-streak-main-sync-1123/`. No whole site/asset clone was created.

Engine hash after the merge is `5bf2d8dadd75739765925b937d3498ca499d3bfd3725f8bbc9806fd04133a4b2`. It is unchanged by PR351, but differs from published4de's `b266ec405cec7feabb2d979dcd9f63c5154b70d7a2640278e60a236ec0405496` because latest main adds the upstream29c/29d voice changes. Therefore the old strict receipt above is historical, not a pass for the new engine. One fresh local `STRICT=1 SEED=19 TEAM=6 node tools/check-sim.js 2029` is RUNNING at this push checkpoint on the frozen new engine; its receipt is `strict3-current.log`. No other branch's strict result substitutes for it. The new-head GitHub CI remains required, and no failure is waived. The engine/core/module boundary remains limited to original359's interview file relative to current main.

## Updated push checkpoint at main85

Main `85a17be48eeaeccf3128163200d83d0b6848cb79` (PR347 UI only) was normally merged before the updated push. Its complete474-entry patch list is preserved after the unchanged359 entry (475 total), and all main source outside the original359 four-file delta is intact. Both builds passed; the HTML build checked engine equality before writing only HTML, and the engine build emitted a separate check file so the active strict engine was never overwritten. Static9124, syntax and whitespace passed. After the committed build/hash freeze, fresh actual PC/phone23/23 and targeted13/13 unit checks passed; the earlier overlapping runs are explicitly marked `*-unfrozen` and are not counted. The prior B164 postseason55 and boundary/rule receipts remain labeled at that checkpoint; engine inputs and the complete rule program are unchanged by347.

The running fresh strict still reads identical engine `5bf2d8dadd75739765925b937d3498ca499d3bfd3725f8bbc9806fd04133a4b2`; no run was cancelled or restarted. Root explicitly directed this verified artifact to be pushed once rather than repeatedly chase the later main782 PATCH-only update. Root owns that note-only integration and the final merge. Current-head GitHub CI is pending; no older run is presented as its pass.
