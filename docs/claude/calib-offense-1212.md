# League offense calibration 12-12 (intended balance change)

Goal (docs/claude/pitch-engine-offense-1212.md): 3-seed mean, engine off: OPS .745-.760, ERA 4.5-4.8, BABIP .315-.322, HR/G ~.93, K%/BB%/P/PA near KBO.

## Cause (bisect, engine off, gap = BIP hit share - target babip, 2-3 seeds)
| commit | gap |
|---|---|
| 1ca7c8181 / 1fd3ff2d4 / 664cbe4d6 | .000-.001 |
| 8f5a47b97 Infield fielding sensitivity (12-07) | .0065 |
| 73c1e4219 deploy-1207b game plan merge (situational alignments for every club) | .017 (alignment off: .0083) |
| 7bf722993 | .016 |
| main 33495467f | .012 |

- 8f5a47b97 cut infield per-point gains to a fifth and moved reIF .42 -> .46 to compensate for a below-norm average infielder.
  League starters average dR +2.09, armRel +2.41, gl +2.59 over norm, so the net effect was slower infield conversion.
- 73c1e4219 added tacAlign/fs.align situational alignments for every club (+~.009 hit share).
- By type, GB hit rate went .252-.261 -> .284-.285 (main driver); LD +.01.
- Tried on main (2 seeds):
  - reIF .42 and xfer .45: no effect.
  - ev0 38.6/38.2: weak (BABIP .326/.328), because target babip only enters physics through exit velocity.
  - vIF 4.8: GB hit rate .270.

## Change (src/engine/matches/46c_bip_phys.js, value-only; no R() call added/removed)
- `BP.vIF` 4.55 -> 5.0: infield base speed. GB hit rate .285 -> ~.255; per-rating sensitivities untouched.
- `BP.hrK` .97 -> .92: HR/G toward KBO .93.
- Physics is still off during world build (unchanged rule). Same-output baselines are rewritten: world-build stages (newGame/foundingDraft/setup) are identical, and the first difference is at "opening".
- Candidates checked (3 seeds, hrK .88):
  - vIF 5.1: BABIP .319, OPS .747, ERA 4.47.
  - vIF 5.3: BABIP .314, OPS .740, ERA 4.39.
  - Chose vIF 5.0 + hrK .92 to keep ERA inside 4.5-4.8.

## Before / after (tools/measure-pe-offense-1212.cjs, seeds 11/22/33, full season each)
| stat | before off | before on | after off | after on | KBO 2024-26 |
|---|---|---|---|---|---|
| K% | 20.0 | 19.7 | 19.8 | 20.1 | 19.4 |
| BB% | 9.0 | 9.2 | 9.2 | 9.2 | 9.2 |
| HBP% | 1.22 | 1.24 | 1.24 | 1.20 | 1.43 |
| HR% | 2.58 | 2.46 | 2.45 | 2.37 | 2.35 |
| BABIP | .333 | .334 | .321 | .322 | .318 |
| AVG | .280 | .281 | .271 | .270 | .269 |
| OBP | .352 | .354 | .345 | .344 | .346 |
| SLG | .427 | .425 | .412 | .411 | .404 |
| OPS | .779 | .779 | .757 | .755 | .750 |
| R/G | 5.34 | 5.26 | 4.97 | 4.95 | 5.06 |
| ERA | 4.98 | 4.92 | 4.59 | 4.58 | 4.63 |
| HR/G (per team) | 1.03 | 0.98 | 0.97 | 0.94 | 0.93 |
| P/PA | 4.01 | 3.97 | 4.02 | 3.98 | 3.90 |

KBO by season: OPS .772/.727/.751, ERA 4.91/4.31/4.66 (2024/2025/2026; koreabaseball.com team records).

Per seed after, engine off (OPS / ERA / BABIP / HR/G):
| seed | OPS | ERA | BABIP | HR/G |
|---|---|---|---|---|
| 11 | .756 | 4.53 | .318 | .99 |
| 22 | .769 | 4.76 | .326 | .97 |
| 33 | .745 | 4.48 | .319 | .96 |

## Checks (worktree on this branch)
- build + check-static: OK.
- ONLY="투구 엔진": 7/7.
- ONLY="12-11": 117/117.
- ONLY="11-09b": 26/26.
- ONLY="수비": 69/73. These 4 fail identically on main 33495467f, so they pre-exist and are not caused by this change:
  - #961 GOLDEN
  - 12-05 수비 중시 감독 낯선 자리
  - 수비 1207 아웃 기여 1.6
  - 12-06g2 내야 전진 0
- check-same-output: quick and FULL baselines rewritten, then verified PASS.
