# affinity-1212: club affinity, club rivalries, negotiation effects

Branch `affinity-1212-ready` (from origin/main 74c5699b). Owner request 12-12 (cafe idea: a loyal long-serving foreigner takes a pay cut when the foreign cap binds).

## 1. What already exists (reuse, do not duplicate)

| Piece | File | What it does |
|---|---|---|
| Person graph | `84b_person_rels.js` | `G.rels['a|b']={v,why,d}`, v -100..100, keys from `personNetworkKey` (`pl:id`, `staff:..`, `me`). GM-GM (meals, trades, lopsided trades `flc`), GM-staff (hire/fire, worked together), manager-player playing time, mentors. Yearly decay `relsYear` (x0.75 idle). `relLikes(key)` = favoured/disliked people list. Trade effects `relNeedAdj`, `relTradeRefuse` (AI-AI). |
| Player-GM / teammates | `84c_person_rels_pl.js` | contract talk outcomes, requests, promises, released/traded/unprotected, long-time teammates, schoolmates. Effects: `relWantMul` (ask x0.96..1.06), `relFaPart` (FA appeal), `relNoTalk`, weekly morale. |
| Bonds | `84d_bonds.js` | classmates, school seniors, rivals (same-age players), school coaches; FA appeal parts and morale. |
| Family | `84d_family.js` | father/son etc. FA part. |
| Person ledger | `91_person_ledger.js` | `G.plog.p[key]` moves (`why`: 방출/트레이드/FA..), staff seat start/end. |
| Club rivalries | `91_league_events.js` | `G.rivalries.pairs['a:b']`: games, close games, postseason games, star moves (`rivalMove`, `inc`), named labels (서울 더비, 달빛대전, 전국구) or emerged labels. `rivalHeat` -> `rivalAttM` attendance +12% max, promotions, fan opinion. |
| Cowatch | `67_cowatch.js` | `rival` tag = same city or same region opponent (display only). |
| Agents | `42_agents.js` | agent people with club rels `ag.rels[tid]` 0..100, deal memory, style; `agWantMul` pushes harder with disliked clubs. |
| Hometown | `12_scout_area.js` `homeTie`, `58_champion.js` faAppeal | hometown club FA appeal part. |
| Bench clearing | `95_kbo_news.js` `kbnBench` | incidents from real plays, same rule for all clubs. |
| Foreign re-sign | `71_foreign_neg.js` (user, `foReFloor`), `07_prefa_foreign_renew.js` (AI, `fAiRePrune` drops the weakest when the 3-player cap binds) |
| Trade evaluation | `16_trade.js` `evalTrade0` | shared by user and AI-AI (`aiTradePackage` -> `aiTradeReason`). |

## 2. What is missing

1. A person's affinity toward **clubs** (there is only person<->person and agent->club).
2. A numeric **club-pair rivalry score** fed by pennant races, postseason series, bench clearing, lopsided trades, geography; rivals shown on the club page and standings; trade effects (currently rivalries touch only attendance/news).
3. Club affinity in **negotiations** (asking price, FA appeal) and an explicit **pay cut** when a cap binds; the reverse (market-savvy, low affinity asks above value).
4. Agents: favoured/disliked **GMs** (agent<->GM person relation) affecting how hard they push.
5. Some person sources: a GM/manager who developed a drafted player.

## 3. Design (new file `src/engine/career/84e_affinity.js`)

### 3.1 Club affinity (stage 1)
- `affMap(p)` -> `{tid: v}` (-100..100, sparse) computed only from recorded history, so it is RNG-free and a migration is just "compute":
  - years at the club (distinct `p.hist` years) +8/yr (cap 48), decays x0.88 per year since he last played there
  - drafted there (`p.draft.tid`) or first pro club +12 (x0.95/yr)
  - titles won while there (`G.history[].champ`) +15 each (cap 30, x0.9/yr)
  - regular seasons there (1군 PA>=300 / outs>=300) +3 each (cap 15); buried seasons (no 1군 role in his prime after he had been a regular) -4 each (cap -12)
  - how he left (`G.plog` move rows): released -35, traded after 3+ seasons -15 (else -4, 0 if he asked out: `relPlWantedOut` cannot be read historically, so tenure is the proxy), let go in FA after 5+ seasons -4; x0.85/yr
  - hometown club (`homeTie`) +10, no decay (kept apart as `hv` so the FA appeal does not count hometown twice)
  - loyalty scales the positive part x(0.8+loy/50); professionalism does not change affinity
- Staff (managers/coaches/AI GMs): their player history (ex-players share `pl:` keys) plus seat tenure from `G.plog` start/end rows (+6/yr, cap 36; left a seat -6).
- Our GM (`me`): seat tenure at the current club +6/yr + titles while GM. Owners: own club 100, rival clubs -score (derived, not stored). Agents: `(ag.rels[tid]-50)*2`.
- Storage `G.caf={v:1,y,m:{key:{tid:v}}}` written on load (migration), at season end and when a player moves. Reads use the stored map or compute it (memo, not stored). The new-game world and pre-play stages never write it.
- Display: `relLikesBox` (player sheet + staff cards) gets "좋아하는 구단 · 싫어하는 구단" words; editor player view shows exact numbers read-only.
- New person source: drafted player who became a regular at his draft club -> `dev` +8 with that club's GM and +6 with its manager (once).

### 3.2 Club rivalries (stage 2)
- `rivScore(a,b)` 0..100 = same city 25 / same region 8 + labelled pair 20 + decayed events (x0.8/yr): pennant race within 3 games (both top 6) +8, postseason series +12, bench clearing +5, star move (`rivalMove`) +8, lopsided trade (|value| > 7) +6. Events in `G.rivalries.pairs[k].ev=[[y,code,pts]]`.
- Rival = score >= 45 (`RIV_MIN`); if a club has none, its single top pair >= 30 (`RIV_LITE`) is shown (display only). Club page shows top two, standings a 라이벌 mark.
- Trades (`evalTrade0`, every proposing club the same): need += max(.3,outV) x min(.25, (score-35)/200) for score >= 45; score >= 70 refuses deals that do not bring a regular back (minor deals). Off during world build.
- Attendance: existing `rivalAttM` stays (display/finance only).

### 3.3 Negotiation (stage 3)
- `relWantMul` (used by FA `faWantFor` and extensions `extDemandAll`, every club) also multiplies `affWantMul`: affinity 60+ -> up to -4%, affinity <= -30 -> up to +6%; market-savvy (amb >= 15, agent style auction/hard or no loyalty) with affinity <= 10 asks up to +5%. Total bounded [0.90, 1.10].
- FA appeal part `좋아하는 구단`/`싫어하는 구단` (history part only, hometown excluded): +-(v/1000) bounded +-0.06.
- Pay cut `affPayCutK(p,tid)`: loyalty >= 13, professionalism >= 12, affinity >= 75 (`AFF_CUT_*`; 15/14/80 measured as never firing), a cap binds -> accepts 15..25% less (`.15+.1*(aff-75)/25`). Domestic binding (`affCapBinds`): club cash < 0, or full pay would push balance-tax payroll above 95% of the cap. Foreign: user `foReFloor` when `fReCapInfo().over>0`, AI `fAiRePrune` before dropping a player. News: "○○가 구단 사랑으로 연봉을 깎고 남았습니다".
- Agents: agent<->GM person relation `ag:<id>` in `G.rels` from deal outcomes; `agWantMul` x(1 - v/2000) bounded +-3%.

## 4. Rules kept
- No new main `R()`; all new code is deterministic (no randomness at all).
- New-game world unchanged: nothing is written during `buildWorld`, rivalry effects and affinity writes off while `WORLD_BUILD>0`.
- Migration `affMigrate()` in `migrateDraft`: compute-only, idempotent, RNG-free.
- User and AI share every function (`tid` argument everywhere).

## 5. Status / measurements (12-12, headless 5 seasons, `measure.cjs` in session scratch)
Stages 1-3 shipped. Stage 4 = these numbers.

Trades between clubs per season (new / main):
| seed | 2026 | 2027 | 2028 | 2029 | 2030 | total |
|---|---|---|---|---|---|---|
| 11 | 10/12 | 13/8 | 11/9 | 13/7 | 7/11 | 54/47 |
| 33 | 16/16 | 15/13 | 12/18 | 14/10 | 9/9 | 66/66 |
| 44 | 19/19 | 13/13 | 15/15 | 9/13 | 12/9 | 68/69 |
No measurable drop: season-to-season noise (+-5) is larger than the rival premium effect.

Rivals per club in 2030 (score >= 45, LITE fallback counted):
| seed | clubs 0..9 |
|---|---|
| 11 | 2 3 2 6 2 1 1 1 1 2 |
| 33 | 1 4 1 1 1 2 1 1 1 1 |
| 44 | 2 2 4 1 1 1 1 1 1 1 |
Year 1: only the labelled same-city pair. Most clubs reach 1-2; one hub club per seed reaches 4-6 (repeated postseason meetings). Club page shows only the top two.

Pay cuts: 0 in all 15 seasons. Eligible players (personality + affinity >= 75) per league: 0 -> 1 -> 2-3 -> 3-4 -> 4-6, so the pool only forms after 4-5 seasons (affinity from tenure is capped at 60; the rest needs titles/awards); then a cut still needs that player's contract to end while a cap binds. Expect first cuts from season 6+. Not tuned further without a longer run.
Seed 22 stalls in the headless driver on main too (roster 70 after discharge) -> replaced by 44.

