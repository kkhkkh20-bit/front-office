# Cloud engine review — 2026-12-05

Six reproduced findings on `origin/main` **5bef482d5126b2aa2c9f6a68c55c0cd3bce221ef**. Report-only branch: `codex/review-cloud-1205`. No game source, build artifact, baseline, or existing test is changed. Per the requested single-file scope, the reproduction tool and its complete output are embedded below; `STATUS.md` is preserved.

Read `CLAUDE.md`, `docs/claude/STATUS.md`, the ten December 2 review reports, and relevant earlier QA records before counting findings. Excluded: missing budget checks, loans, high-school director mode, two-way retirement/MVP, released-player records, waivers, second-draft options, and the previously reported two-way postseason/title/aggregate defects. None is counted below. The findings are distinct from the previously fixed QA #961 (missing defensive appearances): C1205-01 concerns innings qualification after those appearances are recorded correctly.

## Method and limits

- Built the unmodified main engine with `bash build.sh --engine-out dist/engine.js`. Engine SHA-256: `c183c0d194ba5b483976105bfa97077adb4f1ee75f208f08eed347bc8cd350c1`.
- Node executes the complete `dist/engine.js`, with the same seeded RNG algorithm used by the repository's baseline tool, seed **1205**, `DEMO.on=false`, and `newGame(6)`. Every case restores both the JSON world and the post-new-game RNG state, then clears world caches with `worldReset()`.
- All production functions are retained. No function is stubbed, replaced, or patched. Inputs explicitly create controlled records, legacy missing fields, active expansion clubs, or calendar boundaries. Assertions verify the current erroneous result; they are reproduction assertions, not proposed fixed-behavior regression tests.
- No browser, live account/save, deployment, full rule suite, continuous multi-season campaign, or decades-long expansion campaign was used. The national-screen finding is reproduced through the engine function called by that screen; the UI call sites are traced, not browser-tested.
- The overseas case executes actual departure, overseas annual simulation, return and contract commit, then supplies four annual registration fixtures to `svcCredit`; it does not simulate four full seasons. The awards case supplies 80 one-out defensive-game fixtures, not 80 complete matches. The clinch case supplies a balanced standings table and uses the actual generated calendar length as the comparison.

## Findings

### C1205-01 — P2: Golden Glove qualification treats a one-out appearance as nine innings

**Cause:** `src/engine/media/22_club_history.js:224` checks `ggPositionGames >= round(teamGames*5/9)`. `ggPositionGames` at line 206 reads appearance counts, while `src/engine/matches/06_game.js:397` correctly increments a position once per game regardless of time played. The stated rule beside the qualification is **720 defensive innings** for a 144-game season. Actual defensive outs already exist in `h.fd[pos].o` (`src/engine/league/02_records.js:76`), but the gate does not read them.

**Reproduction:** Run case `C1205-01` in the embedded tool. A shortstop has 80 defensive appearances, each lasting one out. Both `fdHist` and `gameFieldRecord` process those fixtures; `seasonAwards` performs the real nomination.

**Observed:** Player 378 has **80 outs = 26 2/3 innings**, versus **2160 outs = 720 innings** required by the stated rule. The gate sees **80 games** and includes him in `A.cand.gg.SS`. He has only **10 PA**, fails regulation PA, and is **not a title holder**, so neither automatic qualification nor a strong batting season explains the nomination.

**Impact / follow-up:** Late defensive substitutes can qualify with 1/27 of the stated innings requirement. Use recorded position outs when present, retaining an explicit legacy fallback only for saves without innings evidence. Cover SS, C, combined OF and a genuine full-innings control. Do not remove the valid defensive-appearance recording fixed in #961.

### C1205-02 — P2: Reading the national-team projection advances the career RNG

**Cause:** `src/engine/league/84_national.js:59` lazily creates `G.ntMgr` with `genName()`, consuming the shared RNG. The read path is `ntSquad` at line 68 → `ntVal` at line 67 → `ntMgr`. The actual screen also calls it directly at `src/ui/league/76_national.js:13`; its projection calls `ntSquad` at line 3. A fresh game's `G.ntMgr` is absent.

**Reproduction:** Case `C1205-02` compares the next RNG value from the same initial world/RNG state with and without calling `ntSquad('ag')`.

**Observed:** The first projection returns **24 players**, adds only the `ntMgr` game field, and consumes **2 shared RNG draws**. The immediate repeat consumes **0**. Next RNG: **0.11889993236400187** without the read versus **0.790178403025493** after it.

**Impact / follow-up:** Opening a report before the first national announcement changes the later random stream, and can initialize the national manager at a different point in the career. Make presentation reads RNG-free; preserve the existing new-game baseline and any scheduled gameplay draw slots. Add a first-open check, not merely a repeated-read check after initialization.

### C1205-03 — P2: Posting-return FA restriction expires after calendar years without four registered seasons

**Cause:** `src/engine/market/35_abroad.js:224` implements `G.year - p.ovsRetY < 4`, and line 225 derives the displayed remaining time from the same calendar arithmetic. The return explanation at line 304 says the player must **play four seasons after returning**. The independent service ledger is available through `svcCredit` at `src/engine/contracts/stove/03_fa_eligibility.js:17`, but no post-return registration baseline is consulted. Both `faUpcoming` at line 60 and actual FA eligibility at `src/engine/contracts/stove/02_offseason.js:32` use this calendar-only restriction.

**Reproduction:** Case `C1205-03` posts a 27-year-old with seven service seasons, simulates his one-year overseas contract and published return intent, returns him in 2026, and commits a one-year home contract. Registration fixtures for 2027–2030 are **145, 0, 0, 0 days**, respectively. Each year's actual `svcCredit` is executed.

**Observed:** Service advances **7 → 8 → 8 → 8 → 8**: only **one** registered season after returning. In October 2030, `ovsRetLock` is **false** and the actual `faUpcoming` list includes the player. The three zero-registration years nevertheless exhaust the four-season return restriction.

**Impact / follow-up:** Long rehabilitation, military absence, or years outside the first team can run out this separate return restriction without the promised four seasons. Track post-return credited service, including partial-day carry, rather than elapsed year numbers; specify a conservative RNG-free legacy migration. The annual fixtures are controlled inputs, not evidence of an entire four-year played career.

### C1205-04 — P2: Expansion calendars and remaining-game calculations disagree after 12 clubs

**Cause:** `src/engine/league/05_calendar.js:19` returns **132** for every league with at least 12 active clubs. The newly expanded calendar at line 37 instead generates **144/130/140/150** per club for 13/14/15/16 clubs. `src/engine/finance/49_sponsors.js:161` uses the wrong length for mathematical postseason clinching. Other consumers include manager remaining-game commentary (`src/engine/staff/43_mgr_voice.js:25`) and conditional dismissal approval (`src/engine/staff/93_mgr_conflict.js:147`).

**Reproduction:** Case `C1205-04` adds clubs through `expAddTeam`, makes them active in a controlled season fixture, generates each real calendar, and counts every club's matches. It then supplies a 13-club standings fixture: club 0 is **80–52**, five clubs are **75–57**, and the other seven have **58/58/58/58/57/57/57 wins**. Every club has played 132; total wins equal total losses.

| Active clubs | Generated games per club, min = max | `seasonG()` | Difference, actual minus reported |
| --- | ---: | ---: | ---: |
| 10 | 144 | 144 | 0 |
| 11 | 140 | 140 | 0 |
| 12 | 132 | 132 | 0 |
| 13 | 144 | 132 | +12 |
| 14 | 130 | 132 | -2 |
| 15 | 140 | 132 | +8 |
| 16 | 150 | 132 | +18 |

**Observed:** `psClinched(0)` returns **true**. Repeating its same conservative threat formula with the actual **144-game calendar** gives **5 threatening clubs**, hence **false**. Twelve games remain; club 0's losing-out floor is **80/144 = .555556**, while each of the five chasing clubs can reach **87/144 = .604167**. The current 132-game calculation incorrectly treats the schedule as finished.

**Impact / follow-up:** Postseason qualification can be announced/used early; manager and dismissal decisions also read incorrect games remaining. Derive the length from the relevant season calendar, preserving the existing active-season treatment of clubs that join next year. Add 13–16-club checks beside the existing 10–12-club coverage.

### C1205-05 — P2: Missing legacy coaching/facility fields consume shared RNG during load repair

**Cause:** `src/engine/draft/10_draft.js:171` calls the new-game `coachInit()` when `G.coach` is absent. That function at `src/engine/staff/24_coaches.js:74` uses ordinary `mkCoach` and `ri` for base-role creation. Independently, `src/engine/draft/10_draft.js:186` assigns a missing club facility with `ri(2,4)`. Neither path is isolated from the shared RNG, contrary to the migration rule in `CLAUDE.md`.

**Reproduction:** Case `C1205-05` loads an intact current save as control, then separately restores the identical world/RNG state and removes either the historical top-level coaching container or one club's facility level before calling the complete `migrateDraft`. Only the stated missing field is removed.

**Observed:** Current save: **0 shared draws**. Missing `G.coach`: **9399 shared draws**, next value **0.8273744385223836**. Missing `G.teams[0].fac`: **1 shared draw**, next value **0.4061931101605296**. Control next value is **0.11889993236400187**. All second repairs consume **0** and leave the repaired JSON unchanged.

**Impact / follow-up:** Idempotence after the first repair does not make the first load RNG-free. Loading an older schema changes future outcomes solely through reconstruction. Isolate legacy creation with stable save/person/club seeds; keep ordinary new-game creation unchanged. These are constructed old-schema fixtures, not a claim that a user's historical save was obtained or tested.

### C1205-06 — P2: High-fan-opinion maintenance demand checks only the final value

**Cause:** `src/engine/staff/92_own_scenes.js:70` and line 71 define the high-opinion demand as **maintaining** at least `f0-3` for a month. `ownReqDaily` at lines 97–98 returns during the entire interval and compares only the final opinion. It keeps no minimum or failure flag. The distinct co-watching budget maintenance order already tracks a period minimum at `src/engine/career/67_cowatch.js:248`; that does not cover this meeting demand.

**Reproduction:** Case `C1205-06` creates the real meeting demand with `ownScnFx` at **fan opinion 100** and **trust 50**. It calls the production `cmDaily` hook every day through expiry. Control stays at 100. Comparison falls to **90** on day 10, calls the daily hook there, and returns to 100 thereafter.

**Observed:** Both say **“한 달 동안 팬 여론 97 이상 지키기”**, both report success, and both raise trust **50 → 51.2**. The failing run's observed minimum is **90 < 97**. Ordinary demand creation, daily dispatch and result mail all run; this is not just a direct call to a detached predicate.

**Impact / follow-up:** The end-of-period recovery erases an already observed maintenance failure and awards the same trust as uninterrupted compliance. Retain the minimum or a breached flag from issue time; decide the treatment of legacy ongoing orders explicitly. Preserve the low-opinion “raise opinion by 2” demand, which has different semantics.

## Additional executed coverage

These controls did not produce another finding. They establish bounded coverage, not a claim that the whole subsystem is defect-free.

- **Asian Games:** ordinary 24-player/3-wildcard selection followed by real `ntDaily` tournament execution from September 16–28: **16/16 games completed**, **184 stat rows**, **one archive**, bronze medal, **0 `flErr` entries**. Announcement and tournament dates are supplied directly; preceding league months and daily league recovery are not simulated.
- **Postseason:** seeded balanced 144-game standings, actual `seasonEnd`, then daily recovery and `psDay` until completion: **14 actual games over 21 days**, all four rounds completed, **0 `flErr` entries**. Series results: WC `0–9, 2–0`; SPO `0–8, 3–0`; PO `7–0, 3–1`; KS `7–6, 4–1`. These are `[winner, loser, winner wins, loser wins]`, with numeric club IDs; the regular season itself was a standings fixture.
- **Founding draft:** actual `fdStart` → delegated `fdAdvance(false,true)`: **250 picks**, draft completed, **52 domestic players for each of 10 clubs**.
- **GM dismissal:** actual `firedFlow` after a controlled settled season with a 300m annual salary and two remaining years: **600m paid**, unemployed state set, contract team cleared to `null`. No independent dismissal defect is counted.
- **Current-save reload:** complete `migrateDraft` consumes **0 shared draws**, and a second call is JSON-idempotent. The two missing-field paths in C1205-05 are the exceptions reproduced here.

## Verification

- `bash build.sh --engine-out dist/engine.js`: PASS; the generated tracked engine is unchanged from main.
- `node tools/check-static.js`: PASS, **12059** top-level declarations.
- `node tools/check-foreign-market-baseline-1124.cjs`: PASS. Full initial-world SHA-256 **dfe8b663ced0594923cd964950f2c960fcb1213f64a4fcc2a0d71c5d217c8a11**; **1511372** main RNG calls; next **0.6247502127662301**.
- `ONLY=11-09b node tools/check-logic.js`: PASS, **19/19** existing rules, exit 0. These cover their existing legacy fixtures; they do not exercise the missing-coach/facility paths above.
- Embedded tool: PASS for all **6 defect reproductions + 4 controls**. Executed once as a scratch tool and again by extracting this report; all ten JSON result lines match byte for byte.
- No golden, fixture, or existing assertion was weakened. The baseline PASS describes the unchanged initial world; it does not disprove the later-state/legacy-input findings above.

## Reproduction tool (self-contained)

From the repository root, extract and execute the single JavaScript block in this report:

```sh
bash build.sh --engine-out dist/engine.js
node - <<'NODE'
const fs = require('node:fs');
const doc = fs.readFileSync('docs/claude/REVIEW-CLOUD-2026-12-05.md', 'utf8');
const match = doc.match(/```javascript\n([\s\S]*?)\n```/);
if (!match) throw Error('Embedded reproduction tool missing');
new Function('require', match[1])(require);
NODE
```

The tool exits nonzero if a reproduction or control differs from the recorded assertions. No files or services are modified by the tool itself.

```javascript
// Run from the repository root after building dist/engine.js.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const engine = fs.readFileSync('dist/engine.js', 'utf8');
function cases() {
  let value = 1205, calls = 0;
  FO_RNG = () => {
    calls++; value |= 0; value = value + 0x6D2B79F5 | 0;
    let t = Math.imul(value ^ value >>> 15, 1 | value);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  DEMO.on = false;
  newGame(6);
  const saved = JSON.stringify(G), savedValue = value;
  const reset = () => {
    G = JSON.parse(saved); worldReset(); value = savedValue; calls = 0;
  };
  const run = (id, fn) => {
    reset(); const result = fn(); console.log(id + ' ' + JSON.stringify(result));
  };
  const activeBatter = () => domestic(G.user).find(p => !p.isP && !p.prospect);
  const errors = () => G.flErr || [];

  run('C1205-01', () => {
    G.day = KD(11, 5);
    G.ps = {order:G.teams.map(t => ({tid:t.id})), done:true};
    for (const t of G.teams) G.sea.rec[t.id] = {w:72, l:72, t:0};
    const batters = domestic(G.user).filter(p => !p.isP && !p.prospect);
    const p = batters[0], star = batters[1];
    p.pos = 'SS';
    p.hist = [{...bz(), y:G.year, t:G.user, lvl:'1군', pos:'SS',
      g:80, pa:10, ab:10, h:1}];
    delete p.use;
    // One defensive out in each of 80 games; no simulated game outcomes.
    for (let i = 0; i < 80; i++) {
      fdHist(p.hist[0], {SS:{o:1}}, new Set(['SS']));
      gameFieldRecord({box:new Map([[p.id, {}]]), start:[],
        changes:[{lineup:[{id:p.id, pos:'SS'}]}], order:[], posOf:{}}, G.year);
    }
    // Keep the target out of the title-holder automatic-qualification exception.
    star.hist = [{...bz(), y:G.year, t:G.user, lvl:'1군', pos:'CF',
      g:144, pa:600, ab:550, h:200, hr:40, r:100, rbi:120, sb:40, bb:50}];
    const h = seasonTotal(p, G.year, '1군');
    const titleHolder = awTitleHolders(G.year).has(p.id);
    const A = seasonAwards(G.year);
    const candidate = !!A.cand.gg.SS?.some(c => c.id === p.id);
    assert.equal(titleHolder, false); assert.equal(qualPA(p, h, G.year), false);
    assert.equal(h.fd.SS.o, 80); assert.equal(candidate, true);
    return {id:p.id, teamGames:144, defensiveOuts:h.fd.SS.o,
      defensiveInnings:h.fd.SS.o/3, requiredOuts:144*5*3,
      countedGames:ggPositionGames(p, h, G.year, 'SS'), titleHolder, candidate};
  });

  run('C1205-02', () => {
    assert.equal(G.ntMgr, undefined);
    const baselineNext = R(); reset();
    const initial = JSON.parse(JSON.stringify(G));
    const squad = ntSquad('ag'), firstCalls = calls;
    const changedFields = Object.keys(G).filter(k =>
      JSON.stringify(initial[k]) !== JSON.stringify(G[k]));
    ntSquad('ag'); const repeatCalls = calls-firstCalls;
    const actualNext = R();
    assert.equal(firstCalls, 2); assert.equal(repeatCalls, 0);
    assert.notEqual(actualNext, baselineNext);
    return {squad:squad.length, firstCalls, repeatCalls, changedFields,
      baselineNext, actualNext};
  });

  run('C1205-03', () => {
    const p = activeBatter();
    p.age = 27; p.svc = 7; p.svcD = 0; p.faC = false;
    p.mil = {done:true}; p.regD = {y:G.year, n:0};
    delete p.lastFA; delete p.extNext;
    G.abroad = [];
    ovsLeave(p, 'MLB', MLBT[0], 1, 100, '포스팅', 0);
    const a = G.abroad[0];
    // Controlled, published return intent for this contract's final season.
    a.bn = {y:G.year, v:1}; G.day = KD(11, 5); abroadYear();
    const q = G.players[p.id];
    assert.equal(a.back, true); assert.equal(q.retAsk.post, 1);
    const svcAtReturn = q.svc;
    // A supported one-year agreed return contract, through the real committer.
    q.retAsk.yrs = 1; ovsBackSign(q);
    const credited = [];
    for (let y = 2027; y <= 2030; y++) {
      G.year = y; G.day = KD(10, 15); G.regTrk = y;
      q.regD = {y, n:y === 2027 ? 145 : 0};
      svcCredit(q); credited.push({y, days:regN(q), svc:q.svc});
    }
    G.cal = withRng(1205, () => buildCalendar(G.year));
    G.sea.y = G.year; G.rolled = null; G.fa = null;
    const locked = ovsRetLock(q), upcoming = faUpcoming(q).some(x => x.p.id === q.id);
    assert.equal(q.svc-svcAtReturn, 1); assert.equal(locked, false);
    assert.equal(upcoming, true);
    return {id:q.id, returnYear:q.ovsRetY, svcAtReturn, credited,
      registeredSeasonsSinceReturn:q.svc-svcAtReturn, locked, upcoming};
  });

  run('C1205-04', () => {
    const calendars = [];
    for (let n = 10; n <= 16; n++) {
      while (G.teams.length < n) {
        G.exp = {city:'신도시'+G.teams.length, nick:'스타즈',
          region:'충청', market:.88, hist:[]};
        expAddTeam();
      }
      // Active-club fixture, not a decades-long campaign.
      for (const t of G.teams) if (t.born) t.born = G.year;
      G.cal = withRng(1205+n, () => buildCalendar(G.year));
      const pairs = Object.values(G.cal.sched).flat();
      const counts = G.teams.map(t => pairs.filter(p => p.includes(t.id)).length);
      calendars.push({clubs:n, seasonG:seasonG(), min:Math.min(...counts),
        max:Math.max(...counts)});
      if (n === 13) {
        const wins = [80,75,75,75,75,75,58,58,58,58,57,57,57];
        G.sea.rec = Object.fromEntries(wins.map((w, tid) => [tid,{w,l:132-w,t:0}]));
        const actualN = counts[0], R0 = G.sea.rec;
        const me = R0[0], lo = me.w/(me.w+me.l+actualN-132);
        const threats = G.teams.filter(t => t.id !== 0 &&
          (R0[t.id].w+actualN-132)/(R0[t.id].w+R0[t.id].l+actualN-132) >= lo).length;
        const engineClinched = psClinched(0), scheduleClinched = threats <= 4;
        assert.equal(engineClinched, true); assert.equal(scheduleClinched, false);
        calendars[3].clinch = {played:132, wins:80, actualRemaining:12,
          threats, engineClinched, scheduleClinched};
      }
    }
    assert.deepEqual(calendars.slice(3).map(x => x.min), [144,130,140,150]);
    return calendars;
  });

  run('C1205-05', () => {
    migrateDraft(); const modernCalls = calls;
    const modern = JSON.stringify(G); migrateDraft();
    assert.equal(calls, modernCalls); assert.equal(JSON.stringify(G), modern);
    const repair = prepare => {
      reset(); prepare(); const before = calls; migrateDraft();
      const repairCalls = calls-before, first = JSON.stringify(G);
      const nextBefore = calls; migrateDraft();
      assert.equal(JSON.stringify(G), first); assert.equal(calls, nextBefore);
      return {repairCalls, repeatCalls:calls-nextBefore, next:R()};
    };
    reset(); const baselineNext = R();
    const noCoach = repair(() => {delete G.coach;});
    const noTeamFacility = repair(() => {delete G.teams[0].fac;});
    assert.equal(modernCalls, 0); assert.ok(noCoach.repairCalls > 0);
    assert.equal(noTeamFacility.repairCalls, 1);
    assert.notEqual(noCoach.next, baselineNext);
    assert.notEqual(noTeamFacility.next, baselineNext);
    return {modernCalls, baselineNext, noCoach, noTeamFacility};
  });

  run('C1205-06', () => {
    const check = trough => {
      reset(); G.day = KD(6, 1); team(G.user).trust = 50;
      prInit(); G.pr.fan = 100;
      ownScnFx({oreq:'fan'}, ownScnCtx());
      const target = ownFanTgt(G.ownReq), end = G.ownReq.until;
      const text = ownReqTxt(G.ownReq);
      // Calls through the real daily coach/owner hook on every observed day.
      for (let d = G.day+1; d <= end+1; d++) {
        G.day = d; G.pr.fan = d === end-20 ? trough : 100; cmDaily();
      }
      const m = G.mail.find(m => (m.body||'').includes('면담 때 받은 주문'));
      assert.ok(m); assert.equal(G.ownReq, undefined);
      return {target, minimum:trough, text, finalFan:G.pr.fan,
        trust:team(G.user).trust, success:m.body.includes('지켰습니다')};
    };
    const control = check(100), dipped = check(90);
    assert.equal(control.success, true); assert.equal(dipped.success, true);
    assert.equal(control.trust, dipped.trust);
    return {control, dipped};
  });

  run('CONTROL-AG', () => {
    G.day = KD(6, 11); ntAnnounce('ag'); const N = G.nt;
    for (let d = KD(9, 16); d <= KD(9, 28); d++) { G.day = d; ntDaily(d); }
    const played = N.tour.games.filter(g => g.done).length;
    assert.equal(N.ids.length, 24); assert.equal(N.tour.done, true);
    assert.equal(played, N.tour.games.length); assert.deepEqual(errors(), []);
    return {squad:N.ids.length, wild:N.wild.length, result:N.res,
      scheduled:N.tour.games.length, played, records:Object.keys(N.tour.st).length,
      archives:G.ntArc.length, errors:errors().length};
  });

  run('CONTROL-PS', () => {
    for (const t of G.teams) {
      const w = 90-4*((t.id+4)%10); G.sea.rec[t.id] = {w,l:144-w,t:0};
    }
    G.day = G.cal.end+1; seasonEnd(); let days = 0;
    while (!G.ps.done && days++ < 150) { G.day++; recoverAll(1); psDay(G.day); }
    assert.equal(G.ps.done, true); assert.deepEqual(errors(), []);
    assert.deepEqual(Object.keys(G.ps.res), ['wc','spo','po','ks']);
    return {done:G.ps.done, champion:G.ps.champ, series:G.ps.res,
      games:G.psMvp[G.year].g.length, days, errors:errors().length};
  });

  run('CONTROL-FOUNDING', () => {
    fdStart(); G.fd.open = true; fdAdvance(false, true);
    const picks = G.fd.picks.filter(x => x.pid != null).length;
    const counts = G.teams.map(t => domestic(t.id).length);
    assert.equal(G.fd.done, true); assert.equal(picks, 250);
    assert.deepEqual(counts, Array(10).fill(52));
    return {done:G.fd.done, picks, counts};
  });

  run('CONTROL-DISMISSAL', () => {
    G.day = KD(11, 5); G.rep = 50; G.last = {y:G.year};
    G.myC = {tid:G.user, sal:300, y0:G.year, y1:G.year+2,
      earn:0, stints:[], seas:[]};
    const S = personalState(); S.settled[G.year] = true;
    const cash = S.cash; firedFlow(G.year, 'Controlled dismissal fixture');
    const paid = personalState().cash-cash;
    assert.equal(G.unemp.k, 'fired'); assert.equal(G.myC.tid, null);
    assert.equal(paid, 600);
    return {unemployed:!!G.unemp, remainingYears:2, salary:300, paid,
      contractTeam:G.myC.tid};
  });
}
new Function('assert', engine + '\n;(' + cases.toString() + ')();')(assert);
```

## Captured output

```text
C1205-01 {"id":378,"teamGames":144,"defensiveOuts":80,"defensiveInnings":26.666666666666668,"requiredOuts":2160,"countedGames":80,"titleHolder":false,"candidate":true}
C1205-02 {"squad":24,"firstCalls":2,"repeatCalls":0,"changedFields":["ntMgr"],"baselineNext":0.11889993236400187,"actualNext":0.790178403025493}
C1205-03 {"id":378,"returnYear":2026,"svcAtReturn":7,"credited":[{"y":2027,"days":145,"svc":8},{"y":2028,"days":0,"svc":8},{"y":2029,"days":0,"svc":8},{"y":2030,"days":0,"svc":8}],"registeredSeasonsSinceReturn":1,"locked":false,"upcoming":true}
C1205-04 [{"clubs":10,"seasonG":144,"min":144,"max":144},{"clubs":11,"seasonG":140,"min":140,"max":140},{"clubs":12,"seasonG":132,"min":132,"max":132},{"clubs":13,"seasonG":132,"min":144,"max":144,"clinch":{"played":132,"wins":80,"actualRemaining":12,"threats":5,"engineClinched":true,"scheduleClinched":false}},{"clubs":14,"seasonG":132,"min":130,"max":130},{"clubs":15,"seasonG":132,"min":140,"max":140},{"clubs":16,"seasonG":132,"min":150,"max":150}]
C1205-05 {"modernCalls":0,"baselineNext":0.11889993236400187,"noCoach":{"repairCalls":9399,"repeatCalls":0,"next":0.8273744385223836},"noTeamFacility":{"repairCalls":1,"repeatCalls":0,"next":0.4061931101605296}}
C1205-06 {"control":{"target":97,"minimum":100,"text":"한 달 동안 팬 여론 97 이상 지키기","finalFan":100,"trust":51.2,"success":true},"dipped":{"target":97,"minimum":90,"text":"한 달 동안 팬 여론 97 이상 지키기","finalFan":100,"trust":51.2,"success":true}}
CONTROL-AG {"squad":24,"wild":3,"result":"동메달","scheduled":16,"played":16,"records":184,"archives":1,"errors":0}
CONTROL-PS {"done":true,"champion":7,"series":{"wc":[0,9,2,0],"spo":[0,8,3,0],"po":[7,0,3,1],"ks":[7,6,4,1]},"games":14,"days":21,"errors":0}
CONTROL-FOUNDING {"done":true,"picks":250,"counts":[52,52,52,52,52,52,52,52,52,52]}
CONTROL-DISMISSAL {"unemployed":true,"remainingYears":2,"salary":300,"paid":600,"contractTeam":null}
```
