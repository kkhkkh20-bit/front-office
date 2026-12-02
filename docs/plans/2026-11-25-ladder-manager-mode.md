# Ladder manager mode (Phase 2 + 3) — design

> **12-02 update (owner: "레더 직접 운용기능 빼고. 3d그래픽안에서 할수있는것으로 해")**: the full-screen manager window (§6, `07_uladder_mgr.js`/css) is gone. Our series games are watched in the normal 3D broadcast (`src/ui/uladder/07_uladder_cast.js`): league card '3D 지휘' (whole next series) + stop setting (매 타석 / 중요할 때 / 안 멈춤, `uld().cs`); at our asks the broadcast pauses and a strip over the field offers 대타·대주자·번트·도루 / 투수 교체·고의4구·시프트 / ▶. Engine: `ulMgCast` (re-run on cloned logs, game record via `cupMatch o.onGame` in its own RNG), `ulMgSnapAt`, `ulMgCur`/`ulMgSeen` (log `w`), `ulMgWatch`; a watched series with no decisions commits exactly as auto (no `mg` package). Pre-game lineup, standing orders and the other tactics stay in the engine/log format (old saves replay) but have no UI now.


Owner request 11-24: "레더는 감독모드로 할 거임, OOTP처럼 구현해줘." Every ladder game of our series is selectable as
직접 (manager mode) or 자동 (current behaviour). All OOTP-style tactics at once. Engine-level physics (PR #444) is the base.

Code: engine hooks `src/engine/matches/06_game.js` (simGame0), tactics `src/engine/matches/06m_mgr_mode.js`, alignment in
`46c_bip_phys.js` (`bpStart`), series driver `src/engine/cup/01_cup.js` (`cupMatch o.mgr`), ladder flow
`src/engine/uladder/04_uladder_mgr.js`, screen `src/ui/uladder/07_uladder_mgr.js` + `src/css/uladder/07_uladder_mgr.css`.

## 1. How a steppable game works

`simGame0` keeps its single code path. With `options.mgr` (an `MG` object from `mgNew(log, side, stop)`) it asks one question
before every pass of the plate-appearance loop (`mgPA` -> `mgAsk`), i.e. once per PA plus once more after an out made between PAs
(caught stealing, pickoff, missed squeeze). `cupMatch` asks one more question before each managed game (`pt:'pre'`: lineup and starter).

- `mgAsk(MG, info, snapshot)`: ask index `i = MG.n++`. If `i < log.at` the recorded answer `log.d[i]` (or null) is returned.
  Otherwise `stop(i, info)` may pause: it throws `{mgPause, i, gi, snap}`; the snapshot (plain data: score, line, bases, both sides'
  lineups / bench / bullpen / box lines, ratings, pbp so far incl. `r[20]`, fielder spots for this batter, park dims) is built lazily.
- A null answer means "AI": every line of the existing code runs unchanged (same main `R()` draws in the same order).
- Stepping is **replay**: the driver (`ulMgPeek`) re-runs the whole series from its seed (`ulRng(L, key)` = `withRng(rngHash('ul', L.seed, key))`)
  with the decision log and stops at the first unresolved ask it wants to show. A decision is written with `mgLogPut(log, i, d)`
  (`log.at = i + 1`). One step costs one re-sim of the series up to that point (~20–50 ms; a 3-game series is ~50 ms). There is no paused
  engine state between clicks, so nothing global (RNG source, swapped ladder world, `CLUTCH`/`LBIP`/`MGQ`) can leak; `mgReset()` clears
  the globals after a pause is thrown.
- `gameStep` = "answer the pending ask and replay to the next stop". The same replay with `stop = null` is the verification run.

Pause rules (screen, not part of the log): every PA, 중요한 순간 (RISP, 7th+ inning within 3 runs), next half-inning, end of this game
(the AI answers the rest), or the whole series.

Base world fix found on the way: `ladderWorldJson` built the light base world with whatever RNG was active (the first series' own seeded
stream, or the main stream), so the same seed + decks gave different results per session and a replay after reload would change the game.
It now builds with a fixed seed (`withRng(rngHash('ladderWorld1125', key))`); ladder results are reproducible across sessions/devices.

## 2. Decision points and tactics

One decision object per ask; absent fields = AI. Standing orders persist in `MG` until changed (they are re-created by replay).

| field | side | meaning | engine effect |
|---|---|---|---|
| `pre.ln` `[[id,pos] x9]`, `pre.sp` | before game | lineup, batting order, positions (DH incl.), starter from the rotation | `mgLineup` rebuilds the game side (box, defence value, traits); invalid lineups are ignored as a whole |
| `so.pc / so.sub / so.run` = `a`/`m` | standing | 코치에게 맡기기: AI pitching changes / AI PH-PR-defensive subs / AI steals-bunts on or off | `mgPcHold`, `mgMan` gate `needChange`, `overLimit`, `blowHook`, `lateFire`, `defSub`, `blowSub`, `prSub`, `phSub`, AI steal/bunt. Manual pitching has a safety cap (140 pitches) |
| `al {i, dp, c, l, s, o}` | defence, standing | infield in / double-play depth / corners in / guard lines / shift -1..1 / OF shallow-normal-deep | `fs.align` -> `bpStart` moves the physics fielders (IF in -8 m middle, -5 m corners; DP depth -2.5 m + 3° toward 2B; corners in -7 m; lines ±7°; shift 12°/unit to the pull side; OF -7 / +6 m) |
| `ap` = `k`/`c` | defence, standing | pitch for strikeouts / pitch to contact | K ×1.10, BB ×1.08, +1 pitch per PA / K ×.88, BB ×.86, BABIP ×1.015, -1 pitch |
| `hold` | defence, standing | hold the runner | AI steal attempts ×.55, success -.05, pickoff (cal) ×1.6, BABIP ×1.02 with a runner on 1st |
| `pa2` | defence, PA | pitch around | BB ×2.6, K ×.9, HR ×.45, BABIP ×.92 |
| `ibb` | defence, PA | intentional walk | `o='BB'`, no pitch (KBO automatic IBB), `box.ibb`, pbp `r[18].ibb` |
| `pko` | defence, PA | pickoff throw | own stream: out .8–7% (pitcher hold, runner speed), bad throw 1.2% |
| `mv` | defence, PA | mound visit (3 per game, once per pitcher per inning) | next 3 batters fatigue -0.5, the blow-up hook restarts counting |
| `wu` / `pc` | defence, PA | warm up a reliever / bring in a pitcher | a pitcher not warmed for 2 asks gets fatigue +0.8 for 3 batters; `pc` uses the same bookkeeping as `bringIn` (entry, exit, pbp `PC`) |
| `ds [out, in, pos?]` | defence, PA | defensive substitution (optionally the new man takes another position, the displaced fielder moves to the vacated one) | `mgSwap` (same bookkeeping as `defSub`) |
| `ph` / `pr [base, id]` | offence, PA | pinch hitter / pinch runner | `mgSwap`; a pinch runner inherits the runner's scoring responsibility (as `prSub`) |
| `st` = `2`/`3`/`d`/`0` | offence, PA | steal 2B / 3B / double steal / hold | the AI attempt check still draws its `R()` first (`mgSt` thunk), the order overrides it; success uses the existing formula |
| `pl` | offence, PA | `sw` swing away, `tk` take, `hr` hit-and-run, `rh` run-and-hit, `sac` sacrifice, `bh` bunt for a hit, `sq` suicide squeeze, `ss` safety squeeze, `n` no bunt | below |

Plays: take (BB ×1.35, K ×1.12, HR ×.8), swing away (BB ×.8, K ×1.08, HR ×1.15, LA +2). Hit-and-run (K ×.72, BB ×.75, HR ×.6, LA -6,
a middle infielder breaks to cover 2B in the physics alignment, no ground-ball DP, force at 2B ×.25, 1B->3B / 1B->home chance +.30,
line-drive out doubles the runner off 45%, strikeout = steal attempt with -.12), run-and-hit (milder, no steal penalty).
Sacrifice / bunt for a hit use the existing bunt roll (`bh` has its own cut points from speed/contact). Squeezes roll on the manager
stream: bunt down .74 + contact (safety +.05); suicide: run scores (batter out, small bunt-hit chance), missed = popped up (runner doubled
off 50%) or whiffed (runner out at home, PA goes on); safety: runner scores by speed or is thrown out (batter safe, FC), missed = strike,
PA goes on.

No challenge: the engine has no umpire close-call model (physics margins exist in `r[20][11]`, a later review feature could use them).

## 3. AI default policy and parity

The AI's policy is the existing code (manager attributes, `phSub`/`prSub`/`defSub`, `bringIn`, steal and bunt rolls). The AI never
answers the new questions, so an all-null game is the current game; tactics are applied by side-agnostic functions (the same order works
for home or away, tests run both). The opponent in a ladder game is another user's deck, which plays with the AI policy (as now).

## 4. Randomness and verification

- Main `R()`: only the existing call sites. Orders that replace an AI decision keep the AI's own draw (steal attempt, bunt attempt), so
  "order = what the AI would have done" gives the same stream. New randomness (squeeze, pickoff, hit-and-run double-off / strikeout steal)
  uses `MG.R(tag)` = `withRng(rngHash(rngHash('mg1125', day, teams, lineup form), tag, n), R)`.
- Log per game: `{d: {ask index: decision}, at, r: [score]}`; plan `L.mgp[key] = [1,0,1]`; in-progress logs `L.mgl[key]`.
- Commit: when the last managed game is done, `ulRunSeries`/`ulRunPost` run the series once more from the seed with the logs
  (`cupMatch o.mgr`, `stop = null`) and keep that result; the series record gets a replay package `x.mg = {k, side, h: [deck hashes],
  g: logs, sc: scores}` (~2 KB). `ulMgVerify(L, pack, unit)` re-runs a package and compares scores ('skip' when a deck hash changed).
- Deck edits are blocked while a managed series is in progress (`ulMgBusy`): the replay must see the same decks.
- Result submission: the league summary (`POST /api/v1/ladder/result`) carries `mg: {n games, d decisions, h package hash}`. The server
  does not re-simulate ladder leagues (it validates decks and stores summaries), so the server needs no change; unknown fields are
  ignored and responses carry no account ids, tokens, device ids, emails or IPs. Anyone holding seed + decks + packages can reproduce
  the games (the finished league `U.last.lg.series[].mg` keeps the packages).

## 5. Auto mode stays byte-identical

자동 is the default for every game. A series with no 직접 game never builds an `MG` (`o.mgr` is null) and runs the exact old code.
In a managed game every unanswered ask is null = AI. Tests compare full results (JSON) and the RNG stream of `cupMatch` with and without
an all-null manager, physics on and off, and the step-by-step replay (pause at every ask) against the plain run.

## 6. Screen

- League page: "감독 모드 · 다음 3연전" card with 자동/직접 per game (started games are locked), "직접 운영 이어 하기".
- "다음 3연전"/"끝까지" stop before our series when a game is 직접 and open the manager window (`#ulmg`, full-screen fixed overlay).
- Pre-game: lineup (order ▲▼, swap order or positions, bench in), starter from the rotation (fatigue shown), opponent lineup.
- In game (PC 3 columns, each scrolls inside, no page scroll at 1366x768; one column at <=900 px, no horizontal overflow at 390):
  line score, situation, batter vs pitcher (ratings, today's line, fatigue), 코치에게 맡기기 toggles | field (physics fielder spots for
  this batter incl. alignment, runners, last ball: trajectory from `r[20]`, fielder path start->catch, throw to the base, EV/LA/catch
  type) and progress buttons | tabs 공격 / 수비 / 중계 (tactics, bullpen with warm-up state, bench, play-by-play).
- 자동으로 마치기 hands the rest of the series to the AI; 결과 반영하고 계속 commits and continues the round.

## 7. Unifying with the friendly prototype (PR #437)

Owner 11-25: this branch is the official ranked ladder; #437 (friendly-only, resumable `simGameSteps0` generator with live sessions)
stays separate for now and the UIs are unified later. Both touch `06_game.js`. To keep that merge easy this branch's hook stays minimal:
every change in `simGame0` is either `MG&&...` guarded or an `mgSt(MG, …, thunk)` wrapper whose `MG == null` branch is the original
expression, and all tactic logic lives in `06m_mgr_mode.js`. Plan for one engine hook:

- One decision point per PA-loop step. With #437's generator, `mgAsk` becomes "yield a frame, receive the answer"; with replay it is
  "answer from the log or pause". The answer format (`{pl, st, ph, pr, pc, ibb, al, …}`) is the shared contract; #437's commands map onto
  it (bunt -> `pl:'sac'`, steal -> `st`, IBB -> `ibb`, pitching change -> `pc`, PH/PR/defence -> `ph`/`pr`/`ds`).
- Friendly = live session (no verification needed); official = the same answers recorded in the replay log and re-run from the seed at
  commit. The decision log format is the same in both, so a friendly can be exported/replayed and the official screen can reuse #437's
  live stepping for responsiveness while still committing through replay.
- One screen (`07_uladder_mgr.js` / #437's `07_uladder_manager.js`) with a mode flag: friendly (no commit, no server) vs official
  (plan per game, commit, `mg` summary to the server).

## 8. Left for later

- Full 3D broadcast (match3d) replay of managed plays (the 2D field uses `r[20]`), pitch-by-pitch counts (decisions are per PA).
- Server-side storage of replay packages (only the hash is sent now).
