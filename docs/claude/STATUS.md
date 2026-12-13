# Status

Updated 2026-12-13.

## photo-bulk-1213-ready

- Editor 엑셀로 고치기 › 사진 여러 장: files/folder/zip, match by 이름 · 등번호_이름 · 선수 ID · club folder (engine `pbMatch`, 22j), preview + dup pick, 160px patch photos, page-session undo, name-list CSV. Checks: build, static, 사진 묶음 12-13, 12-11 (133), 11-09b (39).

## stat-real-1213-ready

- [Nine seasons and wRC+ baselines](stat-real-1213.md).
## save-safety-1213-ready

- Continue-first load screen, confirmed overwrite and restore, immediate save warnings, and restore cleanup. Checks in HANDOFF.md.

## review2-records-1213-ready

- [Editor undo, records, backgrounds and restore dates](review2-records-1213.md).

## inbox-1213-ready

- [Inbox priority and summaries](inbox-1213.md).

## affinity-1212-ready

- [Club affinity](affinity-1212.md). Same world and RNG. No pay cuts in 3×5 seasons.
- Shared club affinity, trade rivalries, pay cuts and savvy asks. [Report](affinity-1212.md).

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

## review89-fix-1212-ready

- Landed in 2c87fde4a. The fixes, serial checks, and RNG comparison are in HANDOFF.md.

## scout-lock-1212-ready

- Inquiry counts + assignment locks. [Report](scout-lock-1212.md).

## staff-world-1212-ready

- Shared staff pool (training, school coaching, futures, promotions). [Report](staff-world-1212.md).

## editor-bulk-1212-ready

- Based on main 284746033, implementation 898159ef1. The editor exports one current-save club and previews ID-only spreadsheet edits. A real apply marks the save and retains ladder exclusion. Verification and captures are in HANDOFF.md.

## pitch-calib-1212-ready

- Base main 7a5c7d85b; source/tools a4ad8b6b2. Full-engine mode only (chase x1.10, whiff by strikes x[1.25,1,.80]); no new main draw sites, UI, migration or patch note. Report, before/after numbers, check results and known limits: `pitch-calib-1212.md`.

- prospect-1212-ready: [prospect report](prospect-1212.md).

- testfix2-1212-ready: [rule-failure report](testfix2-1212.md).

## screens-1213-ready

- FA sub-screens share one table (45c_mkt4.js, 91_screens_1213.css); phone standings one-screen + sideways scroll; draft filter grid. UI only, no RNG.

## fgn-guide-1212-ready

- Foreign calendar, early agent offers, inquiry counts. [fgn-guide-1212.md](fgn-guide-1212.md).
