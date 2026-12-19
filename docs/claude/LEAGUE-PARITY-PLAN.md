# League parity plan (owner 12-18)

Owner: "a high-school club, a Japanese club or an American club should run in the same style as ours, only the rules differ. Why is the interface different?"
Target: the domestic first-team GM desk is the reference. Every managed pro club (domestic, MLB, Triple-A, Japan, Taiwan) uses the same menus, screens and department structure. League differences live in data (`leagueRules(lg)`). AI clubs use the same structure (parity).

## 1. What the domestic user club has

| Area | Menu / screen (src/ui) | Engine (src/engine) | Store |
|---|---|---|---|
| Coaches: 26 seats (1st team 14, farm 8, third/rehab 4), 12 ability keys, contracts, clans, raids, interim, study leave, internal promotion, growth effect | 스태프 (`staff/34_staff`, `34b_staff_fm`, `34c_train_coach`, `48b_coach_study`) | `staff/24_coaches`, `89_coach_market`..`89e`, `73_firings`, `74_internal_promo`, `99c_playing_coach` | `G.coach[tid][role]`, `G.cmarket`, `G.coachX` / `G.orgT[tid].coachX` |
| Manager: style, tactics, pledges, conflicts, visits, voice | 스태프, 감독실 (`career/53c_manager_room`) | `staff/30_manager`, `43`..`47k`, `79_mgr_pledge`, `85_mgr_fit`, `93_mgr_conflict` | `G.mgr[tid]`, `G.mmarket` |
| Medical: team doctor (md), trainer (at), S&C seats; injuries, rehab, pain injections | 의료 (`staff/34d_med_overview`, `34e_med_staff`, `players/35c_inj_body_map`, `35d_inj_views`) | `staff/24m_med_staff`, `development/31_dev_medical`, `matches/06i_inj_scene` | `G.medSt.t[tid]` |
| Scouts | 스카우트 (`staff/33*`, `61_scout_chief`) | `market/17_scouting`, `66_scout_chief`, `draft/12_scout_area`, `64_scout_obs`, `67_scout_trip` | `G.scouts` (user), `G.lgStaff[tid].sc` (AI) |
| Data team (analysts) | 데이터 분석 (`staff/34f_analyst_board`, `players/39j_savant_report`) | `staff/40_analysts`, `media/89_data_report` | `G.analysts` (user), `G.lgStaff[tid].an` |
| Front office: ops, dev, pr, mkt, intl | 스태프 > 프런트 (`staff/34f_front_office`) | `staff/95_front_office` | `G.frt.t[tid]` |
| Finance, budget, owner | 재정, 구단주·목표 (`finance/38*`, `career/29_owner_media`) | `finance/19*`, `staff/94_owner_push`, `finance/57_club_econ` | `G.spend`, `G.goals`, `G.boss[tid]`, `t.cash` |
| Game plan / prep / reviews | 경기 운영 (`players/46*`) | `staff/47d`..`47k`, `86_ai_plan` | `G.mgr[tid]`, `G.gp*` |
| Team meetings, player talks | 감독실, 선수 면담 (`career/53*`) | `career/53b_team_meetings`, `83b_player_talk`, `media/52_interviews` | `G.meet*`, player fields |
| Contracts, FA, trades, foreign | 영입·계약, 트레이드 (`contracts/*`, `market/*`) | `contracts/*`, `market/16*`, `26*`, `08_market_engine` | player fields, `G.fa` |
| Draft | 스카우트 > 드래프트 (`draft/31_draft_board`, `34_draft_room`) | `draft/10_draft`, `62`..`70`, `94_second_draft` | `G.draft`, `G.dpool` |
| Farm, development plans, camps | 훈련·육성 (`staff/69_dev_plan`, `69b_week_plan`) | `development/76_dev_plan`, `76b`, `79_camps`, `players/03c_third_squad`, `league/92_futures_league` | player fields |
| Fans, media | 소식함, 팬 (`media/*`) | `media/18`..`95c`, `finance/56_fan_ops` | `G.news`, `G.fan*` |

## 2. Same item for other clubs

S = same system, D = different (thinner) system, N = none.

| Item | Overseas, user GM | Overseas, AI | School (director) | School, AI | Files |
|---|---|---|---|---|---|
| Coaching seats | D: 10 roles, `skill`/`grow` only, no ability map, no clans | D: same, hash natives (`ovsNative`), AI swaps in Feb/Jul/Sep | D: 2–3 assistants (`p`,`b`,`d`), one `dv` value | D: same, derived | `market/35x_ovs_coaches`, `35n_ovs_staff`, `draft/13t_hs_staff` |
| Manager | D: style key, `skill` | D | D: head coach `sty`/`rep` | D | `35x`, `staff/91_schools` |
| Medical staff | N | N | N | N | — |
| Injuries / rehab | N (season sim has no injury episodes) | N | D: amateur injuries (`amInj`, `hsfSetOut`) | D | `draft/13f_hs_season`, `13_amateur_league` |
| Scouts | D: one `sc` seat sets estimate accuracy | D | N | N | `35x ovgmScoutView`, `35f_world_scout` |
| Data team | N | N | D: student manager (stat) | N | `13t` |
| Front office departments | N | N | D: student managers (kit, road) | N | `13t` |
| Finance / budget | D: payroll, tax, staff budget, owner budget | D | D: school account, parents, support (`13p`) | D | `35t_ovs_moves`, `draft/13p_school_support` |
| Owner / board | D: goal + trust in the office | D | D: school support | D | `35r_ovs_office` |
| Game plan | D: 8 tactic keys, batting/rotation slots | D: manager defaults | D: school policy (`13j`) | D | `35y_ovs_tactics`, `35p_ovs_plate` |
| Team meetings, player talks | N | N | D: decide/convert talks (`13n`, `39i_convert`) | N | — |
| Contracts, FA, trades | D: own rules per league (arbitration, posting, 40-man, Japan FA) | D | N (recruiting `13e`) | N | `35q_fa_japan`, `35v`, `35w`, `35zb`, `35ze`, `35zi` |
| Draft | D: own draft room | D | N (players are drafted) | N | `35z_ovs_draft`, `35za_ovs_prospects` |
| Farm / development | D: `ovgmDevelop` (coach effect only) | D | D: `13k_hs_development`, academy | D | `35x`, `13k`, `13v` |
| Fans / media | N | N | D: community, buzz (`13u`, `13d`) | D | — |
| Screens | separate desk (`league/16j_ovs_office`, `16k_ovs_team`, `16l`, `16m`, `16n`) | club page | separate office (`draft/34d_hs_office`) | club page | — |

Biggest gaps: (1) no medical staff or injury episodes abroad, (2) overseas coaches have a different person shape (no ability map, no growth, no clans), (3) no front office / data team / scouting department abroad or at schools, (4) separate desks and screens per league (`ovgm*`, `hso*` UI) instead of the domestic menus, (5) rule numbers scattered as constants (`ovgmLimits`, `R40`, `OVGM_DRAFT_ROUNDS`, `OVJP_*`, `OVUS_*`, `GM_TOURN`) next to the domestic `RULESETS`.

## 3. Why they differ

- Storage: domestic departments are keyed by domestic team id (`G.coach[tid]`, `G.medSt.t[tid]`, `G.frt.t[tid]`). Overseas clubs are `(lg, index)` pairs with no team object; schools are keyed by name. None of the stores accept them.
- UI: domestic screens read `G.user`, `coachesOf(G.user)`, `medSeat(G.user,…)`; overseas desks were written from scratch (`ovgm*`) and school offices too (`hso*`).
- Cost: domestic coach markets draw main `R()` per seat; abroad (78 clubs) that would change the world and the RNG stream, so 35x/35n derive staff from hashes and store only replacements.
- Engines: overseas seasons run the light plate engine (`35p`), which has no injury model, so medical staff had nothing to act on.

## 4. Design

1. **League rules object.** `leagueRules(lg)` (96_club_common) returns the same keys for `kr`, `MLB`, `AAA`, `NPB`, `CPBL`, `hs`: `games`, `roster{org,registered,active,activeLate,pitch,rotation,dev}`, `foreign{registered,active,oneSide,asia,native,exempt}`, `draft{rounds,order,lottery,date,shared}`, `fa{svc,svcCollege,intl,arb,days}`, `posting{out,in}`, `pay{min,cap,tax,floor}`, `school{grades,gradMonth,entryMonth,tournaments}`, `staff{coach[],med[],front[],scouts,analysts}`, `unit`. Domestic values come from `ruleset()`; overseas from the existing constants. Later stages move readers to it (one league at a time) and then move the constants into it.
2. **Club interface.** `clubDepts(lg,id)` returns `{mgr, coach{CROLE seat}, coachX[], med{md,at}, front{ops..intl:{h,s}}, scouts[], analysts[], office, rules, unit}` in the domestic person shapes. Domestic clubs return stored people. Overseas and school clubs map the existing crew (35x roles -> CROLE: hc,pc,bp,bc,dc,cc,rc, dev->fm; mgr -> manager; sc -> first scout; school p/b/d -> pc/bc/dc) and derive the other seats.
3. **Filling abroad.** Derived, not stored: seats come from `ovsNative(lg,c,seat,y)` tenure eras (3–6 years) plus hash traits; abilities from `cAb` (hash), medical people from `mkMed(role,key)`, front office from `mkFrt(key)` (both already hash-only). Only a contract a GM signs is stored (35x `crew`), now with the domestic ability map. Seat caps per league (`leagueRules(lg).staff`): MLB 15 coach seats, Triple-A 8, Japan all 26 (first team, farm, third squad), Taiwan 11, school 3; medical 2 per pro club, none at schools; front office 5/1/5/4/0; scouts 4/0/3/2/0; analysts 6/1/3/1/0.
4. **AI parity.** AI and user clubs of a league get the identical structure from the same function; a user taking a club changes nothing in it.
5. **World and RNG.** No main `R()`, no `withRng`, nothing during `buildWorld`; reading writes nothing. New-game world identical.
6. **Old saves.** Stage 1 stores nothing, so an old save reads the same structure without a migration (repeated loads leave the save and the RNG unchanged). The ability map of a signed overseas coach is derived from id/skill/grow on read, not stored: the season review copies hired crews into its archive (`35r` `summary.staff`, kept `OVL_KEEP` seasons), so storing it would grow every save (first try did exactly that; caught by same-output at season end). Once a stage lets overseas staff change (growth, injuries, hires of new departments), that stage adds the stored field and a load migration that fills it with the derived value: idempotent, hash-only, no visible change on load.
7. **Size and speed (seed 11, new game):** save 4.6 MB; a domestic coach record ~504 B, 260 coaches = 133 KB. All 78 overseas clubs derive 1,986 people in 48 ms. Storing them would add ~0.9 MB (+20%) and every winter roll; so stay derived, store only signed contracts and people who change state (hired, injured, grown). Cap: stored overseas staff only for clubs a GM has touched plus signed contracts; never full stores for 78 clubs.

## 5. Stages

Scope change (owner 12-19 night): the school director mode keeps its own logic and is out of this unification (`clubDepts('hs',…)` stays as a read-only view). Japan, the US leagues and other overseas pro leagues use the domestic screens, departments and staff structure; only `leagueRules(lg)` differs. The US organization gets real minor-league linkage (Triple-A and a new Double-A), shown like the domestic first team / futures / third squad.

MLB↔Triple-A movement already exists (12-19 check): `35t ovgmCall`/`ovgmCallOptions` (same-role swaps, minimum stay 15 days pitchers / 10 days hitters via `e.ogMoved`, five option moves a season), `35l` 40-man (`R40`: 40 max, 26 active, 3 option years, DFA after 7 days, waivers, outright, release, winter rule-5-style protection up to 39), AI clubs use the same functions. Double-A exists only as the "origin level" string of foreign candidates (`12_foreign`).

| Stage | Work | Done when |
|---|---|---|
| 1 (deployed) | `leagueRules(lg)`, `clubDepts(lg,id)`, derived overseas departments in domestic shapes (nothing stored), shared `clubStaffRow` + `clubDeptView` | Tests `12-18 리그 공통` pass and fail on main; same-output equals main at every stage; domestic staff HTML hash equals main |
| 2a (deployed 433f2fa0) | Overseas club page gets the domestic 운영진·스태프 tab (`clubDeptView`); `leagueRules` adds DH, extra innings, re-registration wait, options, minors, legend protection; the desk's rules box shows a league-vs-domestic table (`leagueRulesRows`) | Tests; 1366/390 screenshots; same-output equals main |
| 2b-1 (deployed c2e0158c) | The desk's 감독·코치 tab also shows medical, front office, scouts and analysts through `clubDeptView` (read-only, derived) | UI check at 1366/390; 해외 group 420/420 |
| 2b-2 (deployed d0dfe74a) | The desk's 출전 가능 선수 count line has the shared ? help with the league roster rules and the domestic value where it differs (`leagueRosterNote`) | UI check at 1366/390; 해외 group 427/427; same-output equals main |
| 2b | Overseas GM desk: 단장실 tabs become the domestic menu entries (스태프, 선수단, 경기 운영, 영입·계약, 트레이드, 스카우트, 재정) rendered by the domestic screens with a club ref; `ovgm*` panels become adapters or go away | Overseas GM uses the same menu; no `ovgm*` desk panel left except league-only tools (40-man, posting) |
| 3 | Staff hiring abroad through the domestic flows for every department (coach, medical, scouts, analysts, front office); stored per club only on change; coach effects abroad read `cAb` keys (`ovgmDevelop`, `ovgmFactors`); AI overseas clubs hire by the same rules | Hire/fire/extend parity tests user vs AI; size per season measured |
| 3 (12-19) | Department hiring abroad (`35zn_ovs_depts.js`): medical, front-office heads, scouts after the first, analysts per league seats; domestic candidate generators; separate department budget; same quote/sign for user desk and AI (Feb/Jul/Sep); effects only from hires above the default incumbent (US injury days, match prep, scouting knowledge) | Tests `12-19 해외 부서 인사`; desk UI at 1366/390; same-output new-game equal to main |
| 4a (12-19) | US active roster + injured list (see the measured section) | Tests `12-19 미국 현역 명단`; same-output new-game equal to main |
| 4b (12-19) | US Double-A: 28 people per organization (`G.ovr.AA`, lazy hash build), Triple-A 28-30 kept by AA promotions / demotions, AA season lines, Double-A section on the Triple-A club page, minor-contract selection with a 40-man DFA; injury rate raised to the public figures | Tests `12-19 미국 더블A`; players used 46-47 per club; save +gz measured |
| 4 | US minors: Double-A league (fictional names, same naming scheme as Triple-A, one affiliate per MLB index), MLB / AAA / AA shown as first team / futures / third squad on the domestic entry and futures screens; minor games through the futures sim path; minor lines kept for call-up decisions and MLE; AI call-ups for injury, slump and September 28 | Season counts of MLB↔AAA moves, 0 clubs over 40, out-of-options players waived; rough comparison with public transaction counts (source cited); new-game world unchanged (AA built after the world, `withRng`) |
| 5 (12-19) | Desk 재정 tab and side-menu entry (`16n_ovs_finance.js`) with the domestic sub-tabs 올해 예산 / 향후 연봉 / 한도·세금 over one read-only finance object (`clubFin` in 96): player budget (= `ovgmFinance`), owner goal, coaching and department payroll, five-season contract table, US tax brackets, league rules table | Tests `12-19 해외 재정` (numbers equal `ovgmFinance`, `ovgmCrewFinance`, `ovdFinance` for every club; RNG and save untouched); UI at 1366/390 |
| Menu (12-19) | Desk menu merge: the overseas GM side/mobile menu uses the domestic entries 선수단 · 경기 운영 · 트레이드 · 영입·계약 · 스카우트 · 스태프 · 재정; every desk tab maps to one entry (`OVGM_SECTION` in 16j: call/forty -> 선수단, tactics -> 경기 운영, winter -> 영입·계약); the desk shows only the current entry's tabs as sub-tabs (a club page keeps every tab); UI only, engine and same-output unchanged | Tests `[12-19 단장실 메뉴]`; `check-league-parity-ui-1218.cjs` desk menu merge at 1366/390 |
| Bodies (12-19) | League bodies abroad and school bodies (`68d_league_bodies.js`, UI `16o_league_bodies.js`): commissioner, players' union head, terms, agreement and decisions per league (US 5-year agreement with a rare December lockout, Japan winter talks, Taiwan no bargaining); one amateur body per country for schools (president, tournaments, pro-contact rules read from leagueRules). All pure hashes; only `G.lgbN` (last news day) is stored, on news days. Applied terms: NPB foreign limit (35s `ovgmLimits`) and the lockout trade freeze (35zb). Not applied yet because the readers are in other sessions' files: US min salary / tax line / Super Two (35ze, 35t), NPB FA years (35zi), lockout for extensions and winter offers (35t, 35v), leagueRules MLB pay (96): each needs a one-line `lgbTerm` read plus its `LGB_APPLY` flag. Screens: 리그 › 협회 › 해외 기구 / 고교 기구; the overseas league row links to it (16b belongs to another session) | Tests `[12-19 해외 기구]`; UI check league bodies at 1366/390 |
| Overseas managers (12-19) | Domestic clubs hire overseas-league managers through an overseas agency (`89f_ovs_managers.js`, UI `33i_ovs_managers.js`): agency trust 30+, once per agency per season, meeting fee; candidates join `G.mmarket` and sign through `hireMgr`; each asks for a 1~3 coach clan (`c.ovc`, leaves with him more often in `clanLeave`; declining costs rel -8); first-season adaptation read only by `mgrFx`/`effC` (stage words, no %); AI clubs use the same generator/fee rarely (build/tight plan or pct<.43 after 30 games, 6% hash gate) inside `aiMgrHire`. All draws hashed. | done |
| Box scores and in-game injuries (12-19) | `35zq_ovs_injury.js`, UI `16p_ovs_box.js`: regular-season `ovgmGame` (35p) snapshots every lineup row and stores the game's lines in `gm.bx` (own club last 25 games, others last 2 game days, same as the domestic 25); each participant rolls a hashed in-game injury (`e.gij`; pitchers/starters/age higher; US leagues x.55 because of the 35zl season schedule; hired medical staff lowers chance and length via `ovdEdge`/`ovdInjF`); hurt players leave `ovsPlateGroups`, MLB 10+ days go on the IL (`ovusIlSpan`). Box sheet in the shared sheet, list and hurt list on the own club's schedule page. Not covered: `ovgmReady` (35t, other session) still ignores `e.gij` for trades/moves; the legacy weekly path (`gm.rules!==1`) and 16b's league scoreboard (other session) have no box links. | done |
| Overseas league news (12-19) | `95d_ovs_news.js` (`G.ovln`, prefix ovln because 35zt owns ovn): daily, RNG-free reads of the stored box scores per league (no-hitter/CG shutout, 14+ K, cycle, 3+ HR, 5+ H, 7+ RBI, top 3 a day; win streaks 7/10/13/16, losing 10/13/16; injuries 20+ days), weekly division-leader changes after 20 games, champion. 해외 뉴스 gets league chips (`UI.kwl`) and the overseas screen a 리그 뉴스 button (`ovlnGo`). Off during buildWorld; old saves start empty. |
| 5 | Finance and budget abroad on the domestic 재정 screen (payroll, tax, staff budget, owner goal) | Same screen; numbers equal the existing `ovgmFinance` |
| 6 | Injuries and medical abroad: shared injury model in the plate engine (hash streams), medical seats act | Same injury tables; same-output explained |
| 7 | Rule readers move to `leagueRules` (roster/foreign/draft/FA/posting checks); constants removed. Rule-5 draft (deferred from 4) | No rule constant read outside `leagueRules` |
| 8 | Meetings, player talks, media/fans abroad through the same modules; decide whether the overseas start can be switched on again (`ABROAD_START_ON` stays false until the owner decides) | Report |

## US affiliate traffic, measured 12-19

`tools/measure-us-moves-1218.cjs` (measurement only, wraps engine functions, no RNG draws), seeds 11/22/33, first MLB season (2026), 30 clubs:

| seed | MLB←AAA per club | DFA per club | DFA for the option limit | waiver claims | club-days over 40 | largest MLB club | players on an MLB club roster in the season (avg / min / max) |
|---|---|---|---|---|---|---|---|
| 11 | 4.9 | 0.9 | 0 | 6 | 0 | 32 | 35.4 / 31 / 43 |
| 22 | 5.4 | 0.8 | 0 | 3 | 0 | 32 | 36.2 / 31 / 42 |
| 33 | 4.9 | 0.6 | 0 | 1 | 0 | 32 | 36.8 / 34 / 42 |

Public comparison: the record for players used by one club in a season is 70 (2024 Marlins; matched by the 2025 Orioles), and a club using 60 is a franchise record for the 2024 White Sox (Guinness World Records, fishonfirst.com, mlb.com). Since 2022 a player can be optioned at most five times a season, an option year is spent after 20 days in the minors, and the active roster is 28 from September 1 (mlb.com glossary "Minor League Options"; Wikipedia "Major League Baseball transactions"). The game already uses the five-options limit, 26/28 active and the 40-man rule; 0 clubs went over 40.

Gap: about 5 call-ups and 36 players per club per season, roughly half of real club turnover. Cause: an MLB club keeps 30-32 people (28 from `OVR_SLOTS` + spotlight players) and the plate engine picks the 26 active from them, so injuries and slumps are covered from inside the club instead of by a call-up; AI looks for one swap a week with a 50% roll (`ovgmWeek`). No out-of-options player was designated in the season (the option-limit DFA path did not fire).

Stage 4a (built 12-19, `35zl_us_roster.js`): MLB clubs hold 26/28 active plus the injured list in the US-calendar regular season; extras are optioned (option year via `r40Sync`, out of options -> DFA, a sixth option move -> DFA); a short club recalls the best healthy Triple-A player of the short side (missing position first, 40-man first, 15/10-day stay unless nobody else fits); US-organization roster people get one hash injury per season (10-170 days, mean ~50; per-person rate ~0.6, near the 2024 public figures: 826 IL placements and 43,253 IL days league-wide per AP, 778 distinct injured players per Baseball Prospectus); a 60-day injury frees the 40-man spot; after the regular season the players the rule optioned rejoin the big club; org capacity counts them with the big club. AI looks for slump swaps every week (up to two) while the rule is on. Same rule for the user's club (focus picks kept, mail for injuries/DFA).

Measured after 4a (seed 11, three seasons): MLB←AAA 28-30 per club per season (including the season-end return), MLB→AAA 21-23, DFA 1.6-2.0 per club, waiver claims 15-18 a season, 0 club-days over 40, largest healthy MLB club 28, distinct injured-list players 16 per club, players on an MLB club roster 42.0-42.6 per club (max 52), out-of-options people in US organizations 90 by the third season. Players-used is still under the 45-60 target: the remaining real-world churn comes from trades, waiver claims and minor-league signings (a later stage), not from the active-roster rule.

Stage 4b (built 12-19, `35zm_us_aa.js`): every MLB organization has a Double-A club of 28 people (`G.ovr.AA`, lg `AA`, outside `G.ovr.L` so the per-person main-R() world passes never see them), built on the first US-calendar day with `withRng(rngHash('ovus-aa-build',y,c))`; ratings one level under Triple-A (Triple-A generator minus 3; average 46 vs 50). Daily in the regular season: Triple-A under 28 healthy promotes the best AA player of the short side (missing position first); over 30 sends its least valuable non-40-man players aged 27 or under (fuller side first; not the players optioned by 4a, not focus picks, not a lone position player) down. After the regular season a projected AA line (`ovrLine`, level 더블A) for each player who spent the season there. New year: age, growth, contracts, releases (30+, or an expired contract at 27+ or weak), refill to 28. Selection: an MLB recall takes a non-40-man Triple-A player who is `OVUS_IL.sel` better than the best 40-man option; with a full 40-man the weakest optioned 40-man player is designated. The injury rate now follows the public figures (per-person season rate ~0.8, mean 50 extra days).

Measured after 4b (seed 11, two seasons): players on an MLB club roster 46.4-46.6 per club (min 40, max 55; target 45-60), distinct injured-list players 21-25 per club (2024: 778 / 30 = 26), MLB←AAA 32-36 per club, DFA 3.9-6.0 per club, waiver claims 34-39 a season, 0 club-days over 40, largest healthy MLB club 28.

Stage 4 design (remaining items; 1-3 are done in 4a):
1. MLB club membership = 26 (28 in September) active + injured list; extra people live on the Triple-A club. Done once for old saves at the first day of a season (idempotent, RNG-free: lowest-value players by `ovgmClubValue` move down, ties by id), never in `buildWorld`.
2. Injured list: an MLB injury of 10+ days (`e.ij`) places the player on the IL (`e.il`), which frees an active spot; the same-role best AAA player is recalled (user: a notice with a one-click recall; AI: automatic). Return from IL sends the lowest same-role player down (option) or to DFA when out of options.
3. Slump swap: AI checks daily instead of weekly with the minimum stay still enforced; threshold by policy as today.
4. Double-A: a new league key `AA` with 30 fictional clubs (one per MLB index, Triple-A naming scheme), rosters built lazily with `withRng(rngHash('aa-build',y,c))` on the first overseas day after the world exists, games through the futures sim path, lines kept for call-ups and MLE. Saves grow by about 30 × 28 compact people (size not measured yet; measure before shipping).
5. Foreign-candidate origin "Double-A"/"Triple-A" links to the real club only for candidates created after the AA league exists (existing candidates keep their string; the main `R()` flow of candidate creation is unchanged).
6. Rule 5 draft: later (stage 7).
Done when: the measurement shows 40-60 players per club, 15+ call-ups per club, at least some option-limit DFAs, 0 clubs over 40, and the new-game world equals main.

## Checks of stage 1

- `ONLY="12-18 리그 공통"` 4/4 pass; the same tests on the main engine 4/4 fail.
- `tools/check-league-parity-ui-1218.cjs`: `clubProfileStaff` HTML hash for all domestic clubs is identical on main and this branch (`6a29bbedadc03e9d`); `clubDeptView` draws MLB, Japan, school and domestic clubs at 1366 and 390 without overflow or page errors. The component is not linked from a menu yet (the injected preview has no page layout).
