# Status

2026-12-17 KST. [Deploy](../../DEPLOY.md) [Search](HANDOFF.md#search) [AI](club-ai-1214.md)

- [Overseas GMs](overseas-gms-1215.md)
- [Senders](HANDOFF.md#sender-photos-1215) [Awards](HANDOFF.md#gg-1215) [Rumors](HANDOFF.md#rumors-1215)
- [Portraits](PORTRAITS.md) [Caps](../cafe/2026-12-15-cap-initials.md) `e56d8af63`.
- [Shift+F2](HANDOFF.md#editor-977) [Controls](HANDOFF.md#ui-981) [FA](HANDOFF.md#fa-979).
- [Plan](HANDOFF.md#series-1215) [Broadcast](HANDOFF.md#2026-12-14-codex-match-release) [Cafe](../cafe/2026-12-14-patch-notes.md).
- [UI](UI-FRAME.md) [pins](UI-QA-1214.md) [draft](UI-NOTICE-1213.md) [colours](HANDOFF.md#colours-1214) [chart](HANDOFF.md#radar-1215) [icon](HANDOFF.md#icon) [traits](HANDOFF.md#traits).
- [Pitch](pitch-audit-1214.md)

## unified-id-1219

- [Plan](UNIFIED-ID-PLAN.md): owner decided no deletion of retired records; order a -> c -> d. Stage a deployed: 22ia_roster_numbers (rsNoPrep in exlStyJoin, G.rosterSet.pmap), roster file 인물번호·구단번호. Stage c1: 96u_uid (registry G.uid, uidOf/personOf/clubOf, uidSync at newGame/migrateDraft/daily; nothing reads it yet), same-output via STRIP=tools/same-output-strip-uid-1219.cjs. Test `12-19 통합 번호`. Stage c2: 87u_club_eras (clubEraAt/clubEras/clubLogoAt, read-only merge of G.tnames + ownership history + lg2 + stad.names + successors; stores nothing; fold/merge slots t.fold, tnames[].from). Stage c3: 35u_club_eras (clubErasBlock at the top of the chronicle tab, uidTag in editor headers); screens were NOT mass-converted to clubOf (league-parity files untouched). Next: stage d (pre-start people and folded clubs from roster files).

## hover-card-1217

- 53b_hover_card: PC name hover card (player-screen report). Test `12-17 미니 프로필`.

## work

- [Hub](roster-hub-1213.md) [Stats](HANDOFF.md#roster-inputs) [Roster & traits](roster-studio-1214.md).
- [Careers](perf-1214.md) [Speed](speed-1214.md) [Savant / 감독실](HANDOFF.md#savant-1214).


## nt-qc-1217 deployed

- 84 ntReport/ntGamesLeft/ntNoShow, ntSquad fill, 84b ntTiredSp, 76 ntRosSig. Test `12-17 대표팀 QC`.

## m3d-1217-ready

- [Mobile 3D memory](m3d-1217.md): budget.mjs phone profile, sheets freed, 2D after lost context/crash. Tests `12-17 모바일 3D`; browser check-3d-mobile-memory.cjs.
## posting-clause-1217-ready

- 61p: no posting demand with 2+ contract seasons left unless clause p.postC is open; ext table row; AI aiPostClauseN. Test `12-17 포스팅 특약`. Merged main 14487c2b; seed 33 opening differs (AI clause premium, RNG count equal).
## roster-two-path-1217 deployed

- 72y_roster_make: new roster = 능력치로(base league, ratings kept) / 성적으로(untouched ratings cleared, 3-season stats). File row 만드는 방식; 22i rate mode = no stats for blank ratings. Test `12-17 로스터 두 갈래`; UI check-roster-make-1217.cjs.

## legend-league-1216-ready

- 35zj: NPB raised stars ~untradable, MLB 10-5/NTC veto. Test `리그별 레전드`.

## conv-1216-ready

- 47c_convert/39i_convert: HS two-way record (id hash), entry wish (P/B/이도류), GM suggests in meeting, player decides (cvWill, no count). 12-13 twSwitch lock → will. Test `12-16 투타 전향`; UI check-convert-ui-1216.cjs.

## face-race-1217-ready

- [Race tags](PORTRAITS.md#race-tags-12-17). Test `12-17 얼굴 인종`; UI check-face-race-ui-1217.cjs.

## cafe-ui2-1216-ready

- 34g partner board, staff ages. Test `카페 UI2`.

## roster-xlsx-1216-ready

- [Roster file 모기업/별칭/스태프/구단인물, overseas editor](roster-xlsx-1216.md). Test `12-16 로스터 엑셀`.
## staff-off-1216-ready

- 24n_staff_off/34g: G.cfg.staffOff league switch (neutral effects, frozen contracts, avg pay). Tests `12-16 스태프 끔`; UI check-staff-off-ui-1216.cjs.

## coach-budget-1216-ready

- 19d b3CoachVacSet: empty coach slots reserved in user 운영비 base, unused part not carried. Test `12-16 코치 예산`.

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
## 1212 deployed

- Load/restore safety. Checks in HANDOFF.md.

## 1212-1213 ready

- [Records](review2-records-1213.md) [Inbox](inbox-1213.md) [Affinity](affinity-1212.md).

## long-save-crash-1212-ready

- Cafe 12-12 iPhone inbox crash (75-season save): streamed autosave, render memos, 20-season pitch ledgers. See `long-save-crash-1212.md`.

## kit-crest-1212-ready

- [Gallery & checks](kit-crest-1212/README.md) 6ba6f7d6d on 525e42ea7 passed. Three known 12-11 failures.
- [Save crash](long-save-crash-1212.md) [Kits](kit-crest-1212/README.md) [WAR](war-drs-1212.md) [Finance](HANDOFF.md#finance-1215); pay grievances, save safety in HANDOFF.md. [Records](review2-records-1213.md) [Inbox](inbox-1213.md) [Affinity](affinity-1212.md).

## delegate-defaults-1213-ready

- [Easy delegation](delegate-defaults-1213.md) [Scouting](HANDOFF.md#scout-lock-1212-ready)

## swap-ys-1217-ready

- 03_depth ysSwap (user ysSwapUser, AI aiYsUp) 정식↔육성 맞바꾸기. Test `12-17 정식 육성 교체`; UI check-ys-swap-ui-1217.cjs.
## terr-region-1217-ready

- 10b terrHomeSet: roster-file starts store t.homeCity once (표시 연고지 known city, else 키움/히어로즈/넥센 on non-서울 slot -> 서울); teamArea/terr map/13p school partner read clubHomeCity. Old roster saves via migrateDraft (G.terrHome). Shares unchanged (owner call). Test `12-17 연고 권역`.

## talent-growth-1217

- Level ref 30/club, Jan 1 class top-up, elite ×clubs. Test `12-17 리그 성장 신인`.
## coach-qol-1217 deployed

- coachAbBox(c,to) .role-hi=cRoleUseKeys(to); coachStudyFields(c,all); 'str' gain in c.strUp; 호주 close already 11/10. Tests `12-17 코치 연수`/`호주리그`.

## study-qc-1217 deployed

- Owner QC: staff off = no coach course/fee (user+AI); coachDuty() shared on-duty test (training, study, 2군 delegation waits while fm away/pending); study preview/result via coachStudyShownAfter/coachStudyResultText (cap note only if h.capped); AI review first offseason day Nov 2-Dec 15 (S.ctAiY, late tickets T.hr hashed); fall league prorated by sisFlDays. Test `12-17 연수 QC`.
