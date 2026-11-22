# Independent original PR353

Candidate starts from verified remote main `9c911a07d0e5ca46c8cf756afbbd37924a2e7a3d` and merges only original PR353 head `21edcaa142768cb0658115883d6b93acdced6074`. Its pending ancestry contains the original feature commit plus its main synchronization and evidence commits; no other pending feature heads or release369 runtime changes are imported.

Approved behavior: the public postseason matchup leads home and the unselected inbox, including another club's series and an unemployed GM. Confirmed regular-season first place gets a photo, congratulations and encouragement for postseason play. It is distinct from a Korean Series title and pays no reward. Selected mail remains first priority. Hidden results and unresolved first-place ties cannot disclose a title, score or future matchup. The original draft/home entry calls are retained because they provide unemployed and legacy-home support.

## Original CI and causal repair

Original HEAD above, common run [44914281767](https://github.com/kkhkkh20-bit/front-office/actions/runs/44914281767): rules jobs [6](https://github.com/kkhkkh20-bit/front-office/actions/runs/44914281767/job/136876445403) and [7](https://github.com/kkhkkh20-bit/front-office/actions/runs/44914281767/job/136876445551) fail the two mentor inbox cases with `psMainCard is not defined`. The actual application bundles home helpers before the inbox. The isolated test loaded the inbox alone.

The test now loads the real helper prefix from `06_home_workspace.js`; it does not stub the helper, remove assertions or change product behavior. On this candidate the original fixture reproduced **2 failures out of 7**, actual exit 1 (`mentor-red.log`); after the dependency correction **7/7**, actual exit 0 (`mentor-green.log`). The original dedicated postseason workflow passed; [browser job](https://github.com/kkhkkh20-bit/front-office/actions/runs/44914281767/job/136876445163) separately failed stale trade-reference and scouting-age fixtures. Those shared baseline repairs are owned by the parent and are not copied into this independent feature. A local unchanged scouting run passed 15/15, exit 0; it does not replace the original failing CI evidence.

## Current validation

All evidence belongs to this independent candidate, under `/workspace/work/postseason-independent-1123`:

- Single-file and engine builds: actual exit 0. Engine is byte-for-byte equal to main: 4,433,026 bytes, SHA-256 `f9e97efcf4ea13abac02001033c63b27f1c315e4f74bd91e9560e61d1fb4c309`. No engine/core/module-manifest changes.
- Static: actual exit 0, 9,118 declarations.
- All unit files on this main: actual exit 0, **154/154**, zero skips. The larger bundle's 203-test count is not attributed to this independent branch.
- Packaged dedicated PC/mobile regression: actual exit 0, **57/57**. Includes real photo decoding, individual photo failure fallback, other-club and unemployed states, hidden scores/rounds, first-place tiebreaker boundaries, compact/short viewports, actual bracket action, selected-mail priority, and JSON restoration without an explicit postseason year. Repeated hero reads preserve complete game JSON and consume zero gameplay RNG draws.
- Single-file dedicated PC/mobile regression: actual exit 0, **55/55**, including the same mail-priority and restored-save/RNG controls.
- Existing 709/710/712/713/729/730 spoiler/legacy PC/mobile regression: actual exit 0, **17/17**. Covers modern and old bracket records, restored player records, exact held-result masking, title disclosure after completed broadcast, and separate doubleheader games.

Packaging includes the existing `assets/v2_1/stadiums/city_night.webp`: 291,598 bytes, SHA-256 `08ebcee6952cfa75a53aa26cbcefdbeae6b2d0df58c8805e61184d09df2c2e08`. No asset clone was made. The completed site's regenerable directory was removed to relieve shared disk pressure; release metadata, exact asset proof, logs and screenshots remain.

No broad whole-CI or long-season simulation, remote push, ready transition, merge or deployment is claimed. The parent owns shared baseline CI repairs and final review. Original historical evidence remains under the original PR353 documentation directory and is not presented as current-main verification.

Independent scope review by the audit agent confirmed both main and original PR353 ancestry, exactly the original five UI/CSS runtime files (61 additions/13 deletions), no engine/core/modules diff, and no additional gameplay RNG or money handling. Current product/check hashes remained unchanged across all runs (`source-hashes.json`). The locally reviewed source merge is `155bd872ea70138bc055922a234019507bdca946`; the final documentation commit changes no product or checker bytes.

## Required release note and shared baseline repairs

After source review, one concise new in-game patch entry was added for the approved postseason main and regular-title photo/congratulations, explicitly distinguishing Korean Series victory and confirming no extra payout. The real `patchCard` render check passed and all 472 existing main entries remain exactly unchanged. HTML was rebuilt and syntax/static checks rerun; the 57/55 feature scenarios are not redundantly rerun for this note-only addition. The original runtime implementation is otherwise unchanged.

Shared test-only commit `4319290ec23370492745434b532d27526127aba1` is normally merged as a distinct dependency. Its four other script checks and 154 unit checks have passed according to the parent's receipts; its original/repaired gameplay browser probes are still running at this handoff and are not claimed passed. Full common CI is pending. No remote push, ready transition, PR merge or deployment was performed here.
