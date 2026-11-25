# Batted-ball physics (Phase 1) — design

Owner decision 11-24: batted balls, fielding and baserunning come from an engine physics model (not presentation only). It is the base for
(a) play animations and (b) a later OOTP-style manager mode on the ladder. League stats may move but stay calibrated to the KBO targets the
engine already uses (CAL in `06_game.js`, commits dda4b5f3 / b944002b / c9af499).

Code: `src/engine/matches/46c_bip_phys.js` (model), hooks in `46b_bip.js` (bipResolve), `06_game.js` (outcome, errors, DP, FC, runner
decisions, pbp), `52_staff_profiles.js` (runAdvance). Switch: `CAL.phys` (1 = on). Calibration probe: `tools/probe-bip.cjs`.

## 1. Pipeline per plate appearance

`outcome()` still decides BB / K / HR / HBP with the existing calibrated probabilities (batter x pitcher x park x ball x coaches x
analysts). Everything else that is in play goes through physics:

1. **Contact** `bpDraw`: exit velocity EV (m/s), launch angle LA (deg), spray a (deg, -45 LF line .. +45 RF line).
2. **Flight** `bpCarry` / `bpHang`: carry distance and hang time (vacuum range x drag factor ~0.68, lift for hard-hit balls, less loss for low
   LA). Ground balls: `bpGbV` / `bpGbT` (speed off the bat x cos LA, choppers slower, rolling deceleration).
3. **Fielders** race the ball (`bpResolveBall`): ground balls are offered to C, P, 3B, 1B, SS, 2B in the order the ball reaches them; liners can
   be snagged by an infielder if the ball is below `ldH` when it passes him; air balls go to the fielder with the best margin; balls that fall
   in are chased along their line (`bpChase`) to a cut-off point or the wall.
4. **Throws** decide infield hits (throw to 1B vs batter), double plays (feed, pivot, relay vs batter), extra bases on hits (throw to 2B/3B vs
   batter), tag-ups and runner sends (throw to the target base vs runner).
5. **Type** is read from LA: GB < 10, LD 10–25, FB 25–50, PU >= 50 (same labels as before, so records, spray charts, WAR, fielding credit and
   commentary keep working).

Home runs keep their old probability; physics gives them a trajectory beyond the fence (`bpHRBall`) and a rangy outfielder can rob a ball
that clears a low wall by < 1.2 m (`BCT.ROBBED`, ~0.3% of HR). `BP.hrK` (0.97) trims the HR band so full-season HR/PA stays on
target (measured drift +4% over three full seasons, robbed HRs included). Park "wall doubles"
(deep park turns a neutral-park HR into a 2B) get a trajectory off the wall (`bpWallBall`).

## 2. Inputs

| Input | Where it enters |
|---|---|
| Batter power `r.pow` | LA mean (+), EV mean (+), pull tendency (+) |
| Batter contact `r.con` | narrower LA spread (more liners) |
| Batter in-play quality (`babip` from batProbs x pitProbs, coaches, analysts, momentum, luck) | EV mean (`evBab`) — keeps each batter's BABIP talent |
| Batter gap power (`d2`,`d3`) x pitcher XBH suppression (`x2`) | EV mean (`evGap`) |
| Batter fixed traits `hn('bgb')`, `hn('pull')` | LA mean, spray |
| Batter speed `r.spd`, hand | time to first / bases (infield hits, extra bases, DP) |
| Pitcher GB tendency `gbT` | LA mean (-) |
| Pitcher stuff / count / fatigue | already inside the matchup probabilities (BB/K/HR and babip -> EV) |
| Pitcher control `r.ctl` (pitch to contact) | `bpCtlQ` = -(cc(ctl) - `ctl0`) x `ctlQ` in BABIP units: fine control widens the LA spread (`laCtl`), poor control lowers catch chances (`pcCtl`). EV alone carried ~1/6 of a BABIP change, so check-sens '맞춰 잡기' (control +10 -> opponent BABIP) fell to -0.003; now -0.006 like the old engine, league averages unchanged |
| Park `stadDim` (lf/cf/rf, wall heights) | fence distance by angle, outfield depth, wall plays, robbery |

EV is left-skewed (`evSd` below, `evSdH` above the mean) and peaks near LA 18 (topped balls and pop-ups come off softer). LA is a split normal
(`laSdL` below, `laSd` above). A ball in play that would clear the fence is redrawn (HR was decided before), at most five times.

## 3. Fielder model

- Default spots (polar r m, angle deg): P 18.4/0, C behind the plate, 1B 33/+34, 2B 45/+13, SS 45/-13, 3B 34/-33, OF at `ofD` x fence
  distance at -28/0/+28.
- Manager-mode hook `fs.align` (unused by the AI now): `{ifIn:1}` (middle IF -8 m, corners -5 m), `{shift:-1..1}` (IF rotated up to 12 deg
  toward the batter's pull side), `{of:+-m}` (OF depth).
- Ability per fielder (`bpAb`, cached per game side): range `dR = rngV - ERRN[pos]` (reaction faster by 0.007 s/pt, speed +0.035 m/s/pt),
  runner speed `r.spd` (+0.03 m/s/pt), arm `bpArmRel` (throw speed +0.22 m/s/pt), glove `errV - ERRN` (catch probability, errors),
  pivot `dpV` for SS/2B (DP pivot time).
- Reach in t s: reaction (`reIF`/`reOF`, IF on fly balls `reIFf`), ~1 s to top speed (`vIF`, `vIFf`, `vOF`), plus glove reach.
- Catch probability by margin m (reach - distance): m >= 1.5 routine, 0..1.5 running (~0.975 x glove), dive window (`dvIF`/`dvOF`)
  falling off quadratically, x0.6 near the wall.
- Errors keep the old per-position chance (`errChance`, glove) and type weights, scaled by play difficulty `eM` (routine 0.75, running 1.3,
  diving 2.1, GB throw length), renormalised per type with `BP.eNorm`.

## 4. Throws and baserunning

- Infield hit: fielded time + transfer (`xfer`, glove) + throw distance / arm vs batter to first (`run1` - speed, LHB -0.08 s); out
  probability is a logistic of the margin (`ifhS`).
- DP: feed to 2B (SS/2B near the bag take it themselves), pivot (`piv` - pivot skill), relay to first vs batter (`dpS`). Diving stops rarely
  turn two. Non-DP force plays: fielder's choice share from the feed distance to 2B (`bpFC`).
- Extra bases on hits: pickup time + throw (relay if > `relay` m, + `rly`) vs batter to 2B/3B with thresholds `xb2`/`xb3` and noise `xbN`.
- Runner decisions (`bpAdv`, called from `advanceRunner`): runner time (base time from speed, lead, read delay by ball type/outs; tag-ups
  start at the catch) vs throw time from where the ball was picked up / caught (arm, relay, diving catch recovery). The margin becomes the
  favourable-send chance for `runAdvance`, which keeps the coach aggressiveness / baserunning-skill (`trt br`) logic. With physics the old
  speed term and the team-average OF arm are not added again (`ctx.phys`).
- Steals, pickoffs, passed balls, bunts: unchanged in Phase 1.

## 5. RNG and world identity

- `bipResolve` runs the old draw sequence first (`bipResolve0`, identical main `R()` calls) and seeds the physics stream from its first draw:
  `withRng(rngHash('bph1124', x, batter, pitcher))`. HR / wall-double trajectories seed from the outcome draw. Main `R()` call counts never
  change; the sites that already draw (`errChance`, DP, FC, `runAdvance`) only get different probabilities.
- `BPH = CAL.phys && !WORLD_BUILD`: buildWorld pre-season sims stay on the old path, so a new-game world is identical to main.
- All levels use it (1군, 퓨처스, ladder/cup/all-star sims) — user and AI teams under the same rules.

## 6. Per-PA record for the animation layer (pbp `r[20]`)

`r[19] = [spray a, distance % of fence, type, fielder pos]` is kept (now from physics). New `r[20]` (ints):

| idx | meaning |
|---|---|
| 0 | EV km/h |
| 1 | LA deg |
| 2 | spray deg (-45 LF line .. +45 RF line) |
| 3 | hang time (air) or time to the fielder (GB) x10 s |
| 4,5 | landing point, or where the fielder got it (x right, y to CF, m) |
| 6 | fielder 1-9 (scorer numbering) who caught / fielded / picked it up |
| 7 | play type: 0 fell in, 1 routine, 2 running, 3 diving, 4 at the wall, 5 HR robbed, 6 GB fielded, 7 diving stop, 8 HR, 9 off the wall |
| 8,9 | that fielder's starting spot (path = start -> 4,5) |
| 10 | throw target base (1 first on GB, 2/3 batter's extra base) |
| 11 | throw margin x10 s (runner - ball; + = out at that base) |
| 12 | infield hit 1/0 |
| 13 | optional runner decisions `[[from,to,margin x10],...]` (+ = throw late, runner safe side) |

Runner results stay in `r[14]` (moves), outs/FC/error in `r[18]`. pbp is kept for the 8 most recent saved games, so the save grows by a few KB.

## 7. Calibration

Targets are the current engine's league rates (old path, same seeds): AVG, OBP, SLG, BABIP, HR/PA, 2B/PA, 3B/PA, GB/LD/FB/PU %, R/G,
DP/G, SB/CS, SF/G, E/G, OF assists, plus a new infield-hit share. `tools/probe-bip.cjs` (MICRO mode compares the old and new BIP models
on identical batter/pitcher/defence inputs in seconds; FAST / season modes play real games; DEF=1 runs a controlled defence/speed
experiment). Knobs are all in `BP`.

Result (11-24, one full 2026 regular season each, seeds 7/11/23, 1군 only; old = same seeds with CAL.phys 0):

| stat | old | physics | | stat | old | physics |
|---|---|---|---|---|---|---|
| AVG | .266 | .267 | | R/G | 4.68 | 4.62 |
| OBP | .334 | .335 | | DP/G (team) | .754 | .792 |
| SLG | .409 | .407 | | SB/G | .662 | .647 |
| BABIP | .315 | .318 | | CS/G | .222 | .217 |
| HR/PA | .0257 | .0254 | | SF/G | .281 | .280 |
| 2B/PA | .0432 | .0418 | | E/G | .653 | .630 |
| 3B/PA | .0036 | .0034 | | OF assists/G | .078 | .101 |
| GB/LD/FB/PU | .429/.210/.275/.087 | .425/.222/.261/.091 | | infield hits / non-HR hits | – | .097 |

Defence and speed (MICRO DEFM, same batted balls, runs per team-season by linear weights, hits only): +15 defence at SS 23.6
(old 12.1), 2B 18.3 (11.5), CF 27.4 (15.9), 3B 17.0 (5.9), LF 13.3 (13.6), RF 13.4 (8.7), 1B 8.0 (5.9); +15 speed for all batters
+33 runs (old 0 on the same balls; the old engine only had speed inside BABIP). simGame time unchanged (11.2 vs 11.7 ms/game,
interleaved); pbp grows ~2.2 KB per game (saves keep pbp for the last 8 games).

## 8. Phase 2 (steppable engine for manager mode) needs

- Split `simGame0`'s half-inning loop into `gameStep(state) -> state` per PA with an explicit state object (inning, outs, bases with runner
  refs, score, pitcher pitch counts, fatigue, lineups, used players) instead of closures; the current loop becomes `while(!done)step()`.
- Decision points before each PA / pitch: steal / hit-and-run / bunt / IBB / pitch approach (offense); infield in, shift, OF depth
  (`fs.align`), pitching change, defensive sub (defense); PH / PR between PAs. AI fills each with today's rules (parity); the manager UI
  overrides them for the user team.
- Hit-and-run and bunt as physics events (runner start time, contact type), steal as a runner vs catcher-throw race (the same `bpAb`
  arm/speed values), tag/force decisions exposed to the manager (send / hold).
- Keep RNG discipline per step (seeded per PA as now) so a replay / spectator gets the same game.

## 9. Phase 3 (animations) needs

- Read `r[20]` (+ `r[14]` runner moves, `r[18]` outs) and animate: ball flight (EV/LA/spray/hang -> parabola to landing), fielder path
  (start -> catch point, timing from hang/time), catch type clip (routine / running / dive / wall / robbery), throw to `r[20][10]` with margin,
  runners along `r[14]` with the `r[20][13]` margins for close plays.
- Old rows without `r[20]` keep the r[19]-based presentation.
