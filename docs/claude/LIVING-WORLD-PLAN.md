# Living baseball world: schools <-> clubs and one coach world (12-14)

Owner direction: 12-07 "그 세계에 살게해" (one coach pool for pro and HS, undrafted players become coaches; overseas coaches later)
and 12-02 school <-> club/league/player ties (relation helps scouting and signing preference, alumni donations/visits,
prestige from pro stars, retired players coach their alma mater). Rules for every stage: no main R() changes
(withRng(rngHash) side streams only), off during WORLD_BUILD / HSD_REPLAY, user and AI clubs/schools on one rule,
idempotent RNG-free migrations, effects shown as step words (약간/조금/꽤/크게), help in ? tooltips.

## Already built (survey of origin/main bc5718cd0)

| Area | What exists | Where |
|---|---|---|
| A. Shared pool | G.cpool: unhired market coaches, fired/expired pro coaches (cpCatchGone), HS heads who step down (cpFromHs) | 91d_coach_pool |
| A. Pool -> HS | HS vacancies take pool people (alma > area), shadow keeps old draws; HS director uses the same rule | 91d cpHsSwap/cpDirSwap, 13c |
| A. Pool -> pro | up to 2 idle pool people/yr back to the coach market; HS assistants from good schools (top third) go to 2nd-team roles | 91d cpYear/cpPrepareYear |
| A. Trainees | undrafted (6%) and short-career retirees (22%) train 1-2 yrs, then HS assistant, then pro 2nd team, 1st team after a farm season | 91d cpTrainee, 11_founding_draft, 33_ob, 94_tryout |
| A. HS head -> pro | famous heads (rep >= 62) listed 15%/yr as 2nd-team coach or scout | 91_schools schToMarket |
| A. Coach cycle | unhired market coaches carry over and retire; coaches become manager candidates | 91e_coach_cycle |
| A. History | ch stints [y0,y1,kind,place,role], "거쳐 온 자리" on person cards, staff market career tab | 91d, 53_person_card, 34_staff |
| B. Relation | S.rel per club: scout visits, picks, gifts, farm support, clinic, practice game | 91_schools, 91b, 91c |
| B. Effects | scouting error down (schSdM), coach tips, drafted mood, FA lean to close club, US-offer persuasion | 91_schools, 91c |
| B. Alumni | donations (big FA, overseas, star retirement), winter visits, league support 7% of bonus | 91b, 91c |
| B. Prestige | school prestige parts incl. active pros, top pros, recent picks, star alumni; recruits prefer prestige | 91b hsPrestige, 13m |
| B. Alma mater coaching | retired players (OB) get their own school's head job first, then same area | 91_schools schNewCoach0 |
| B. School screen | prestige, seasons, national rank, pro alumni list, past head coaches | 34_hs_heritage_view |

## Missing (before this branch)

1. HS head coach reputation never moved with results: a winning school did not send its coach to the pros.
2. Coach history did not show what a coach achieved at a school.
3. School screen did not show which alumni (or former head coaches) coach anywhere now.
4. Fired pro managers (G.exMgr) and coaches retiring at 64 never take an HS or advisor job.
5. College programs are not objects: no college coaches, college -> trainee path is implicit.
6. A club's own coach who is an alum gives no standing tie to his school (only clinic +2).
7. Relation has no effect on undrafted/tryout signings (육성선수) or on HS director <-> pro club cooperation beyond farm support.
8. Overseas coaches (owner: later).
9. Alma-mater data gap (sim 12-14): initial players and every real-roster player have no school (p.school null; 0/710 real, 194/964 generated),
   and initial OBs have none, so the OB alma-mater head-coach rule never fires for the first ~15 seasons (0 alma OB heads in 4-5 simulated winters).
   Fixing it means giving existing players a hashed home school, which changes the new-game world and later main draws (schNewCoach0 skips R() on an alma hit): needs owner OK.

## Stages (each ships alone)

### Stage 1 (this branch, living-world-1214)
- Winning HS head coaches to the pro market: school in the national top 8 in 2 of the last 3 official seasons he led,
  age <= 58, no card yet; 60% hashed chance, max 3 per winter. Card: 2nd-team role, ability from reputation + results,
  career "○○고 감독 n년 · 전국 최고 k위 · 상위 8위 m회". Listed as a pool extra (cpx + hsWin) so AI clubs hire it in
  the side-stream pass (cpRecruit) and the legacy monthly pass keeps its draws. Hire (AI or user): successor on a
  side stream, old coach kept as the shadow (c.sh) so the old world's winter draws are unchanged.
- HS stints carry the best national rank (ch[5]); "거쳐 온 자리" shows "○○고 감독 · 전국 최고 k위".
- School screen card "지도자가 된 동문": alumni coaching at pro clubs, managers, HS heads/assistants, and former head coaches now in the pros.
- Files: 91f_hs_coach_record.js (new), 91d (cpMarketExtra, cpChAdd, stint text, cpYear hook), 91_schools (schStaffJoined successor), 34_hs_heritage_view.

### Stage 2: alma-mater data + second careers for pro managers and old coaches (built: living-world-s2-1214, 91g_alma_world.js)
- Built: schHomeFill (p.school=homeSchool(p), p.schH; initial OBs hashed area/school, schH/areaH; schDonK pre-marked so no gift backlog) after newGame0, in migrateDraft and each winter; first-world HS seeding ignores hashed fields; 33b ob.am keeps main draws for schH OBs.
  almaExMgrYear (cpYear): exMgr 45-62, 2+ winters idle: 45% pool src 'm' (stint kind 'm'), else 35% advisor (m.adv, career text). almaAdvisor: coaches gone at 64+ (cpCatchGone, cmCarryPrep) 40% -> S.adv (kind 'v'), shown in hwAlumniCoaches. almaFloorAll (schTieAi, 1st of month): alum manager/coach -> relation >= 40.
- (owner OK needed) hashed home school for players without one (area-weighted, stored once by an idempotent migration after world build) so retired players can coach their alma mater from the first winters.
- Fired managers (exMgr, 45-62) not re-hired for 2 winters can take an HS head job (same cpAltFor priority, alma first) or a
  league/club advisor role; coaches retiring at 64 may become a school's part-time advisor (no ability effect, history only).
- Pro coach who is an alum: his club gets a small standing relation floor with the school (same rule for all clubs).

### Stage 3: college programs
- 8-12 college teams as objects (coach, roster from hs4 college path, prestige). Undrafted college seniors split
  into indie/training/leave by hashed rule; college coaches join the shared pool; scouts can watch college games.
- Built (living-s3-1215, 91h_college_programs.js + ui/draft/34b_college_view.js): G.col.P = 10 strongest amCols programs (chosen once,
  colEnsure on the 1st of each month / winter, off in WORLD_BUILD/HSD_REPLAY). Coach from schGenCoach on a hashed stream (id 'u...';
  _nmDay reset so same-day genName draws match). Roster = amPipe entries of that college + college draft candidates (colRoster).
  Prestige = lv + last 3 seasons (wins, championship, picks, hs4 recruits), words only. Coach dv scales hs4GrowCollege x0.94-1.10.
  Winter colYear (cpYear, before cpSchoolYear): hist row once per season, rep moves, step-down (64+, or hashed 6%/yr +8% losing +8% 60+)
  -> pool (stint 'u') and the vacancy takes cpCands like HS schools, else generated. colSeniorFate (finishDraft, tryClose): undrafted
  college seniors -> indie 18-50% / training 10-26% (cpTrainee force, alma = HS) / leave; G.col.out[y][college]. Scouts: existing
  'ul:' U-league trips already watch college games for every club; the college page button sends our region scout there (tripSet).

### Stage 4: relation effects on signings and cooperation
- Close relation (60+) raises the chance an undrafted player from that school accepts a club's tryout/육성 offer
  (step words only); HS director gets pro club clinics/practice requests in his inbox (same rules as AI schools).
- Built (school-rel-1219, 91c stage-4 block + 94_tryout + ui/market/45_tryout): an undrafted ('ud') senior answers each club's 육성 offer once per tryout year
  (schUdDecide, hashed schTieU 'udAcc'; refusal kept in p.udNo[tid]=y, blocks tryWhy that year). Base HS 85% / college 92%, +3/+6/+9/+12%p at relation
  60/70/80/90+ with his high school (schUdAcc), tryout list shows the step word (schUdTilt). Practice game obs +.1/+.2 at 60+/80+ (schTieCoop).
  HS director: a club's clinic/practice at his school sends an inbox letter (schTieDirMail). Off in world build; user club = AI rule. Measure: tools/measure-school-rel-1219.cjs.

### Stage 5 (later, owner): overseas coaches in the shared pool.

## Sim (tools/sim-living-world.cjs, AI-only, seeds 1 and 2, 2025-2029 winters)
- per winter: pro coaches into the pool 74-102, HS heads stepping down into the pool 1-6, pool -> HS head 1-6 (ex-pro 0-4),
  undrafted -> coach training 2-5, short-career retirees -> training 1-18, pool -> pro market 1-2, HS assistants -> pro 2nd team 0-2.
- winning HS heads listed (new): 0 in the first winter with one official season, then 1-2 per winter; seed 2 had one hired by a club the next winter.
- alma-mater: 22-28 HS heads flagged alma (mostly generated coaches), 0 ex-player alma heads (see gap 9), alma assistants 0-5.

## Checks per stage
build, check-static, the stage's rule test, ONLY="코치", ONLY="고교", ONLY="11-09b", check-same-output (or BASE_ENGINE vs origin/main),
tools/sim-living-world.cjs counters for a few seasons, 1366x768 and 390px screenshots for UI changes.
