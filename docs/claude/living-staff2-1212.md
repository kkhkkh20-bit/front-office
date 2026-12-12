# Living staff stage 2 (12-12): foreign OBs and overseas club staffs

Code: src/engine/market/35n_ovs_staff.js (+ hooks in 02_offseason, 35a_ovs_league, 32_people, 33_ob, 35j_agencies, 10_draft; UI in 08_ob_feats_abroad, 39_player_sheet, 35_full_player_profile, 53_person_card, 16g_club_home, 33h_agencies). Tests: ONLY="외국인 OB 12-12" (4).

## Design
- Short-career foreign retirees (>=1 season here, hash chance .35+ys*.08+war*.01, cap .85, age<62) get a job at home in G.fob: coach/scout at a club of their league, or agent at an agency of their region. Long-career OBs (G.ob) go home with chance .6 (abroad job, out of our candidate lists) or stay as foreign coach/scout candidates (com -6, salary +15, interpreter note). Home-goers can come back later (ys>=5, age<=58, hash .14/yr).
- Overseas club staffs (mgr/pc/bc/sc) are derived from hashes per 3-6-year era and are NOT stored; a G.fob holder replaces the native in his slot.
- All randomness is hash-based (fobU / withRng(rngHash)); main R() untouched. Off during WORLD_BUILD. Cap 140 fobs; save ~4 KB after 10 seasons.
- Migration (fobMigrate in migrateDraft): RNG-free, idempotent; adds fobs only for foreign retirees since game start. OB foreign origin is derived (obFr), not stored, so new worlds stay identical.

## 3 seeds x 10 seasons (tools/perf-long-save copy, end of season 10)
| seed | fobs (working) | overseas seats held | agents | long-career foreign OBs | hired back by our clubs | save bytes |
|---|---|---|---|---|---|---|
| 7 | 21 (21) | 15 | 6 | 0 | 0 | 3968 |
| 11 | 21 (21) | 18 | 3 | 0 | 0 | 3986 |
| 22 | 19 (19) | 17 | 2 | 0 | 0 | 3545 |
Long-career foreign OBs (obFromPlayer path) did not occur in 10 seasons on any seed, so the hire-back path is covered by rule tests only. Seed 7 ran on the engine before the obWhere 'abroad' fix (affects that path only).

## Checks (after merging origin/main)
- Build, static (14030 declarations): pass.
- Feature 4/4, 11-09b 28/28: pass.
- 12-11: 128/129. The failing "[post-review 12-11] 견제 강화는 유저의 도루 지시도…" fails identically on unchanged origin/main.
- check-same-output: FAIL vs stored baseline at "setup", but every stage hash (newGame..open+40, seeds 11/22/33) is identical to unchanged origin/main; the baseline is stale on main. Baseline not rewritten.
- Screenshots living-staff2-1212-ui/ (1366x768, 390x844): OB view, overseas club staff, retired player history tab, coach card. PC scrollHeight = innerHeight, 390 scrollWidth = 390. Sheet NaN/undefined stat cells come from the capture's synthetic history rows, not game data.
