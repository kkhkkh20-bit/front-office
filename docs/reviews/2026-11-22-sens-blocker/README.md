# SENS2 blocker: causal receipt, no gate change

Investigated head `795103faf9d310c059703d394cbacbdd5aaded96` on `codex/sens-causal-diagnosis-1122`. No production source, original driver, coefficient, threshold, seed, sample size, workflow, or generated HTML is changed. This is a diagnostic report, **not a passing release receipt**.

## Exact original failure

`node tools/check-sens.js` ran once, unchanged, at its default4800 games per arm in worlds7/11, native Node24.22.1, and exited1:

- stf+10: K/9 **+0.982033**, requirement≥1.
- ctl+10: HR/9 **−0.134617**, requirement≤−0.15.

The complete original eight-attribute driver and all its criteria ran. Root independently confirmed the same failure already existed on467;795 has the same engine bytes. Driver SHA256 is `2f38c4ac84281cfac109ee852d5a9027341c100469d7d55490615b247c55cf48`; current engine `b7c16310b068a2f66967a283d19b52077527479930d7fc1b99c0a94ba84eeaf4`; main ae56 engine `2a3f0318a3658add2ba672397d871fe9f74122e133aae55a73dbbc7be00a7bcd`. Main and795 driver source is identical.

## Frozen-input causal controls

The diagnostic extracts the unchanged setup/run body and records each game's original RNG start/end, IP/K/HR, starter, score, and all19 original aggregate metrics. Only baseline/stf/ctl are replayed for controls. No alternate world or seed is searched.

Both current generated worlds were saved before the baseline arm. Main ae56 and a current-engine control replacing only `ra=...x.r` with `ra=x.er` replay **those same complete saved G values**, not separately generated worlds. Their recorded per-game tuples and all19 metrics are exactly equal across both worlds and all4800 games per arm.

| Engine/control | stf K/9 change | ctl HR/9 change |
| --- | ---: | ---: |
| Current795, continuous original schedule | +0.982033 | −0.134617 |
| Main ae56 on frozen current G | +0.978518 | −0.140119 |
| Current with only historical x.er hook | +0.978518 | −0.140119 |

Thus #277 explains the changed random paths/estimates, but **both engines miss these declared minimums**. This differs from the earlier stale checksum failures: an approved hook change does not justify rewriting statistical acceptance criteria.

Game initial seed remains12345; world seeds remain7/11. For worlds7/11, full saved-G SHA256 is respectively `b51670c00c639e0c9a090d268929f741a2fc1a9fa5e72934d7060450f1fbd2ff` / `30b4dd892f1f32ced50a2a971331510b999ab5a5b0af972b4fd975d19edc9278`. Without only `amBootMs` timing: `03394ebba272a9c5901de0569f3526aef7734ae3267364d40c82951c6d36d94e` / `1a406a1e4672b556a52ffb5c244dadcff81cfc499d82475f7af0e6fbd977bcb8`.

This proves a **fixed-G runtime comparison**. It does not claim all historical/main/newly generated worlds are interchangeable. The two worlds remain fixed experimental contexts, not a sample sufficient to establish a universal balance policy. The driver repeats one starter per world (353/581); no claim is made that this alone is an invalid setup.

## Perturbation and uncertainty audit

The +10 cap is not the cause. All28 target-club pitchers in world7 and all26 in world11 receive stf and ctl increases of10 (within floating round-off); zero are clipped, reduced, or missing either value. Per-pitcher before/after/delta data is retained in `receipt.json`.

| Schedule, fixed4800×2 | stf K/9 estimate [95% MC interval] | ctl HR/9 estimate [95% MC interval] |
| --- | --- | --- |
| Original continuous,795 | +0.9820 [0.9225,1.0416] | −0.1346 [−0.1631,−0.1061] |
| Original continuous,main/x.er | +0.9785 [0.9027,1.0543] | −0.1401 [−0.1621,−0.1181] |
| Diagnostic match pairing,795 | +0.9703 [0.9248,1.0157] | −0.1532 [−0.1758,−0.1306] |

Intervals describe conditional Monte Carlo uncertainty, **not a new pass rule**. Both worlds and arms share seed12345, so world errors are not assumed independent. The joint ratio influence contribution is `sign*9*(count−rate*IP)/(2*totalIP_arm_world)` (count=K or HR). Contributions across all worlds/arms are clustered by their original Mulberry draw index in100,000-draw blocks;38 clusters use Student-t≈2.026. The odd generator increment is inverted to recover draw indices from the recorded states; continuous-stream and paired-start identities are asserted. All games are retained. Sensitivity at50,000/200,000 draws per block gives the same conclusion: every interval still crosses its unchanged cutoff. Supplementary Bartlett/Newey-West lag18 aligned-game estimates are also retained in the receipt, with their conditional-world approximation clearly separate.

The diagnostic pairing reuses the original baseline's actual per-game starting RNG states; it introduces no lucky seeds and preserves the baseline. It raises K/9 arm/control correlation from approximately0.01 to0.49 and reduces its RNG-block MC standard error from0.02938 to0.02241. K/9 still fails. HR/9 SE changes from0.01407 to0.01115, and its interval still crosses the cutoff. Therefore pairing is **not justified as a GREEN-producing correction**. No paired-design or sample-size change is applied to check-sens.js.

No causal source/test defect has been established: perturbations are correct, the original failure reproduces, main and the isolated legacy hook agree, and the observed means cannot distinguish the stated minimums from sampling uncertainty at95%. Prior36-game repeat/restore controls also found no state leakage; this report does not promote that limited pilot into a universal proof.

## Review options

**Recommended now:** retain the original gate and report the precise blocker. Seek an explicit balance/specification decision about whether these strict minima are normative across the fixed contexts. A separate reviewed balance change would need its own justification; none is silently made here. Main already failing does not permit a waiver.

If statistical disambiguation is required first, define a bounded targeted precision study in advance, retain the original control prefix/frozen data/seed bank/thresholds, and stop at that predeclared sample. Do not increase N, replace the roster/rotation, select seeds, or adopt pairing merely until green. No further full runs are ongoing. Proposed larger precision probes were interrupted and no result from them is used.

## Evidence and reproduction

Evidence directory: `/workspace/work/sens-causal-diagnosis-1122/`: `exact-current-red.log`, `current-4800-both.json`, main/old-hook world7/11 JSON, `statistics.json`, `main-statistics.json`, and `rating-cap-analysis.json`. The raw G fixtures include timing; their exact hashes above identify the actual shared data.

`tools/audit-sens-causal-1122.cjs` is opt-in only, fixed to the original4800 sample and original world seeds, and keeps diagnostics separate from the original gate. The actual study used its equivalent workspace runner. Reproduction commands (do not rerun during active CI without a defined need):

```sh
SENS_CAUSAL_OUT=/tmp/sens-study node tools/audit-sens-causal-1122.cjs --run current 4800 both
SENS_CAUSAL_OUT=/tmp/sens-study SENS_WORLDS=7 node tools/audit-sens-causal-1122.cjs --run main 4800 continuous
SENS_CAUSAL_OUT=/tmp/sens-study SENS_WORLDS=7 node tools/audit-sens-causal-1122.cjs --run old-hook 4800 continuous
# Repeat the two controls for SENS_WORLDS=11, keeping the same frozen files.
node tools/analyze-sens-causal-1122.cjs /tmp/sens-study
```

Historical main replay requires the ae56 ancestor or `SENS_MAIN_ENGINE` pointing to its exact extracted engine. No remote writes, engine tuning, source assertions, failure skips, or gate waivers were performed.
