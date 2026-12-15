# 투구 단위 엔진 (Pitch-by-pitch engine) — 1·2단계

## 12월 14일 적용 범위

구단주 요청에 따라 일반 타석의 기본값은 `PITCH_ENGINE=1`이다. 사용자와 AI 모두 1군 정규시즌, 포스트시즌, 퓨처스에서 한 구씩 승부한다. 자동 고의4구는 0구이며 번트는 별도 처리한다. 선수별 투구 지표는 1군 정규시즌만 대상으로 한다. 시작 세계 생성 중에는 기존 경로를 유지한다. `0`은 과거의 선택 실행 방식을 비교할 때만 사용한다.

[공별 검증과 수치 조정](pitch-audit-1214.md)에 현재 적용식과 검증 범위를 정리했다. 아래 1·2단계 기록은 당시 기본값, 수치 및 시험 결과를 설명한다.

## 1·2단계 요약

- 구단주 결정(12-07): OOTP식 투구 단위 엔진을 단계별로 만들고, 마지막에 한 번에 출시한다. 그 전까지는 플래그(`PITCH_ENGINE`, 기본 0) 뒤에 둔다.
- 1단계 결과: 타석을 공 하나씩(카운트 → 구종 → 존 안/밖 → 스윙 여부 → 헛스윙/파울/인플레이/사구) 진행하는 핵심부와 보정 하니스(`tools/pitch-engine-calib.cjs`).
- 방식: 지금 타석 모형이 능력·구장·코치·승부처·피로로 계산하는 타석 확률(볼넷·삼진·사구·홈런)을 "목표"로 두고, 카운트 마르코프 사슬이 정확히 그 확률을 내도록 두 손잡이(존 비율, 헛스윙 비율)를 타석마다 푼다. 능력은 "어떻게" 그 결과에 이르는지를 정한다(제구 → 존, 선구안 → 유인구 스윙, 컨택 → 헛스윙·파울, 구위·구종 완성도 → 헛스윙, 카운트별 구종 배합).
- 인플레이 타구는 기존 타구 물리(`bipResolve`/`bpPlay`)로 그대로 넘긴다.
- 난수: 플래그를 꺼 두면 코드 경로·주 난수·저장이 main과 완전히 같다(`check-same-output` PASS). 켜도 공 단위 난수는 모두 `withRng(rngHash('pe1211',x,...))` 보조 흐름에서 뽑고, 타석마다 주 난수 사용 수는 결과 종류가 같으면 꺼 둔 때와 같다.
- 3시즌(시드 11·22·33, 2,145경기) 결과: 삼진 19.6→19.9%, 볼넷 9.2→9.2%, 홈런 2.58→2.62%, BABIP .334→.332, 경기당 득점 5.33→5.34, 타석당 투구 4.02→3.98. 시즌 시뮬 시간 +8.6%(예산 25%).
- 2단계(브랜치 `pitch-engine2-1211`): 카운트별 존·스윙·파울 표를 투구 단위 참고치에 맞춰 다시 보정(존 50%, 스윙 46%, 초구 스트라이크 62%, 타석당 투구 볼넷 5.9·삼진 5.0·인플레이 3.5, 3-0 카운트 4.6%). 인플레이 타구의 질을 카운트·코스(한가운데/가장자리/존 밖)·구종으로 나누되, 타석마다 평균은 기존 확률과 같게 맞춤: 유리한 카운트 홈런/인플레이 4.4%, 불리한 카운트 3.1%(1단계는 둘 다 3.7%). 6시즌 평균 삼진 19.8→19.9%, 볼넷 9.2→9.15%, 경기당 득점 5.33→5.27(시드 묶음 간 차이 ±0.1 안). 시즌 시뮬 시간 +7.3%.
- 2단계 남은 차이: 헛스윙률 21%(참고치 22~25% 하단 아래), 삼진 중 루킹 24%(참고 약 25~28%). 둘 다 삼진·볼넷을 고정한 채로는 서로 밀어내는 값이라 3단계 피로·경기 상황 연결 뒤 다시 본다.
- 선수 특성(FM식 선호 플레이, 계획 `artifacts/player-traits-plan-1211.md`)은 이 엔진 바로 다음 작업이며, 투수 특성(결정구, 초구 승부, 몸쪽 승부 등)은 이 엔진의 공 단위 단계가 있어야 붙일 수 있다.

## 1. Where the engine sits

Current PA model (main, unchanged with the flag off):

1. `06_game.js simGame0` per PA: `xp.pc += N(3.9 - ctl, 1.3)` (main stream, pitch-count pre-estimate used for in-PA fatigue), then `outcome(b,p,...)`.
2. `outcome()` computes per-PA rates `bb, k, hr, hrA (park/ball adjusted), hbp, babip` from `batProbs`/`pitProbs` (02_records), `shrinkQ`, platoon, clutch, home edge, catcher lead, coaching, analysts, ABS rule, manager-mode multipliers (`MGQ`). One main draw `x=R()` picks BB / K / HR (physics HR ball on `rngHash('bphr1124',x,..)`) / HBP / wall double / ball in play (`bipResolve` → `bipResolve0` on main stream + `bpPlay` physics on its own stream).
3. After the outcome, the PA length is drawn from `paLen` (quantile of the pre-estimate, hashed, outcome-conditioned tables), and `trace()` → `gamePitchRecord` → `core/pitches.mjs buildPitchSequence` builds a cosmetic pitch list that fits the decided outcome (stored as pbp `r[15]={v:1,pitches:[{t,v,x,y,res,b,s}]}`, read by the broadcast and pitch views via `storedPitchSequence`).

Pitch engine (new file `src/engine/matches/46e_pitch_engine.js`), flag on:

- `outcome()` still draws its `x=R()`. `peResolve(b,p,fs,{bb,k,hbp,hrA,wall},x)` runs the whole PA inside `withRng(rngHash('pe1211',x,b.id,p.id))` and returns the class `BB|K|HBP|HR|WALL|BIP`; `outcome()` then takes the same branch it would for that class (HR physics ball, wall double, or `bipResolve` for balls in play).
- The simulated pitch list is left in `PE_SEQ`; `simGame0` takes it, uses its length as the PA pitch count (instead of `paLen`) and stores it as the pitch record (instead of `trace()`), honoring `options.pitchRecords===false`. Record format is unchanged, so the broadcast, pitch views and old-record readers work as they are.
- `peOn()` is false while `WORLD_BUILD>0`, so the new-game world never sees the engine.

## 2. Pitch state machine

State: count `c = balls*3 + strikes` (12 states). Per pitch:

1. **Pitch type** from the pitcher's used arsenal (`pitchProfile`: `arsenal()` names and grades, 48_sim_traits), weighted like `core/pitches.mjs pickPitch`: grade^1.6 x count factor (fastballs when behind or at 3 balls, breaking balls with two strikes/ahead). Cached per pitcher per game (`peProfile`, `peMix`).
2. **HBP** with per-pitch probability `h` (solved, see 4).
3. **Location**: in-zone with probability `z = sigmoid(L0 + ZL[count] + type + control + dz)`. Recorded as x,y in the existing catcher-view box (zone = [0,1]^2; balls on an edge band like `pitchLocation`).
4. **Swing**: zone `SZ[count] * f(power, eye)`, ball `SO[count] * chase(eye)`.
5. **Swing result**: whiff `WZ|WO * typeWhiff * contact(batter) * grade(pitch) * exp(mw)`; contact → foul share `FOUL[strikes] + contact adj`, else in play.
6. **Take**: zone → called strike, ball → ball. ABS league: no framing, calls are exact (catcher lead stays in the PA rates as today).
7. Terminal: 4th ball → BB (`볼넷`), 3rd strike → K (`루킹 삼진`/`헛스윙 삼진`), HBP, in play (`타격`). Fouls with two strikes keep the count.

In play is split into HR / wall double / BIP with the per-PA shares `hrA/ip`, `wall/ip` (ip = 1 - bb - k - hbp), so the PA-level HR rate equals today's. BIP goes to the existing batted-ball model unchanged (type mix, spray, physics, fielders, errors, DP).

## 3. Rating map

| rating | stage-1 role in the pitch chain | already in the PA anchor |
|---|---|---|
| pitcher control `ctl` | zone logit +0.012/pt | BB, HR, BABIP (pitProbs) |
| pitcher stuff `stf` + per-pitch grade (arsenal value, includes velo, `trt` pitch traits, age-cliff loss, camp pitches) | whiff x exp(0.012*(grade-50)), pitch mix weight | K, HR, BABIP, arsenal bonus |
| pitch type | zone logit and whiff factor (`PE_T`: fastball +0.25/x0.80 ... forkball -0.45/x1.40) | — |
| batter eye | chase x exp(-0.015*(eye-50)), zone swing slightly lower | BB, K |
| batter contact | whiff x exp(-0.015*(con-50)), foul share +0.002/pt | K, BABIP |
| batter power | zone swing slightly higher | HR, extra bases |

The anchor (`bb`, `k`, `hbp`, `hrA`) already carries every modifier of today's model, so user and AI clubs, manager mode, clutch, fatigue, parks and the ABS/ball rules flow through unchanged. The shape terms only move how a PA gets there (e.g. a good-eye batter sees more zone pitches because he does not chase), which is what stage 2+ levers and traits will act on.

## 4. Anchoring (per-PA solve)

`peChain(S,dz,mw,h)` computes the exact absorption of the count chain (P(BB), P(K), P(HBP), P(in play), expected pitches), with the two-strike foul self-loop solved in closed form. `peSolve` runs a 2-D Newton on `(dz, mw)` with a numeric Jacobian (and a ratio update for `h`) until |error| < 2e-4 (max 8 steps, knobs clamped to ±3). Rule test: targets (.083/.198/.0125), (.14/.11/.008), (.045/.29/.016) are met within 1e-3. Micro run (30,000 PAs, real rosters): simulated BB/K within Monte-Carlo noise of the targets.

## 5. Calibration targets and current output

PA-level targets are the current sim's own season output (the sim is already tuned to KBO). Pitch-level targets are reference values only: public MLB pitch-tracking league numbers (approx.: Zone% ~49-50 by the Statcast zone, Swing% ~47, Z-Swing% ~67, O-Swing% ~28-31, Whiff% per swing ~24-25, F-Strike% ~60-62, P/PA ~3.9). No KBO pitch-tracking league table was verified for this doc; stage 2 should source one before fine-tuning. With the flag off, the pitch-level columns describe the cosmetic sequences `buildPitchSequence` builds, not a model.

`node tools/pitch-engine-calib.cjs 3 11` (seeds 11/22/33, one regular season each, 1군, 715 games per season):

| stat | engine off | engine on |
|---|---|---|
| K% | 19.6 | 19.9 |
| BB% | 9.2 | 9.2 |
| HBP% | 1.25 | 1.3 |
| HR% | 2.58 | 2.62 |
| BABIP | 0.334 | 0.332 |
| AVG | 0.282 | 0.280 |
| OBP | 0.356 | 0.354 |
| SLG | 0.427 | 0.426 |
| R/G | 5.33 | 5.34 |
| P/PA | 4.02 | 3.98 |
| P/PA K | 4.82 | 5.10 |
| P/PA BB | 5.71 | 6.73 |
| P/PA BIP | 3.60 | 3.32 |
| Zone% | 51.7 | 55.4 |
| Swing% | 49.0 | 51.5 |
| Z-Swing% | 70.3 | 72.0 |
| O-Swing% | 26.2 | 26.2 |
| Whiff%/swing | 22.0 | 16.2 |
| SwStr% | 10.8 | 8.4 |
| Foul%/contact | 54.4 | 59.4 |
| F-Strike% | 61.1 | 69.3 |
| 1st-pitch BIP% | 12.1 | 12.9 |
| 3-0 reached% | 5.4 | 2.0 |
| 3-2 reached% | 16.8 | 15.7 |
| looking K share% | 28.0 | 21.4 |
| season sim s (mean) | 71.7 | 77.9 |

Reading: PA outcomes and run scoring match (K +0.3 pp is the only gap above ~2 SE; candidates are Newton steps that hit the clamp for extreme targets and the shorter BIP PAs changing in-game fatigue; stage 2 checks both). Pitch-level shape is not tuned yet: the solver compensates for chase and foul rates that are too high by lowering whiffs and raising zone rate. The count tables were set with a 30,000-PA micro run (see `PE_ZL/PE_SZ/PE_SO/PE_FOUL`) to keep P/PA ~4.0 so pitcher fatigue and pitch-count limits stay where they are.

### 5b. Stage 2 calibration (branch `pitch-engine2-1211`)

Sources. KBO league Swing% 47.1% (Ben Howell, "Modeling Plate Discipline from the KBO to MLB", 2021) is the only KBO pitch-level league figure found. Others are public MLB league references: Zone% ~49-50, Z-Swing ~65-67, O-Swing ~28-31, Z-Contact ~85, O-Contact ~58-60, Whiff/swing ~23-25, F-Strike ~60-62, foul/contact ~50. Count splits of zone% and swing% (0-0 ~50/29 ... 3-0 ~62/10, 3-2 ~55/70) are approximate shape priors from memory of public splits, not verified figures; they keep count shapes plausible (two-strike chase highest, 3-0 take) and carry low weight.

Method. `tools/pitch-engine-micro.cjs` collects 30,000 real PAs (pairs + anchor targets) from a season with the engine on and replays them through the chain in under a second; a coordinate-descent fit (analytic chain expectations: visits per count from a forward pass, P/PA by outcome as sum_c visits_c x P(outcome | c)) set `PE.zl/sz/so/foul/wz/wo`. Out-of-sample micro check (seed 22): K 20.4 vs anchor 20.5, BB 8.5 vs 8.6, Zone 48.1, Swing 45.3, Whiff 21.7, F-Strike 60.0, P/PA 3.93. No PA hit the solve clamp.

Contact quality. For a ball in play, `cq = count term + pitch class (fastball +.05, other -.05) + location (out of the zone -.35; in the zone .45 x (2/3 - d), d = Chebyshev distance of the pitch from the heart, uniform zone point gives E[d]=2/3)`. Count term from +.35 (3-0) to -.30 (0-2). `peCQNorm` runs a forward pass over the solved chain and gives E[cq] and E[exp(a cq)] over that PA's own in-play distribution, so: BABIP shift `PE_BAB = .06 (cq - E[cq])` (mean 0 per PA; feeds `bipResolve` -> exit velocity in `bpPlay`), HR and wall-double shares x `exp(cq)/E[exp(cq)]` (mean 1 per PA: the PA's HR rate stays hrA exactly). Rule test checks both by Monte Carlo and that the forward pass's in-play probability equals the chain's.

Speed. Per game, the pair setup (`peSetup` + `peCompile`, per-count/per-pitch constants) and the last solution are cached on the fielding side (`_peCache` WeakMap, not saved); the solve warm-starts from the pair's last (dz, mw, h) and reuses its Jacobian for the first step.

`node tools/pitch-engine-calib.cjs 3 11` and `3 44` (6 seasons, 4,290 games per mode; P/PA rows are per pitch record):

| stat | engine off | stage 1 on (3 seasons) | stage 2 on |
|---|---|---|---|
| K% | 19.8 | 19.9 | 19.9 |
| BB% | 9.2 | 9.2 | 9.15 |
| HBP% | 1.26 | 1.3 | 1.21 |
| HR% | 2.56 | 2.62 | 2.53 |
| BABIP | .334 | .332 | .334 |
| AVG / OBP / SLG | .281/.355/.428 | .280/.354/.426 | .280/.353/.424 |
| R/G | 5.33 | 5.34 | 5.27 (5.16 seeds 11-33, 5.37 seeds 44-66) |
| P/PA | 4.03 | 3.98 | 3.98 |
| P/PA K / BB / BIP | 4.82 / 5.73 / 3.61 | 5.10 / 6.73 / 3.32 | 5.03 / 5.86 / 3.46 |
| Zone% | 51.7 | 55.4 | 50.2 |
| Swing% (Z / O) | 49.0 (70.3 / 26.2) | 51.5 (72.0 / 26.2) | 45.6 (65.4 / 25.7) |
| Z-Contact / O-Contact % | 82.2 / 65.8 | - | 86.4 / 60.2 |
| Whiff%/swing (SwStr%) | 22.2 (10.9) | 16.2 (8.4) | 21.0 (9.6) |
| Foul%/contact | 54.6 | 59.4 | 51.2 |
| F-Strike% | 61.1 | 69.3 | 61.6 |
| 1st-pitch BIP% | 12.1 | 12.9 | 10.9 |
| 3-0 / 3-2 reached % | 5.4 / 17.0 | 2.0 / 15.7 | 4.6 / 17.6 |
| looking K share % | 27.9 | 21.4 | 23.7 |
| H/BIP ahead / behind in count | .363 / .358 | - | .367 / .353 |
| HR/BIP % ahead / behind | 3.75 / 3.73 | - | 4.38 / 3.14 |
| season s (seeds 11-33, alone on the machine) | 63.7 | - | 68.4 (+7.3%) |

Engine-off column is the cosmetic sequence model (not a reference). Run-to-run spread between seed groups is ~0.1 R/G and ~0.3 pp K (a contact-quality-off control run, same seeds, gave 5.28 / 5.44 R/G for the two groups), so the stage-2 PA rows match the engine-off rows within noise; stage 3 rechecks with more seasons once fatigue reads real pitches. Whiff% sits just under the 22-25 reference: with K and BB pinned by the anchor, more whiffs need fewer foul-extended two-strike PAs, which pushes P/PA K and 3-2 frequency off; the fit settled at 21.

## 6. RNG plan

- Flag off: `peOn()` is false, `PE_SEQ` stays null, the call site's expressions reduce to the old ones, the HBP rate is now computed before `x=R()` (no RNG, same value). `BASE_ENGINE=<main build> node tools/check-same-output.cjs` → PASS (3 seeds, all 5 stages identical hashes, call counts and next draw). Note: the stored baseline `tools/data/same-output-baseline.json` is stale on main itself (main fails at `foundingDraft` against it with identical call counts), so compare against a main build until someone rewrites it on a known-good tree.
- Flag on: every pitch draw (type, HBP, zone, swing, whiff, foul, location, velocity, in-play split) is on `withRng(rngHash('pe1211', x, b.id, p.id))`. Main-stream draws per PA are the same as off for the same outcome class: the pre-estimate `N()`, `x=R()`, and `bipResolve0`'s draws for balls in play. Per-game main counts differ only because realized outcomes differ. Rule test checks `peResolve` makes zero main calls.
- New-game world: engine off during `buildWorld` (`WORLD_BUILD>0`).
- At release (stage 6) the baseline is rewritten once with the flag on (`FULL=1 ... --write`), as an intended behavior change.

## 7. Save and performance budget

- Save: no new fields. Pitch lists use the existing `r[15]` `{v:1,pitches}` format; length per PA is about the same (3.98 vs 4.02), so save size does not grow. The flag is a runtime switch, not saved. Old saves need no migration (`ONLY="11-09b"` passes: 23/23). Old records keep their cosmetic sequences.
- Time: stage 1 season sim +8.6% (71.7 s → 77.9 s). Stage 2 +7.3% (63.7 s → 68.4 s, seeds 11-33, no other load; a CPU profile puts the engine's own functions at ~2.5 s per season, the solve ~1.3 s of it before Jacobian reuse). Budget: +25%. Stage 2 adds no saved fields (caches are WeakMaps on per-game objects).

## 8. Stages to release (all behind the flag until stage 6)

1. **Core + harness (branch `pitch-engine-1211`).** State machine, rating shape, anchored solve, BIP handoff, real pitch records/counts, calibration harness, rule test.
2. **Pitch-level calibration and contact quality (done, branch `pitch-engine2-1211`, see 5b).** Source KBO pitch-level references; tune count tables to Whiff ~22-25, Zone ~50, P/PA by outcome (BB ~5.7, K ~4.9, BIP ~3.6), 3-0 frequency; close K +0.3 pp. Contact quality from count, location (heart/edge) and pitch type → batted-ball type mix and launch inputs of `bipMix`/`bpPlay`, mean-preserving against the PA anchor (hitter's counts hit harder, two-strike contact weaker). Solver cache/warm start.
3. **In-game integration.** Fatigue per actual pitch (replace the `N()` pre-estimate in the fatigue term), steals/pickoffs/wild pitches/passed balls on pitch events, manager-mode pitch orders (take, pitch around, hit-and-run on the pitch, IBB, replace `mgS.pcd`), game-plan pitch mix and attack plans, both clubs alike.
4. **Broadcast/UI.** Live text and 3D from the real sequence (already compatible format), pitcher/batter pitch stats (usage, velo, whiff, zone, chase), strikes/balls in box scores.
5. **Traits hookup.** FM-style player traits (plan `artifacts/player-traits-plan-1211.md`, on the owner's PC) come right after this engine; pitcher traits (put-away pitch, first-pitch strike, works inside, nibbler) and batter traits (first-pitch swinger, patient, two-strike approach) attach to the pitch-level terms here, so they depend on stages 1-3.
6. **Release.** Flag on for all games (user and AI alike), balance pass over multi-season runs (aging, awards, salaries read these stats), rewrite same-output baseline, patch-note entry (Korean, new feature).

## 8b. Trait hook points (stage 2)

`PE_HOOKS` (46e) is where the player-traits plan attaches (empty until traits ship; a rule test pushes one and pops it):

- `PE_HOOKS.setup.push((S,b,p,prof)=>...)` runs once per batter-pitcher pair per game before `peCompile`. Fields: `S.zlC[c]` zone-logit add by count (pitcher approach: nibbler <0, first-pitch strike thrower >0 at c=0), `S.szM[c]` / `S.soM[c]` zone-swing / chase multipliers by count (batter: first-pitch swinger `szM[0]`, patient hitter, two-strike approach `soM[2,5,8,11]`), `S.wf[t]` whiff factor of pitch t (put-away pitch), `S.foulC` foul-share add (spoiler / two-strike battler), `S.cqC[c]` contact-quality add by count (hitter's-count masher), pitch mix via `peOwnMix(S)` then `S.W[c][t]` (put-away pitch with two strikes, fastball-heavy pitcher; renormalized).
- `PE_HOOKS.anchor.push((A,b,p,fs)=>...)` runs every PA before the solve and may change `A.bb/k/hbp/hrA/wall` (a trait's outcome effect).
- Setup hooks only change how a PA reaches its result (the solve re-anchors); anchor hooks change the result. Hooks must read only player data and game state (no main `R()`), and act the same for user and AI clubs. A hook reading game state that changes within a game (score, inning) must set `PE_HOOKS.nocache=true` (setup then runs per PA, slower) or use an anchor hook.

## 9. Files

- `src/engine/matches/46e_pitch_engine.js` — engine (flag, profile cache, count tables, chain, solve, PA sim, `peResolve`).
- `src/engine/matches/06_game.js` — `outcome()` branch on `peResolve`, `simGame0` takes `PE_SEQ` for pitch count and record.
- `tools/pitch-engine-calib.cjs` — harness (`node tools/pitch-engine-calib.cjs [seasons] [seed0]`, env `MODE=off|on|both`, `JSON=1`, `PESET='{...}'` PE overrides with the engine on).
- `tools/pitch-engine-micro.cjs` — micro replay for tuning (`node tools/pitch-engine-micro.cjs [N] [seed]`, env `SET='{...}'`; `require(...).load(N,seed)` exposes `PE`, `replay()`, the collected PAs and chain functions for a fit script).
- `tools/check-logic.js` — rules `[12-11 투구 엔진]`, `[12-11 투구 엔진 2단계]`.
- `src/engine/matches/06_game.js` — stage 2 adds `PE_BAB` to the BIP's BABIP when the engine resolved the PA as `BIP` (flag off: unchanged expression).
