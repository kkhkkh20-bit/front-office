# Status

2026-12-16 KST. [Deploy](../../DEPLOY.md) [Search](HANDOFF.md#search) [AI](club-ai-1214.md)

- [Overseas GMs](overseas-gms-1215.md)
- [Senders](HANDOFF.md#sender-photos-1215) [Awards](HANDOFF.md#gg-1215) [Rumors](HANDOFF.md#rumors-1215)
- [Portraits](PORTRAITS.md) [Caps](../cafe/2026-12-15-cap-initials.md) `e56d8af63`.
- [Shift+F2](HANDOFF.md#editor-977) [Controls](HANDOFF.md#ui-981) [FA](HANDOFF.md#fa-979).
- [Plan](HANDOFF.md#series-1215) [Broadcast](HANDOFF.md#2026-12-14-codex-match-release) [Cafe](../cafe/2026-12-14-patch-notes.md).
- [UI](UI-FRAME.md) [pins](UI-QA-1214.md) [draft](UI-NOTICE-1213.md) [colours](HANDOFF.md#colours-1214) [chart](HANDOFF.md#radar-1215) [icon](HANDOFF.md#icon) [traits](HANDOFF.md#traits).
- [Pitch](pitch-audit-1214.md)

## work

- [Hub](roster-hub-1213.md) [Stats](HANDOFF.md#roster-inputs) [Roster & traits](roster-studio-1214.md).
- [Careers](perf-1214.md) [Speed](speed-1214.md) [Savant / 감독실](HANDOFF.md#savant-1214).

## school-name-1216-ready

- G.schAlias display only (schNm/schNmTxt 12_scout_area, edrSchName 22f, 00_core schScrub). Uncovered: alert/canvas/search. Test `12-16 학교 이름`.

## cafe-ui2-1216-ready

- 34g partner board, staff ages. Test `카페 UI2`.

## roster-xlsx-1216-ready

- [Roster file 모기업/별칭/스태프/구단인물, overseas editor](roster-xlsx-1216.md). Test `12-16 로스터 엑셀`.
## staff-off-1216-ready

- 24n_staff_off/34g: G.cfg.staffOff league switch (effects neutral, contracts frozen, fixed avg pay). Tests `12-16 스태프 끔`; UI check-staff-off-ui-1216.cjs.

## coach-budget-1216-ready

- 19d b3CoachVacSet: empty coach slots reserved in user 운영비 base, unused part not carried. Test `12-16 코치 예산`.

## two-league-s2-1216-ready

- [Plan](TWO-LEAGUE-PLAN.md) stage 2 done; carries the s1 merge (s1 not in main). 89c goalPlace/psMade, ps.firsts. Tests `12-16 양대리그 2단계`. Next: stage 4 (cap bonus there).

## bracket-tree-1215-ready

- 16_league psl2S/psl2View, 06_home homeLg2Body. Test `12-15 양대 리그 대진표`.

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

## fopatch-skip-1213-ready

- [Editor .fopatch](fopatch-skip-1213.md).

## codex-qc-1213

- [Fixes](qc-1213-list.md) [QC](qc-1213.md) [Rules](qc-1213-rules.md)

## cash-flat-1213-ready

- [Cash audit](cash-flat-1213.md). Debt relief. 11-08i/11-09j passed on dc7529b0f.

## stat-real-1213-ready

- [wRC+ baselines](stat-real-1213.md).
## save-safety-1213-ready

- Load/restore safety. Checks in HANDOFF.md.

## 1212-1213 ready

- [Records](review2-records-1213.md) [Inbox](inbox-1213.md) [Affinity](affinity-1212.md).

## long-save-crash-1212-ready

- Cafe 12-12 iPhone inbox crash (75-season save): streamed autosave, render memos, 20-season pitch ledgers. Spike 701-796 -> 248-268 MB, click 204-261 ms at 4x. `long-save-crash-1212.md`.

## kit-crest-1212-ready

- [Gallery & checks](kit-crest-1212/README.md) 6ba6f7d6d on 525e42ea7 passed. Three known 12-11 failures.

## cash-display-1212-ready

- [Finances and renewals](HANDOFF.md#finance-1215).

## war-drs-1212-ready

- [WAR by DRS](war-drs-1212.md) a6948ceb. Prior * retained. DRS + load passed. Known main failures. Same RNG.

## sal-grv-ext-1212-ready

- 187a92b6b → 0aaf65ad9. Signed raises ease user/AI pay grievances at once. Mail explains. Checks in HANDOFF.md.

## delegate-defaults-1213-ready

- [Easy delegation](delegate-defaults-1213.md) AI rules. Blocks 22→0 in 3×5 seasons. Same output.

- [Scouting](HANDOFF.md#scout-lock-1212-ready)
