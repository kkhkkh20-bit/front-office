# Independent PR #277: starter runs criterion

The candidate preserves original head `1907372dc694227800a00ecfe998722d31e45b61`, current main `bba127726572279226d8ed02c1d9ca22ed50ed80` and reviewed shared test baseline `4319290e` through normal ancestry. The original runtime scope is solely the starter's existing three removal conditions: use responsible runs `x.r`, rather than reconstructed earned runs `x.er`. The original patch-note entry is retained alongside every current-main entry. No other pending feature source is imported.

The existing 95-pitch manager policy, inning boundaries, bullpen logic, thresholds, coefficients, module order and save fields are unchanged. Responsible runs already exist in each game box; this adds no migration. The engine's direct main-R call count is unchanged, 17→17.

## Necessary prehistory compatibility

[CLAUDE.md](../../../CLAUDE.md) requires: “New-game world must stay identical to main: gate new behavior off during buildWorld if it touches pre-season sims.” Therefore only `WORLD_BUILD>0` retains ER; live user/AI/futures games use actual runs, including when manager directions are OFF. A permanent frozen-game regression compares prehistory mode with an independent legacy engine while separately proving that the live rule remains active.

A full new-game/founding fixture uses seed 7 and fixed Date.now=1795003200000. An initial lite-world comparison was identical because it ran no prehistory games; it was not treated as a reproduced regression. The actual full construction exposed the unguarded original's compatibility problem:

| Full construction | JSON SHA256 prefix | Main RNG calls | Final RNG state | Starter changes |
| --- | --- | ---: | ---: | ---: |
| Current main ER | 34bba13ea2dc | 1,537,847 | -1626663254 | 1440 |
| Original ungated RA | 1791e37bd35d | 1,504,158 | 547804221 | 1436 |
| Guarded RA | 34bba13ea2dc | 1,537,847 | -1626663254 | 1440 |

The final guarded JSON matches main byte-for-byte (3,554,362 bytes), not merely by hash. The first differing starter-change entry in the ungated run was index 50: prehistory mode was active and a 70-pitch, 3RA/1ER, 18-batter starter was pulled earlier. No fixture seed or engine balance parameter was adjusted to obtain the result.

## Independent live-game controls and preserved goldens

The direction-OFF normal control starts both engines from the identical frozen main `ma903Fresh` state, then runs a real game with detailed pitch records. It compares the complete game and player/world state (1,482,525 serialized bytes), all 682 main-R values in order, call count and final RNG state. All are identical to the isolated legacy-ER engine. The existing ma903 hash/RNG assertion remains unchanged.

With an actual 3RA/2ER error sequence, the approved hook pulls at 77 pitches/18 batters/12 outs; legacy ER waits until 99 pitches/24 batters/18 outs. With 6RA/5ER, the existing first-inning eligibility boundary is 9 batters/3 outs: RA pulls at 38 pitches, legacy waits until 78 pitches/18 batters. This test preserves that existing boundary and does not introduce a mid-inning feature. Suppressing earned-run reconstruction changes recorded ER but preserves physical play, pitcher boxes excluding ER, scores, decisions, relevant play-by-play, main RNG state and draws. Both scenarios also compare the WORLD_BUILD phase with the independent legacy control.

Two affected live-game snapshots were updated only after exact counterfactual proof; their original values remain enforced by legacy controls:

| Snapshot | Retained legacy | Approved RA |
| --- | --- | --- |
| Error-game physical hash | 3238603945 | 3355638915 |
| Error-game main draws | 352 | 354 |
| Second error-sequence hash/draws | 1058284101 / 348 | unchanged |
| Futures box/rotation hash | 1329720789 | 2710920388 |
| Futures RNG state/draws | 191801894 / 1121 | 1286378543 / 934 |

The futures trace proves the actual cause: the same starter (id356) is pulled at 53 pitches, 4RA/2ER, 14 batters/6 outs before main draw473; legacy waits until 63 pitches, 17 batters/9 outs. An instrumented current control reproduces the uninstrumented current hash/RNG exactly. Both the historical snapshot and the new snapshot remain tested; no assertion is skipped or threshold weakened.

## Receipts

- Original ER main reproducer: the new live-rule test fails; the 3RA/2ER starter remains to 99 pitches instead of the approved earlier pull.
- Build twice and static: PASS, 9116 declarations.
- Six precise normal/earned/futures/new-control scenarios: 6/6 PASS on both Node v24.22.1 and v20.20.2, including the final prehistory-mode regression.
- Permanent normal/full-RNG and live/prehistory/ER-only regressions: 2/2 PASS on final test code.
- Original cancelled-run posting failure case plus mandatory 11-09b migrations: 5/5 PASS, without editing the posting fixture.
- Full current unit suite: 154/154 PASS, 0 skips, Node24 with a dedicated temporary tmpfs directory cleaned on exit.
- `STRICT=1 SEED=19 TEAM=6 node tools/check-sim.js 2029`: PASS, exit0, through 2029-01-01 in 636 seconds, exactly one run. Production source remained frozen throughout.
- All existing 3385 named tests and helper definitions remain; two focused regressions are added. No test group is removed.

Original CI run44532902329 failed rules9 on the posting eligibility fixture. Its other 15 rules and browser jobs were cancelled and are not called passes here. Fresh complete CI remains root-owned; this receipt does not claim it has run.

Raw before/after worlds (one compressed canonical state), measurements and commands are in `/workspace/work/starter-runs-independent-1123/`. Engine SHA256: `5981d5a15c0845c647c52436971f6a6854903b64142256af9dfe7c3578502396`. No remote write, ready transition, main merge or deployment was performed.
