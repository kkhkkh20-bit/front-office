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

## roster-two-path-1217-deployed

- 72y_roster_make: new roster = 능력치로(base league, ratings kept) / 성적으로(untouched ratings cleared, 3-season stats). File row 만드는 방식; 22i rate mode = no stats for blank ratings. Test `12-17 로스터 두 갈래`; UI check-roster-make-1217.cjs.

## legend-league-1216-ready

- 35zj: NPB raised stars ~untradable, MLB 10-5/NTC veto. Test `리그별 레전드`.

## conv-1216-ready

- 47c_convert/39i_convert: HS two-way record (id hash), entry wish (P/B/이도류), GM suggests in meeting, player decides (cvWill, no count). 12-13 twSwitch lock → will. Test `12-16 투타 전향`; UI check-convert-ui-1216.cjs.

## roster-xlsx-1216-ready

- [Roster file 모기업/별칭/스태프/구단인물, overseas editor](roster-xlsx-1216.md). Test `12-16 로스터 엑셀`.
## staff-off-1216-ready

- 24n_staff_off/34g: G.cfg.staffOff league switch (neutral effects, frozen contracts, avg pay). Tests `12-16 스태프 끔`; UI check-staff-off-ui-1216.cjs.

## two-league-s2-1216-ready

- [Plan](TWO-LEAGUE-PLAN.md) stage 2 (carries s1). Tests `12-16 양대리그 2단계`. Next: stage 4.

## living-world-s2-1214-ready

- [Stage 2](LIVING-WORLD-PLAN.md): hashed home schools (91g), ex-manager/coach second careers.

## hs-improve-1213-ready

- 13n_hs_decide roles, squad, mail, promotions. [QC](qc-1213.md).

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

- Cafe 12-12 iPhone inbox crash (75-season save): streamed autosave, render memos, 20-season pitch ledgers. See `long-save-crash-1212.md`.

## war-drs-1212-ready

- [WAR by DRS](war-drs-1212.md) a6948ceb. Prior * retained. DRS + load passed. Known main failures. Same RNG.

## sal-grv-ext-1212-ready

- 187a92b6b → 0aaf65ad9. Signed raises ease user/AI pay grievances at once. Mail explains. Checks in HANDOFF.md.

## delegate-defaults-1213-ready

- [Easy delegation](delegate-defaults-1213.md) AI rules. Blocks 22→0 in 3×5 seasons. Same output.

- [Scouting](HANDOFF.md#scout-lock-1212-ready)

## terr-region-1217-ready

- 10b terrHomeSet: roster-file starts store t.homeCity once (표시 연고지 known city, else 키움/히어로즈/넥센 on non-서울 slot -> 서울); teamArea/terr map/13p school partner read clubHomeCity. Old roster saves via migrateDraft (G.terrHome). Shares unchanged (owner call). Test `12-17 연고 권역`.
