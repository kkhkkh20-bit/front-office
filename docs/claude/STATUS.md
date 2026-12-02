# Status

Updated 2026-12-02 (ladder review/design).

## Working mode (GitHub account suspended)
- No push / PR / CI. Owner authorized Claude (12-01) to merge other agents' finished branches (Codex etc., reported in docs/claude/HANDOFF.md) and deploy after checks; see AGENTS.md.
- Deploy only from one place. Worktrees cannot build the site (CRLF); build in a fresh clone with `git clone -c core.autocrlf=false <front-office> <tmp>` + `tools/node_modules` junction, then copy `site/ worker/ migrations/ src/core/*.mjs` + `wrangler.jsonc` minus lines 6-8 into a folder, `npx --yes wrangler deploy`. Verify release.json `"commit"`.
- Checks: check-static; start world `node tools/check-foreign-market-baseline-1124.cjs` (PASS line); `ONLY="11-09b"`; ONLY filters for the area. Big filters (결산 156, 외국인 237) take 1h+ locally.
- Do not commit: long11old.txt, long22.txt, notice-draft-1129.md, artifacts/.

## Branches / folders
- main = 7fca2e7 (deployed am 12-01: scout board, returnee door). `fixes-1201` (../fo-scout) = 78dbd79 + f0e4694 + 20cf9a9 (+ this STATUS), deploy pending the 외국인 filter run.
- front-office folder: branch engine-1201, engine audit batch + another agent's uncommitted engine fixes (match UI files 21_cast/22_pbp/23_match_dashboard...). Do not switch branches there. Before deploying it: commit, `git merge main`, keep all patch-note entries, re-run world PASS and engine goldens.
- codex/engine-rules: 56 open issues, no fixes. REVIEW-LADDER-BOUNDARIES-2026-12-02.md + docs/design/ladder-manager-expansion-2026-12-02.md. Manager UI/static/world/rule PASS; worker tests 41/44 (3 newline-only schema failures).
- codex-balance branch: Codex balance harness (not reviewed yet).

## fixes-1201 contents
- Overseas: 영입 가능 선수 tab (16b ovlAvailView), league FA list, recruitment focus + scout recommendations (35i_rec_focus, 33g; grade A-D vs our squad; weekly mail rfDaily).
- Scouts: region familiarity for domestic REG too (scFam, +1 skill at 75 via effSkill, off in world build), legacy since -999 -> s.fs (scFsFix daily), local contract scouts outside scoutMax (scCount/stCnt, SB_LOC_MAX 3, 1 per country, own country only), analysts video/data first pass on league knowledge (wkData, capped below 'tight'), world assignment map (33f sbWorldMap).
- Money: posting income excluded from surplus return; earmarked from reserve sweep (full this settlement, half next: postFundEar/postFundRoll); cash >= 50%/100% of cap -> owner overrun +5/+10%p and approval +.1/+.2 (capCashLv, all clubs).
- Coaches: role-change offers for contracted coaches (89e coachMoveTerms/coachMove, like/ok(+10%)/dislike, swap).
- UI: field diagram numbers = real batting order; design pass (mobile title, inbox bar/pill, roster/foreign/draft tables fit, ovfMark fade on scrollable cards, trade dup salary, calendar cell height, GM profile team-build card).
- Tests updated old->new: #589/#591 (returnee mail acts 3->4), 스카우트 배치판 11-30 (local scouts cannot go domestic), 세계척도 P3 / 카페 11-19c (wkData excluded).

## Known failing checks
- `[대회 키트] 엔트리`; RNG goldens `자책 난수 호환`, `자책 오류 난수`, `#864 정상RNG`, `#980 정상경기RNG`; `#962 자격`; `카페 11-25 선수 화면`; check-overseas-league-rosters-1123 checksum; check-critical-warn-1121 timeout; check-more-menu.

## Next
- Design audit leftovers (12-01): button heights per toolbar, same-class H3 sizes, mobile tab strips under the "?" button, staff-data/club-info card text, settings patch-note table, standings mobile 차 column.
- Match screen cleanup (owner 12-01): drop the bottom lineup bar, side panels show today's PA results, bench PH/PR options, bullpen readiness vs next 3 batters. Wait for engine-1201 merge (same files).
- FM-style scope/budget strip; scout report text (strengths/weaknesses) on recommendations.
- Roadmap memory roadmap-1129 (season recap, prospect overhaul, FM contract window, finer ratings).
