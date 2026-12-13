# Status

Updated 2026-12-13.

## staff-ui-1213-ready

- Analyst role board only (34f_analyst_board, css 93_staff_ui_1213). Scout confirmation uses main's scDraft; this branch's queue (33i) was dropped in the main merge.

## fopatch-skip-1213-ready

- Editor .fopatch -> roster mode: 0 skipped (roster workbook copy, 육성 outside cap, staff photo rows only). [Report](fopatch-skip-1213.md).

## codex-qc-1213

- [QC history and repro steps](qc-1213.md).

## cash-flat-1213-ready

- [Cash audit and scout confirmation](cash-flat-1213.md). Debt relief for all clubs. 11-08i/11-09j fail on main too.

## stat-real-1213-ready

- [Nine seasons and wRC+ baselines](stat-real-1213.md).
## save-safety-1213-ready

- Continue-first load screen, confirmed overwrite and restore, immediate save warnings, and restore cleanup. Checks in HANDOFF.md.

## review2-records-1213-ready

- [Editor undo, records, backgrounds and restore dates](review2-records-1213.md).

## inbox-1213-ready

- [Inbox priority and summaries](inbox-1213.md).

## affinity-1212-ready

- [Club affinity, trade rivalries, pay cuts and savvy asks](affinity-1212.md). Same world/RNG, no cuts in 3×5 seasons.

## main-green-1212-ready

- Baseline `2c87fde4a`, final main merge `d5ef9966e`. Build/static, 12-11 (133), load (35), engine comparison, and UI pass. [Regression report](main-green-1212.md).

## job-offer-toggle-1212-ready

- 다른 구단 단장 제의 받기 + mail link. Meal costs halved, seasonal GM meal relationship cap 8. Same world/RNG, AI wallets differ. Three 12-11 failures shared with main.

## long-save-crash-1212-ready

- Cafe 12-12 iPhone inbox crash (75-season save): streamed autosave, render memos, 20-season pitch ledgers. Spike 701-796 -> 248-268 MB, click 204-261 ms at 4x. `long-save-crash-1212.md`.

## kit-crest-1212-ready

- UI 6ba6f7d6d on 525e42ea7. [Gallery and verification](kit-crest-1212/README.md). Requested checks passed. Extra 12-11 has three known failures.

## cash-display-1212-ready

- Cash chip and finance cash row show available spending and clarify the FA/trade signing budget. Direct engine comparison passed.

## war-drs-1212-ready

- Base main a6948ceb, branch HEAD after report. WAR fielding runs = DRS for seasons with DRS league tables; older seasons keep old runs, marked *. [Report](war-drs-1212.md). Checks: build, static, DRS 12-12 4/4, 11-09b 34/34; 기록/수비/12-11 failures all also fail on main; same-output differs only in a WAR news/mail line at open+40 (RNG calls equal).

## rest-rule-fix-1212-ready

- Rest-rule rows follow the game-plan lineup. [Report](rest-rule-fix-1212.md).

## sal-grv-ext-1212-ready

- Based on main 187a92b6b, implementation 0aaf65ad9. Agreed extension raises reduce only salary grievance immediately for user and AI clubs. Public salary grievance mail explains how a raise can help. Checks in HANDOFF.md.

## delegate-defaults-1213-ready

- Easy mode now delegates draft picks, manager vacancy and roster/YS limits (AI rules, keyed RNG). Forced blocks 22→0 in 3x5 seasons. Report: [delegate-defaults-1213.md](delegate-defaults-1213.md). Same-output PASS; remaining failures also fail on main.


## scout-lock-1212-ready

- Inquiry counts + assignment locks. [Report](scout-lock-1212.md).

## staff-world-1212-ready

- Shared staff pool (training, school coaching, futures, promotions). [Report](staff-world-1212.md).

## editor-bulk-1212-ready

- Based on main 284746033, implementation 898159ef1. The editor exports one current-save club and previews ID-only spreadsheet edits. A real apply marks the save and retains ladder exclusion. Verification and captures are in HANDOFF.md.

## pitch-calib-1212-ready

- Base main 7a5c7d85b; source/tools a4ad8b6b2. Full-engine mode only (chase x1.10, whiff by strikes x[1.25,1,.80]); no new main draw sites, UI, migration or patch note. Report, before/after numbers, check results and known limits: `pitch-calib-1212.md`.

## screens-1213-ready

- FA sub-screens share one table (45c_mkt4.js, 91_screens_1213.css); phone standings one-screen + sideways scroll; draft filter grid. UI only, no RNG.

## fgn-guide-1212-ready

- Foreign calendar, early agent offers, inquiry counts. [fgn-guide-1212.md](fgn-guide-1212.md).
