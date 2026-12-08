# Codex batch 12-08

Branch `cx-batch-1208`, based on `efb8b3af1`. The shared worktree index is read-only for this session. Git rejected creation of `worktrees/fo-cx-batch/index.lock`, so every task is pending commit. No deployment.

| Task | Cause | Change | Commit | New rule checks |
| --- | --- | --- | --- | --- |
| Draft picks | The late rounds shared a nominal value, and a deal had no per-club pick count limit. | Positive, descending round values and a common limit of three picks per club in trade evaluation and legality. | Pending | 1/1 |
| Injury replacements | Eligibility, daily notifications and contract maintenance assumed a regular-season start. | Open from spring camp through August 15, send the same eligibility notice in camp and at opening, and use the window for AI clubs. Temporary pay starts on the registration date, with the existing six-week advance and extensions charged to the season foreign payroll. | Pending | 1/1 |
| Staff careers | Staff seats and club results were stored separately, and the person event log is bounded. | Combine known seat changes and manager tenures with club records and retain season-end seats going forward. Profiles show playing records from the person ledger when available. | Pending | 1/1 |
| Game plan board | The bullpen display offered two statuses, projected starters skipped today's schedule, and offense lacked split selection and summary validation. | Use the engine's bullpen eligibility and postseason context, show today's scheduled opponent and starter, validate each handed lineup, and display existing handed splits and recent ten-game data. | Pending | 1/1 |
| Futures WAR | Compaction discarded player rows that fed league WAR rates. | Save the affected season's WAR rates before the first row is removed and reuse them after save/load. An older save with rows already missing starts with the league basis still available in that save. | Pending | 1/1 |

The standard build reached esbuild, which could not read a parent directory on this PC. The local rebuild ran the repository bundler with the unchanged common and 3D bundles extracted from the starting HTML. The generated page and engine were parsed by the bundler. The final HTML preserves unchanged line endings.

Static checks passed. Full new-game state and main RNG matched the baseline (1,511,372 calls). The three game-plan viewports passed focused checks for the new controls, bullpen statuses and layout. See the verification notes below for the remaining checks.

## Verification notes

- Baseline on final engine: PASS, full new-game state and main RNG match.
- Static on final source: PASS, 12,725 top-level declarations.
- Browser: offense split controls, lineup validation, opposing starter preview and completed-game starter/hand, bullpen eligibility, manager candidate profile, and no document overflow at 1366×768, 1280×600 and 390×844. Broader game-plan interactions passed at both desktop sizes and in a separate 390×844 rerun.
- Foreign replacement GUI: 30/30. The camp scenario verified a 79-day diagnosis, mail, registration-day pay, opening payroll and the same AI window. Season recovery and cutoff regressions also passed.
- The first pass through the new rule cases passed 5/5. The camp rule was extended afterward to verify payroll carry-forward at opening.
- The shared save compatibility filter 11-09b passed 20/20. Remaining rule filters run serially in artifacts/batch-rules.log: 트레이드, 지명권, 부상 대체, 외국인, 코치, 감독, 12-08 경기 운영, 12-06g and WAR.
- The same-output comparison is in artifacts/batch-same.log. The unmodified starting engine already differs from the stored baseline at the founding draft for seeds 11, 22 and 33, with unchanged RNG call counts. The first complete run reproduced the starting engine’s founding-draft hashes for all three seeds and reported FAIL against the older checked-in baseline. The final run on the frozen, post-payroll engine matched all three five-stage hashes from the first run and reported the same three pre-existing founding-draft mismatches. Full log: artifacts/batch-same-final.log.

Unmodified branch comparison against the checked-in quick baseline:

| Seed | First differing stage | Stored hash | Starting branch hash | Main RNG calls on both |
| --- | --- | --- | --- | --- |
| 11 | Founding draft | cf3f3ca182e75800 | 8c80a6b4220cd706 | 1545322 |
| 22 | Founding draft | f83647dfc6d85a8d | 6bd200e6af0f14ad | 1519601 |
| 33 | Founding draft | 07b528150100268a | 3dfc1013f5f2544c | 1537521 |

The 1366px coach-profile browser check also verified the role, 80–60–4 club record and championship row through the staff screen. The final generated HTML matched the build after CRLF normalization, and git diff --check passed.

## Existing rule groups

| Filter | Results |
| --- | --- |
| 트레이드 | In progress. 47 passed, 0 failed. |
| 지명권 | Queued |
| 부상 대체 | Queued |
| 외국인 | Queued |
| 코치 | Queued |
| 감독 | Queued |
| 12-08 경기 운영 | Queued |
| 12-06g | Queued |
| WAR | Queued |
