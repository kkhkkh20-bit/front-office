# Status

2026-12-15 KST.

- [Awards](HANDOFF.md#gg-1215)
- [Portraits](PORTRAITS.md) · [Caps](../cafe/2026-12-15-cap-initials.md) · `e56d8af63`.
- [Rumors](HANDOFF.md#rumors-1215).
- [Shift+F2](HANDOFF.md#editor-977) [Controls](HANDOFF.md#ui-981) [FA](HANDOFF.md#fa-979).
- [Plan](HANDOFF.md#series-1215) · [Broadcast](HANDOFF.md#2026-12-14-codex-match-release) · [Cafe](../cafe/2026-12-14-patch-notes.md).
- [UI](UI-FRAME.md) [pins](UI-QA-1214.md) [draft](UI-NOTICE-1213.md) [colours](HANDOFF.md#colours-1214) [chart](HANDOFF.md#radar-1215) [icon](HANDOFF.md#icon) [traits](HANDOFF.md#traits).
- [Pitch](pitch-audit-1214.md)

## work

- [Hub](roster-hub-1213.md) [Stats](HANDOFF.md#roster-inputs) [Roster & traits](roster-studio-1214.md).
- [Careers](perf-1214.md) · [Speed](speed-1214.md) · [Savant / 감독실](HANDOFF.md#savant-1214).

## bracket-tree-1215-ready

- 16_league psl2S/psl2Card/psl2View: two-league bracket as a tournament row (hidden-game rules as bkSeries), 06_home homeLg2Body per-league table. Test `12-15 양대 리그 대진표`. Classic home strip (46_dash stBand) still mixes leagues.

## pitch-metrics-1215-ready

- 46f type called/vmax, row fp/fpsw (not added to pre-existing season rows). Savant/rec new metrics. Test 투구 지표 12-15; STRIP same-output-strip-pitch-1215.

## ext-cut-1215-ready

- 14_salary extHeld/extVolOk/extDoneNow: no offseason cuts on live contracts (rare vet 20%/2y+), 1/season, cut->mor. Test 연장삭감1215.

## living-s3-1215-ready

- [Stage 3](LIVING-WORLD-PLAN.md) 91h colleges. Test 3단계 12-15 대학.

## living-world-s2-1214-ready

- [Stage 2](LIVING-WORLD-PLAN.md): hashed home schools (91g), ex-manager/64+ coach second careers, alum-coach floor. OB alma heads still ~0: free OBs at vacancies 0-6.

## hs-improve-1213-ready

- 13n_hs_decide roles, squad, mail, promotions. [QC](qc-1213.md) eligibility.

## staff-ui-1213-ready

- 34f_analyst_board, 93_staff_ui_1213.

## fopatch-skip-1213-ready

- [Editor .fopatch](fopatch-skip-1213.md).

## codex-qc-1213

- [Fixes](qc-1213-list.md) · [QC](qc-1213.md) · [Rules](qc-1213-rules.md).

## cash-flat-1213-ready

- [Cash audit](cash-flat-1213.md). Debt relief. 11-08i/11-09j passed on dc7529b0f.

## stat-real-1213-ready

- [wRC+ baselines](stat-real-1213.md).
## save-safety-1213-ready

- Load/restore safety. Checks in HANDOFF.md.

## review2-records-1213-ready

- [Editor undo, records, backgrounds and restore dates](review2-records-1213.md).

## inbox-1213-ready

- [Inbox priority and summaries](inbox-1213.md).

## affinity-1212-ready

- [Club affinity, trade rivalries, pay cuts and savvy asks](affinity-1212.md). Same world/RNG, no cuts in 3×5 seasons.

## main-green-1212-ready

- [Regression](main-green-1212.md) 2c87fde4a → d5ef9966e. Build/static, 12-11 (133), load (35), engine and UI passed.


## long-save-crash-1212-ready

- Cafe 12-12 iPhone inbox crash (75-season save): streamed autosave, render memos, 20-season pitch ledgers. Spike 701-796 -> 248-268 MB, click 204-261 ms at 4x. `long-save-crash-1212.md`.

## kit-crest-1212-ready

- [Gallery & checks](kit-crest-1212/README.md) 6ba6f7d6d on 525e42ea7 passed. Three known 12-11 failures.

## cash-display-1212-ready

- Cash chip and finance row show spending room and FA/trade budgets. Engine comparison passed.

## war-drs-1212-ready

- [WAR by DRS](war-drs-1212.md) on a6948ceb. Older seasons keep * values. Build/static, DRS 4/4 and 11-09b 34/34 passed. 기록/수비/12-11 failures shared with main. Only open+40 WAR news differed, equal RNG calls.

## rest-rule-fix-1212-ready

- Rest-rule rows follow the game-plan lineup. [Report](rest-rule-fix-1212.md).

## sal-grv-ext-1212-ready

- 187a92b6b → 0aaf65ad9. Signed raises ease user/AI pay grievances at once. Mail explains. Checks in HANDOFF.md.

## delegate-defaults-1213-ready

- [Easy delegation](delegate-defaults-1213.md) draft, vacant manager, roster/YS. AI rules, keyed RNG. Blocks 22→0 in 3×5 seasons. Same output, failures match main.

## scout-lock-1212-ready

- [Inquiry counts and assignment locks](scout-lock-1212.md).

## staff-world-1212-ready

- [Shared staff](staff-world-1212.md) training, school coaching, futures, promotions.

## editor-bulk-1212-ready

- 284746033 → 898159ef1. Single-club export, ID-only spreadsheet preview. Apply flags save, disables ladder. QA in HANDOFF.md.
