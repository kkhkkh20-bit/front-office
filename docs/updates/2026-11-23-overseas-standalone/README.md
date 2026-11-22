# Standalone overseas league UI

Branch: `codex/overseas-standalone-1123`. Started on main `9c911a07`, then normally refreshed to main `bba127726572279226d8ed02c1d9ca22ed50ed80` through `7f378658` before the first push.
Original PR #347 exact tip `3411c8c67dcc870ca34af9b0fea23a2dfe2fd07f` is retained through normal merge `651c59c8`. Shared test-only prerequisite `4319290ec23370492745434b532d27526127aba1` is retained through `d9cfefbf`. No pending runtime feature from the other batch is included. No remote actions were performed.

## Scope

Overseas leagues have an independent desktop sidebar/mobile menu entry, opening the league standings first. KBO alumni remain a separate tab. The old `league:ovs` action and persisted `UI.tab='league'`/`UI.lseg='ovs'` route continue to work. League/club/player and historical-club navigation retain the existing back trail.

Player cards display stored individual tool estimates with the existing scout error, rather than generating a full player or splitting overall rating. Unknown/missing tools stay unknown; low-knowledge world players do not expose raw tools. No new statistics, player identity, portrait kit, engine rule or save data is created for the new card. Existing kit/portrait and decorative-photo helpers remain unchanged.

The original patch removed the existing high-knowledge handedness/pitch-repertoire report. This integration restores the existing `wpsDeepH(e,d.v)` call. Its old seeded temporary expansion remains confined to that existing deep report; the new ability estimator never calls `wpsExpand`. Low-knowledge cards keep the deep report hidden.

All five overseas tabs are checked for absence of removed name-search inputs. No query control or latent query filter is reintroduced. The new 11/23 in-game note preserves all 472 main entries.

## Callers, shared state and compatibility

Production changes are the original eight UI/CSS paths plus `src/ui/media/75_patch_notes.js`. `A.go` receives only the old-route fallback; `A.tab` receives only the league-first entry default. The current main startup function is retained in full.

The manifest loads the existing world/scouting engine before UI, and the existing world/deep-report helper before the card renderer. Engine/core/module-order diff is empty. At the original checkpoint, the generated engine matched main `9c911a07` byte for byte: SHA256 `f9e97efcf4ea13abac02001033c63b27f1c315e4f74bd91e9560e61d1fb4c309`.

Read-only source/AST comparisons confirm unchanged main helpers: `startGo`, `softOff`, `dsLoad`, `uiSaveSync`, and complete assets/cosmetic/FA/foreign/trade/personal-network/deep-report source files outside the approved change. Saved drafts, FA jerseys, search removal, delegation and initial-world setup are not imported from an older branch.

Card tests assert unchanged JSON save contents, unchanged prepared non-enumerable world lookup identity, deterministic output and zero main RNG calls. The existing lazy lookup is warmed before the snapshot; persistent mutations are not excluded. Old missing attribute/history/age/contract fields render unknown text without NaN/undefined. No save migration or engine change is introduced.

## RED and GREEN receipts at the 9c checkpoint

- On main, the new card regression fails because individual abilities are absent (`before-ability.log`, actual exit1).
- After importing original #347, the retained-info regression fails because handedness/pitch repertoire disappeared (`original-deep-red.log`, actual exit1).
- After restoring the single existing helper call, the full ability/navigation script passes at 1440/390, including real desktop/mobile navigation clicks, league-first/default tabs, all five tabs without name search, old route, unemployed viewing, real deep-report text, knowledge limits, missing old fields, independent attributes, no manufactured full player in the new estimator, save/cache/RNG purity and containment (actual exit0).
- Existing packaged player/club cards pass at 1440/1024/390 (actual exit0): real list clicks, watch actions, current and historical clubs, back navigation, hidden players and real optional-photo decoding. Default-hidden decoration requests remain absent.
- Existing league hub passes at 1280/390 (actual exit0), covering all five leagues and standings/player/records/history modes, legacy tab translation, player links, club highlighting and layout containment.
- Both builds, static9116, generated-script syntax, real patchCard output/main-note preservation and all154 unit tests pass. The 9c-checkpoint index SHA256 is `320641c352cadb195ebd03dcd3bc447a3feb5ab46261da643e9d2c9a4a34b8bf`.

The packaged/unit attempts initially failed before assertions because an approved private tmpfs directory did not persist between sandbox invocations. Recreating the task's own directory in the same command fixed that environment setup; unchanged assertions then passed. An initial preservation-audit command used a module path relative to the repository root; the corrected tools dependency path passed. No retry loop, sleep, threshold relaxation or assertion deletion was added.

Fresh evidence is under `/workspace/work/overseas-standalone-1123/`: `abilities-ui.log`, `cards-ui-tmp-ready.log`, `hub.log`, `units-tmp-ready.log`, `preservation-final.log`, builds/static and `frozen.sha256`. Imported older #347 screenshots/reports remain historical evidence, not fresh-main receipts. Root reported all five shared AFTER tests passed; the shared BEFORE callback timeout is not a paired assertion RED.

Full/QUICK check.sh, new long-season simulation, final GitHub CI and deployment are not run/claimed here. No engine changes exist; the appropriate local scope is UI/card/navigation regression and exact engine equality. Root owns final review, any current-main synchronization, normal draft CI push and release verification.

## Fresh previews

![League-first desktop entry](entry-1440.png)
![Batter ability card on desktop](batter-1440.png)
![Pitcher ability card on phone](pitcher-390.png)

## Current-main refresh before first push

Main BBA adds the approved voice repairs in `29c_player_voice.js`/`29d_player_concerns.js`, their rules and generated HTML. Normal merge `7f378658` had no owned-file conflicts. All eight feature-owned UI/CSS files and the patch-note file are byte-identical to `d2fa95d0`; no feature code, new data or refactoring followed that checkpoint. The scope versus BBA remains those nine UI/CSS paths, with zero engine/core/modules diff.

Both outputs were rebuilt. Static analysis passed at 9,117 declarations, generated HTML syntax and the actual patchCard/date/all472-main-note proof passed. The rebuilt engine was independently compiled from a BBA git archive and compared as full bytes, not just source paths: SHA256 `976b5188c50250ffae5ab1a97c49be36e28834a37d227c63fbe26c754664cc95`. Current index SHA256 is `22c05a75133867f14e3a1835751cf41f74a47b87ae849e13ddfd3511a2caf270`.

Current-HEAD module/save units (`modules.test.cjs`, `save-transfer.test.cjs`, `cloud-save.test.cjs`) passed 23/23 with actual process exit0. Per-file/function hashes confirm the current BBA startup/save helpers, removed-search source, kit/portrait helpers and deep-report helper are unchanged (`bba-helper-hashes.json`). Therefore the earlier browser/154-unit receipts remain explicitly labeled the 9c checkpoint; they were not rerun or represented as fresh BBA execution. Final current-head GitHub CI is pending root's normal draft push.

Refresh evidence: `bba-build-ui.log`, `bba-build-engine.log`, `bba-static.log`, `bba-proof.log`, `bba-helper-hashes.json`, `bba-module-save-units.log` in the same evidence directory. Main BBA, original3411, shared431 and checkpointd2fa remain ancestors. No 353/354/356/359 head was changed.

## Ready-to-push refresh after main #350/#353/#351

After the earlier dedicated CI45052738108 passed, main moved to ED21 (#350/#353) and then B164 (`b16440b127b08d33060cf41791d1e929e1287f39`, #351). They were normally merged through5267117c andcc42f5d8. Only generated HTML and the top patch-note additions conflicted on ED21; the overseas entry and all473 main entries were both retained. B164 had only a STATUS conflict. No feature code was rewritten to force a merge.

Current source/AST proof retains every main350/351/353 production file, exact-main uiSaveSync including slot-draft reset, and every main action except the unchanged approved overseas go/tab additions. Existing overseas ability/deep-report/menu files remain identical to the previously tested candidate. Engine/core/modules diff versus tested B164 is empty, and full independent B164 compilation equals the current engine: `976b5188c50250ffae5ab1a97c49be36e28834a37d227c63fbe26c754664cc95`. Final index: `48a468d8766b037a87f92aa18570e95600e3de07e6a35351d46364318ae373b9`.

On this B164-integrated tree, both builds/static9124/syntax/source preservation and module/save23/23 passed. Actual overseas abilities/menu/card/old-save/no-search/purity checks passed at1440/390; the five-league hub passed1280/390. Main350's eight cosmetic/protection scenarios passed1366/390, including real copied-slot reload, CSV uploaded-photo replacement and actual-role filters. Main353's existing single-HTML browser script passed all55 logged checks, covering home/inbox postseason, regular title, held results, old-save year fallback, main bracket action and short viewport. All command streams returned actual exit0.

Large site/assets/HTML backup copies were avoided after disk exhaustion; root removed only completed duplicate site outputs. No source/log/screenshot evidence was deleted. Packaged-card/image receipts remain the earlier checkpoint/dedicated CI receipts; a fresh local packaged copy was not claimed. Current GitHub CI must rerun on the pushed head and is not replaced by the older green run.

Evidence: `after-b164/{build-ui.log,build-engine.log,static.log,source-proof.log,engine-proof.log,module-save-units.log,abilities-ui.log,hub.log,main350-ui.log,main353-ui.log,frozen.sha256}`. The remote branch was confirmed atbbe697ef and main atB164 before normal push; main/force push and PR merge are not performed by this child.
