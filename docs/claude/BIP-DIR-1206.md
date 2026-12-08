# Batted-ball direction 12-06 (owner: "실제 타구방향처럼 나와야해")

Branch `bip-dir-1206` from `engine-1201`. Input: Codex audit `docs/claude/REVIEW-PLAYS-2026-12-06.md` (branch `codex/review-plays-1206`), section 3 and priority 1.

## Targets and sources
Bins are the batter's frame with ±15° thirds (pull > +15°, center, oppo < -15°), the same cut the audit used.

| type | target pull / center / oppo | basis |
|---|---|---|
| GB | 58 / 28 / 13 | MLB GB pull rate ~55.5% ([FanGraphs, GB BABIP](https://fantasy.fangraphs.com/breaking-down-babip-what-impacts-ground-ball-batting-average-for-hitters/)); Retrosheet 2025 zones put ~72% of GB on the pull side (audit table, zone-based so center is narrow) |
| LD | 40 / 36 / 24 | pull:oppo ratio GB ~4.5, LD ~2.2, FB ~1.2 for 2014 qualifiers, and GB > LD > FB for almost every hitter ([FanGraphs, pros and cons of pulling](https://blogs.fangraphs.com/the-pros-and-cons-of-pulling-the-baseball-2)); Retrosheet LD ~40/19/41 by zone |
| FB | 32 / 38 / 30 | league FB pull ~32% ([FanGraphs, FB pull rate](https://blogs.fangraphs.com/an-meandering-examination-of-fly-ball-pull-rate-featuring-stars-of-the-game-and-also-isaac-paredes/)); Retrosheet FB 27/22/51 by zone |
| PU | 30 / 45 / 25 | pop-ups stay near the infield, kept center-heavy |
| HR | ~65 / 25 / 10 | KBO 2010-26 pulled vs oppo HR ~5.7:1 ([yagoonara](https://www.yagoonara.com/probability/batted-ball-direction-average)); Retrosheet HR ~75/10/15 by zone |

KBO 2025 text-broadcast direction overall: pull 49.0 / center 19.7 / oppo 31.3 ([yagoonara league trends](https://www.yagoonara.com/wiki/batted-ball/league-trends)). Retrosheet data: "The information used here was obtained free of charge from and is copyrighted by Retrosheet."

## What changed
- `46c_bip_phys.js bpDraw`: the spray angle still comes from the one existing normal draw `n()` (no new draws; the old |s|>44 redraw loop, which only ran on the physics side stream, is gone because the mapping never leaves ±44). The draw plus the old power/pull-trait shift (same coefficients, in sd units) goes through `bpPhi` and the per-type inverse CDF `SPRAY_W`. Righties pull to the 3B-SS side, lefties to 1B-2B (mirror via `bipSide`).
- Inside each third the bins are tilted with measured per-bin hit and extra-base rates (fielders stay at their unshifted default spots; alignment is the game-plan agent's area) so BABIP, 2B and 3B stay level.
- HR / wall ball (`bpHRBall`, `bpWallBall`): zone still from the main-stream pick (parkHRDir 60/28/12, park factors unchanged); inside the zone the angle leans to the pull side (`bpZoneA`), and the fielder follows the angle (`bpOFAt`).
- One direction truth for the screen: `21_cast.js cEngPt` is the only engine-metre -> screen conversion (x flip); `cContactPlan` puts recorded outfield outs and pop-ups where the engine caught them (r[20] x,y) and keeps the engine's outfielder on hits. Infield grounders/liners (`cIfOnLine`) go along the engine line to where the screen infielder meets it; the screen fielders stand at `cAlign` spots that differ from the engine's `BP_POS` (e.g. screen 3B ~46 deg, engine 33 deg), so when the line is farther than he can move sideways (GB 7.5 m, liner 3 m) it turns toward him just enough (an out: the fielder in the text is the one who gets there). Syncing the screen and engine starting spots is audit item 5 (alignment), left to the game-plan work. The catcher pop-up is drawn in front of home (engine catches fair pop-ups in front; old records fall back to a fixed-hash spot in front).
- Text (`42_commentary.js hitShape`): singles fielded by an outfielder are named from the angle (`좌전/중전/우전`, `3유간을 빠지는`, `1·2루간을 꿰뚫는`); extra-base hits name the outfield side from the angle. Old records without r[19]/r[20] keep the existing fixed-hash wording.

## Measurements
`node tools/measure-bip-dir-1206.cjs <seed>` (one regular season, 1군, seeds 11/22/33, 715 games each).

| stat | 11 before / after | 22 before / after | 33 before / after | mean before | mean after | change |
|---|---|---|---|---|---|---|
| AVG | 0.271 / 0.272 | 0.273 / 0.273 | 0.269 / 0.27 | 0.271 | 0.272 | 0.2% |
| OBP | 0.341 / 0.343 | 0.344 / 0.343 | 0.341 / 0.342 | 0.342 | 0.343 | 0.2% |
| SLG | 0.427 / 0.424 | 0.411 / 0.412 | 0.404 / 0.408 | 0.414 | 0.415 | 0.2% |
| BABIP | 0.314 / 0.317 | 0.323 / 0.323 | 0.319 / 0.319 | 0.319 | 0.320 | 0.3% |
| H/G | 9.42 / 9.48 | 9.58 / 9.61 | 9.46 / 9.43 | 9.487 | 9.507 | 0.2% |
| 1B/G | 6.39 / 6.52 | 6.75 / 6.71 | 6.78 / 6.71 | 6.640 | 6.647 | 0.1% |
| 2B/G | 1.735 / 1.719 | 1.776 / 1.855 | 1.626 / 1.627 | 1.712 | 1.734 | 1.2% |
| 3B/G | 0.16 / 0.136 | 0.093 / 0.089 | 0.042 / 0.076 | 0.098 | 0.100 | 2.0% |
| HR/G | 1.134 / 1.109 | 0.961 / 0.955 | 1.008 / 1.017 | 1.034 | 1.027 | -0.7% |
| R/G | 4.88 / 4.88 | 4.86 / 4.81 | 4.7 / 4.66 | 4.813 | 4.783 | -0.6% |
| DP/G | 0.699 / 0.733 | 0.725 / 0.738 | 0.745 / 0.743 | 0.723 | 0.738 | 2.1% |
| SF/G | 0.298 / 0.285 | 0.295 / 0.316 | 0.29 / 0.299 | 0.294 | 0.300 | 1.9% |

| type / batter | before pull / center / oppo % | after pull / center / oppo % |
|---|---|---|
| GB R | 34.2 / 49.4 / 16.4 (n 26431) | 57.1 / 28.7 / 14.1 (n 26258) |
| GB L | 34.1 / 49.0 / 16.9 (n 21199) | 56.7 / 28.6 / 14.7 (n 21885) |
| LD R | 27.4 / 50.3 / 22.3 (n 14034) | 38.2 / 37.2 / 24.5 (n 13915) |
| LD L | 28.1 / 50.4 / 21.5 (n 11074) | 39.5 / 35.5 / 25.0 (n 11432) |
| FB R | 20.9 / 53.9 / 25.2 (n 16519) | 31.3 / 39.6 / 29.1 (n 15914) |
| FB L | 21.4 / 53.9 / 24.7 (n 13048) | 31.1 / 40.4 / 28.4 (n 13029) |
| PU R | 23.1 / 51.4 / 25.5 (n 6206) | 31.7 / 43.4 / 24.9 (n 5969) |
| PU L | 23.3 / 50.8 / 25.9 (n 4802) | 32.3 / 43.6 / 24.1 (n 5015) |
| HR R | 55.1 / 33.2 / 11.7 (n 2510) | 65.8 / 25.5 / 8.7 (n 2436) |
| HR L | 55.9 / 33.0 / 11.1 (n 1929) | 64.0 / 27.0 / 8.9 (n 1971) |
| all BIP | 28.3 / 50.9 / 20.8 | 43.9 / 34.7 / 21.4 |

GB first fielder 3B+SS : 1B+2B  before R {"left":9663,"right":5909} L {"left":4861,"right":7760} | after R {"left":12614,"right":4638} L {"left":3955,"right":10309}
catcher pop-ups in front of home: before 138/138 137/137 152/152 after 156/156 153/153 152/152

Before = engine-1201 HEAD, after = this branch. All outcome rates within about 2% (3B/G is tiny and seed-noisy; DP/G +2.1% from more grounders at the infielders). Direction now matches the targets; the audit's 50% center concentration is gone. HR direction comes from the zone pick (park weights unchanged) plus the pull lean inside the zone.

Isolated draws (MICRO=20000, seed 11, same batters/fielders): BIP hit rate .3159 before, .3162 after; GB .259 -> .257, LD .691 -> .686, FB .198 -> .198.


## same-output
The committed baseline was already stale on engine-1201 HEAD (seed 11 differed at foundingDraft, seeds 22/33 at newGame with the unmodified engine), so the check compared the two engines directly (`BASE_ENGINE=<engine-1201 build>`). newGame, foundingDraft and setup hashes and RNG call counts are identical; the first difference is at "opening" (pre-season/exhibition games), where batted balls are simulated. The engine diff is only inside 46c_bip_phys.js side streams (bpDraw spray, bpHRBall / bpWallBall angle and fielder), so no R() call is added or removed in code. Main call counts at "opening" differ (11: 1671472 -> 1671788, 22: 1638933 -> 1639095, 33: 1668564 -> 1668644) only because different batted balls lead to different downstream plays (runner decisions, pitching changes). Every changed stat follows from direction. Baseline rewritten with `--write` (quick).

## Checks
check-static OK; foreign-market-baseline exit 0 (world unchanged); ONLY 12-06k 4/4, 11-09b 20/20, 타구 25/25, 경기해설검수 6/6, 3D 8/8, 물리 5/5, 중계 30/30; check-layout 5 sizes pass; check-cast-fielding (GAMES=20) pass.

## 12-07b play-by-play beats (second commit)
`pcPlayBeats` (42_commentary.js) builds the live call from the record only: the last pitch type (r[15]) and contact quality from exit velocity (r[20][0]: >=155 배트 중심, <=100 빗맞은, <=115 배트 끝), then the batter, the flight against the recorded fielder's start (over his head / in front / gap / line), and the wall height `wallAt(stadDim(home), angle)` when r[20][7] is OFFWALL. After that come the result and the fielder with his throw. `pcThrowPlan` relays when the pick-up point is more than BP.relay m from the base, which is the engine's rule, and 3D uses the same call for relay vs direct. Last is the runner margin r[20][11] (>= -0.5 s reads as 슬라이딩).

Grounders get backhand, charge or dive from the angle vs the fielder's start, and close outs come from the throw margin. The DP path comes from pcDpPat. HR distance and landing area come from r[20]. K and BB read the last pitch.

A beat is dropped when its data is missing; a play with no physics record keeps the old lines. Pools go through pcVoice (display hash, no RNG), so consecutive plays of one kind never get the same pool line. Lines stay within 120 characters; the optional contact and distance beats are dropped first. Tests: ONLY="12-07b".
