# Living news: KBO 뉴스 · 해외 뉴스 · people act (owner 11-24)

Owner asks: other clubs' player news must appear like ours; users learn the world through KBO news and overseas news; every person exists and acts. Addition: AI players get into incidents (bench clears, ejections, off-field trouble) with real discipline, and the league office (KPBA, `ASSOC`) acts as a variable actor.

## 1. Survey (origin/main ad8ff3f9)

Stores
- `G.news` (18_media `news()`): articles, cap 80, 30-day same-title dedup. `oth` = other club (no press/fan effect). Shown as "우리 구단 기사" (own only) and home/news cards (own only). Other-club articles existed but had no league screen.
- `G.wire` (13_roster `wire()`): one-line league items, cap 150, kinds 구단/외국인/아마/감독/해외/구장/코치/트레이드/단장/FA/스태프/루머/드래프트/구단 사정/언론/리그/기록/포스트시즌/이적/웨이버/방출/징계/은퇴/영구결번/에이전트/선수/부상/계약/경기. Shown as 리그 › 리그 소식.
- `G.mail` (inbox, user only), `G.ovsFeed` (35c, KBO alumni abroad, cap 40), `p.story` (per player, cap 60), club history (22_*).
- Save today ~7.7 MB mid-season (perf-sim end of year 9.2 MB); wire+news < 60 KB.

News types that existed ONLY for the user club (AI got at most a wire line or nothing)
| type | user | AI before | phase 1 |
|---|---|---|---|
| team 5/8/12 win/loss streak (prAfterGame) | article | none | kbnGame, same thresholds |
| 10+ run blowout (60%) | article | none | kbnGame, same 60% via hash |
| one-game 3 HR (milestones) | article | note only for user games | kbnGame for AI sides |
| 12 K game | note | none | kbnGame |
| no-hitter | article | none | kbnGame, same complete-game test |
| hitting streak / hitless drought | none | none | new, every club incl. user |
| injury out / return (10+ days, regular) | mail | none | kbnDaily, every club |
| rookie debut | storyline only | storyline only | kbnGame (rd 1-2), every club |
| PS race in/out, monthly vs goal, youth breakout, star marketing, sponsors, stadium, fan ops, interviews, media day, press play | article | partly (74b_ai_press, 87_ai_events, 56_fan_ops wire) | phase 2 (club-internal ones stay user-facing by design) |
| season milestones (23_notes_odds), feats (34_feats) | article + wire | wire | already in feed via wire |
| scandal (25_gm_events aiScandalWeek) | decision + article | wire 징계 | already in feed (사건·징계) |
| manager firing (73_firings) | n/a | wire + article | feed; hot-seat lead-in added |

Existing AI-actor layers to build on: 86_ai_plan (club direction), 87_ai_events (discipline/gripes/rifts), 99b_ai_people (AI GM talks), 74b_ai_press (AI press play), 26_trade_ai (aiListed block, deadline rumors), 73_firings (mid-season firing), 88_league_rules (KPBA rule committee: ball, ABS zone, foreign cap, decided 12-18), 93b_fines (club conduct rules, same for AI), 08_atmosphere gameIncidents (bench-clear, presentation only, user games only).

## 2. Design

Parity matrix rule: every sports-news type the user club gets is generated for AI clubs with the same threshold and the same probability source, into the league feed only (no AI inbox spam, no effect on the user's press/fan indexes). Club-business types (sponsors, fan ops, marketing) stay user-facing; AI equivalents are wire lines.

Feeds (read-only builders in `95_kbo_news.js`)
- `kbnFeed({c,tid})` = `G.kbn.n` + `G.wire` (minus 해외/아마) + `G.news` (minus 팬), dedup by title, newest first. Categories: pl 선수, rec 기록, mv 이적, inj 부상, inc 사건·징계, mgr 감독, game 경기, lg 협회, club 구단. Filters: 전체/구단별/선수/기록/이적/부상/사건·징계.
- `kbnWorld({c})` = `G.ovsFeed` (KBO alumni, first) + wire 해외 (posting/scouts) + `G.kbn.w` (overseas league monthly leaders, champions from `ovlTable`).

People act (phase 1, all grounded, deterministic)
- Players: hitting streak 15/20/25..., 28 AB drought (ovr 55+), 3 HR, 12 K, no-hitter, debut, injury/return.
- AI GMs: trade rumor only for players on the real AI block (`aiListed`, reason `aiWhy`); follow-up "루머가 현실로" when the player's club actually changes.
- Managers: hot seat at the firing threshold (bottom two, 40+ games, < .420), weekly; the existing firing logic then decides.
- League office: bench-clear ruling (below). Rule changes already exist (88_league_rules) and appear in the feed as 협회.

Bench clear → discipline
- Source: `gameIncidents` (same seeded incident the match screen shows) now evaluated for every regular-season game.
- Plan: `withRng(rngHash('kbn','bc',day,h,a,k))`; hotter player by `pers.temp`; P(scuffle)=.12+.03(temp-10) in [.06,.4], P(ejection)=.3+.02(temp-10) in [.15,.55].
- Effects: lv1 = KBO fine 100만원, mood -3. lv2 = suspension 3-5 games (`p.susp`, days = gDays(n)), KBO fine 300만원, club fine 300만원 (`ledger 'etc'`), mood -8/-3, club conduct rule 'late' fine via `fineCase` when the club set one. User player: same, plus inbox mail.

Determinism / save
- No main `R()`; text variants `rngHash('kbn',...)`. Off in WORLD_BUILD. Lazy init, no migration. `G.kbn.n` 260 items / 400 days, `G.kbn.w` 60, `G.kbn.s` per-season scratch (streak counters, injured set, rumors).

## 3. Phase 2 proposals
- More people: contract-year talk, extension signings and holdouts as articles for AI (41_salary_talks/holdDaily state), FA preview (eligible list by club on 9-1), retirement ceremonies and jersey retirements, award-race quotes from AI players, fan reactions per AI club (fan pulse per club exists via prOf).
- Interviews/quotes for AI managers after streaks (43_mgr_voice lines with mgr style).
- Incidents: off-field (AI scandal already), ejections for arguing (needs an engine event), HBP retaliation chains (needs engine HBP log for AI games) — engine work, coordinate with match-engine owners.
- League office (structural, announce one season ahead via feed, never mid-season): schedule format changes, roster size, salary-cap tier changes, foreign-player slot changes, replay/ABS review rules, investigations with retroactive record rulings. Each needs save compatibility and KBO rule tests first.
- Umpire controversies: ABS is on, so ball/strike disputes are not grounded; check-swing/obstruction calls need engine data.
- Overseas: per-league award races, KBO alumni milestones (career HR), posting window news per club.
- UI: home card "KBO 뉴스 헤드라인", unread badge, per-player news tab in player sheet, filter by date.
