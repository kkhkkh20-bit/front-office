# roster-xlsx-1216 (cafe 12-16 김응삼)

- 모기업 cause: rosterSetApply dropped the column, exlClubEdit rejected it, export read missing t.parent. Now pName via edrTeam; '독립 구단' on an indie club is ignored (old files).
- 구단 columns appended after logo: 별칭 nick, 바탕색 c3, 모기업 재무 건전성 pHealth, 구단주 성향 owner (label).
- 스태프 sheet (RS_SLOT job codes) in every export and the template. Role-aware pitcher roles only when the 선수 sheet has SP/RP (old P-only files keep roles).
- 구단인물: preset figures/legends exported with 인물 id; text edits -> G.rosterSet.loreEdit, read via clubLoreEdited (22c). Clearing ids makes that club custom.
- tpal: c2/c3-only logo edits now count.
- Overseas GM editor: edrSeatOk() gates pencil (01_layout, fm header, mobile menu), finder, FM 'edr'.
- Not done: 자금/예산/목표/인기/시설/티켓/빚/스폰서/신뢰/지원 columns (claim resets or season state); 분석원·의료진·프런트 rows (R() on creation, created later, editor cannot edit); overseas club name/office staff/budget in editor; live roster update (22m) ignores 별칭/모기업.
- Pre-existing main failures (2149a12ec): 12-16 양대리그 5단계 x4 (__ps5Src), 12-16 인터뷰 x1. same-output baseline stale on main (BASE_ENGINE=main passes).
