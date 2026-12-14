# Status

2026-12-14 KST.

- [Career portraits and uniforms](PORTRAITS.md) · `bf268f37a`.
- Editor ✎ · Shift+F2.
- [Broadcast](HANDOFF.md#2026-12-14-codex-match-release) · [Cafe](../cafe/2026-12-14-patch-notes.md).
- [UI](UI-FRAME.md) · [pins](UI-QA-1214.md) · [draft](UI-NOTICE-1213.md) · [colours](HANDOFF.md#colours-1214).

## work

- [Roster studio](roster-studio-1214.md) · [Guide](roster-guide-1211.md).
- [Careers](perf-1214.md) · [Speed](speed-1214.md) · [Savant](HANDOFF.md#savant-1214).

## ext-cut-1215-ready

- 14_salary extHeld/extVolOk/extDoneNow: offseason pay-cut extension blocked for players under contract (vet 36+/34+ decline: rare, 2y+, max 20%), 1 ext/season (p.extY), cut -> mor/grv. Test 연장삭감1215. same-output baseline file stale (PASS vs main engine).

## living-world-s2-1214-ready

- [Stage 2](LIVING-WORLD-PLAN.md): hashed home schools (91g), ex-manager/64+ coach second careers, alum-coach floor. OB alma heads still ~0: free OBs at vacancies 0-6.

## hs-improve-1213-ready

- 13n_hs_decide roles, squad, mail, promotions. [QC](qc-1213.md) eligibility.

## staff-ui-1213-ready

- 34f_analyst_board, 93_staff_ui_1213, scDraft. No 33i queue.

## fopatch-skip-1213-ready

- [Editor .fopatch](fopatch-skip-1213.md) to roster mode, zero skipped.

## codex-qc-1213

- [Fixes](qc-1213-list.md) · [QC](qc-1213.md) · [Rules](qc-1213-rules.md).

## cash-flat-1213-ready

- [Cash audit and scout confirmation](cash-flat-1213.md). Debt relief for all clubs. 11-08i/11-09j passed on dc7529b0f.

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


## long-save-crash-1212-ready

- Cafe 12-12 iPhone inbox crash (75-season save): streamed autosave, render memos, 20-season pitch ledgers. Spike 701-796 -> 248-268 MB, click 204-261 ms at 4x. `long-save-crash-1212.md`.

## kit-crest-1212-ready

- UI 6ba6f7d6d on 525e42ea7. [Gallery and verification](kit-crest-1212/README.md). Requested checks passed. Extra 12-11 has three known failures.

## cash-display-1212-ready

- Cash chip and finance cash row show available spending and clarify the FA/trade signing budget. Direct engine comparison passed.

## war-drs-1212-ready

- [WAR by DRS](war-drs-1212.md) on a6948ceb. Older seasons keep * values. Build/static, DRS 4/4 and 11-09b 34/34 passed. 기록/수비/12-11 failures shared with main. Only open+40 WAR news differed, equal RNG calls.

## rest-rule-fix-1212-ready

- Rest-rule rows follow the game-plan lineup. [Report](rest-rule-fix-1212.md).

## sal-grv-ext-1212-ready

- 187a92b6b → 0aaf65ad9. A signed raise immediately eases salary grievance for both user and AI. Mail explains the effect. Checks in HANDOFF.md.

## delegate-defaults-1213-ready

- [Easy delegation](delegate-defaults-1213.md) for draft, vacant manager and roster/YS limits. AI rules and keyed RNG. Blocks 22→0 in 3×5 seasons. Same-output passed. Other failures shared with main.

## scout-lock-1212-ready

- Inquiry counts + assignment locks. [Report](scout-lock-1212.md).

## staff-world-1212-ready

- Shared staff pool (training, school coaching, futures, promotions). [Report](staff-world-1212.md).

## editor-bulk-1212-ready

- 284746033 → 898159ef1. Single-club export and ID-only spreadsheet preview. Apply marks the save and excludes ladder play. Checks and captures in HANDOFF.md.

## pitch-calib-1212-ready

- [Pitch report](pitch-calib-1212.md) 7a5c7d85b → a4ad8b6b2. Full engine only, chase ×1.10 and whiff by strikes ×[1.25,1,.80]. No new main draws, UI, migration or patch note.

