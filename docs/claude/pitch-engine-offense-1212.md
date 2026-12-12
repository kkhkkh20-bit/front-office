# Pitch engine: league offense vs the real league (12-12)

Measurement only. `src/engine/matches/46e_pitch_engine.js` is not changed (another branch is editing velocity).
Base: origin/main e3395b848. Harness: `tools/measure-pe-offense-1212.cjs` (wraps `tools/pitch-engine-calib.cjs`, adds ERA from pitcher box rows).
Runs: seeds 11/22/33, one regular season each, user club 6, 1군 regular-season games only (2,145 games per mode).

## Table

Real league = KBO official team totals (koreabaseball.com Record/Team, regular season), 2024+2025+2026 pooled (2,160 games).
Per season: 2024 OPS .772 ERA 4.91 · 2025 OPS .727 ERA 4.31 · 2026 OPS .751 ERA 4.66.

| stat | engine off | engine on | real (3 seasons) | on − real |
|---|---|---|---|---|
| AVG | .282 | .283 | .269 | +.014 |
| OBP | .354 | .355 | .346 | +.009 |
| SLG | .428 | .429 | .404 | +.025 |
| OPS | .782 | .784 | .750 | +.034 |
| ERA | 4.93 | 5.01 | 4.63 | +0.38 |
| R/G (per team) | 5.30 | 5.38 | 5.06 | +0.32 |
| K% | 19.9 | 19.8 | 19.4 | +0.4 |
| BB% | 9.1 | 9.0 | 9.2 | −0.2 |
| HBP% | 1.22 | 1.24 | 1.43 | −0.19 |
| HR% (HR/PA) | 2.53 | 2.59 | 2.35 | +0.24 |
| HR/G (per team) | 1.01 | 1.04 | 0.93 | +0.11 |
| BABIP | .335 | .336 | .318 | +.018 |
| P/PA | 4.01 | 3.98 | 3.90 | +0.08 |

Seed spread (one season): engine on OPS .781 / .790 / .781, ERA 4.93 / 5.16 / 4.95. The owner's 720-game run (.792 / 5.11) matches seed 22; one season moves about ±.005 OPS and ±0.2 ERA.

## Findings

1. **The engine itself adds little.** On − off: OPS +.002, ERA +0.08, R/G +0.08, HR% +0.06, BABIP +.001. All within the seed spread.
   - Experiment: engine on with contact-quality BABIP off (`PESET cq.bab=0`): OPS .780, ERA 4.91, R/G 5.27, the same as off.
   - With both contact-quality effects off (`bab=0, hr=0`): .782 / 4.97.
   - So the small extra offense comes from the contact-quality BABIP shift (`PE_BAB`, cq.bab .06). It has mean 0 per PA on BABIP, but the re-resolved balls in play gain slightly in runs. The HR% bump comes from cq.hr: hitter's-count HR/BIP is 4.44% with the engine on vs 3.80% off.
2. **The real gap is in the base engine, at the ball-in-play stage.**
   - Count stages match the real league: K% and BB% are within 0.5 pp, and the engine's anchor solve hits its targets.
   - Diagnostic, one season, engine off (`bipResolve` wrapped):

     | | value |
     |---|---|
     | Mean BABIP target handed to `bipResolve` (`LGP.babip` .312 + ratings, coaching, analysts) | **.319** |
     | Realized hit share of those balls | **.335** |
     | XBH per BIP | .065 |

   - The target is already the real .318. The physics resolution (`46c_bip_phys.js`: launch/EV from the target, fielder reach, catch chances) turns it into +.016 BABIP.
   - That accounts for nearly all of AVG +.014, OBP +.009 and most of the run gap. Back-of-envelope: ~0.70 BIP/PA × .016 = +.011 hits/PA, ×0.75 runs ≈ +0.33 R/G, which is the R/G gap.
   - The Nov-24 physics calibration (docs/plans/2026-11-24-bip-physics.md) had BABIP .315–.318. Changes to the fielding path since then are candidates for the drift; this was not bisected:
     - slow grounders 11-26
     - infield sensitivity 12-07
     - tactics board / manager default positioning in every game 12-11 (21f4dc71)
     - defense rules 12-11
3. **HR is a second, smaller gap.** HR% is 2.53 (off) and 2.59 (on) vs 2.35 real, worth about +.008 SLG.
4. Minor items:
   - HBP 1.22% vs 1.43% real.
   - P/PA 3.98 vs 3.90 real. The engine already lowered it from 4.01.

## Proposals

| # | Change | Values | Expected effect (both engines unless noted) |
|---|---|---|---|
| A (recommended) | Calibrate the BIP physics so the realized hit share equals the target BABIP | Either a single calibration offset on the `bab` passed into `bipResolve` (about −.016, `06_game.js` `fin()`), or retune catch reach (`BP.reIF/reOF/vIF/vOF`) / `BP.evBab` until hit share ≈ target on a 3-seed run | BABIP .335→~.319, AVG −.013, OBP −.010, SLG −.015, OPS ≈ −.025, R/G −0.3, ERA −0.3 (→ ~4.7). Keeps every rating effect. The offset is the smaller and safer change; retuning reach also fixes the drift at its source but needs the fielding tests rechecked. |
| B | Trim the home-run band | `BP.hrK` .97 → ~.90 (or `LGP.hr` .024 → .0225) | HR% 2.53→~2.36, HR/G −0.07, SLG −.008, OPS −.008, R/G −0.08 |
| C (engine on only, optional) | Halve the contact-quality BABIP and HR shifts | `PE.cq.bab` .06 → .03, `PE.cq.hr` 1.0 → .5 (in 46e; only after the velocity branch lands) | Removes most of the on−off gap (OPS −.002, ERA −0.05). Keeps the count-quality texture. |

- A + B together are expected to give OPS ≈ .750 and ERA ≈ 4.6, the 3-season real level, for both engine modes.
- A and B both change pre-season sims, so the new-game world would change. Per CLAUDE.md, gate them off while `WORLD_BUILD`, or accept a new-world baseline and rewrite `tools/data/same-output-baseline.json`.
- After any change, rerun this table (3 seeds) and the BIP diagnostic.

## Reproduce

```
bash build.sh --engine-out dist/engine.js
node tools/measure-pe-offense-1212.cjs 3 11                 # off vs on table (about 10 min)
MODE=on PESET='{"cq":{"c":[0,-0.10,-0.30,0.12,0,-0.20,0.25,0.12,-0.10,0.35,0.25,0.05],"o":-0.35,"heart":0.45,"fb":0.05,"br":-0.05,"bab":0,"hr":1.0}}' node tools/measure-pe-offense-1212.cjs 3 11
```

The BIP diagnostic wrapped `bipResolve` in the same harness to sum the `babip` argument and the hit outcomes. In engine-on mode, balls re-resolved on the side stream are counted twice, so use the engine-off column.
