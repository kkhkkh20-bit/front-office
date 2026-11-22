# Training audit trade fixture

Base: `7b161a94`. Scope: test setup only; no product source, modules, save fields, generated index, trade threshold, parity rule or engine RNG change.

CI browser2 job `137227884929` passed #12/#13, then the real #14 proposal was correctly refused: offered 113.3, required 116.2, with medical risk, repeat-trade and core-player margins. The original audit cleared injury history and current injury days but retained inherited `inj`, residual effects and ligament history. Those affect `medTradeF` in the actual valuation. Changing ratings alone does not establish an acceptable offer in an arbitrary generated world.

The exact CI world/seed was not recorded, so its precise original failure cannot be replayed locally. One natural-world original replay and the original seeded 11010 replay both passed; neither is represented as RED. Seed 11010 was selected before the first seeded replay, reusing the convention in `check-audit-promises.cjs`, rather than selected from passing results. The additional bank 1/4294967295 was declared before those executions. All three fixed audit runs passed without retries.

## Independent mechanism control

Use the saved, actual original seed-11010 second-trade state. Give both actors neutral clinical inputs; set the incoming actor to the same 65 rating/70 potential as the outgoing actor, retaining the real roster, strategy, repeated-trade and core-player context. The healthy control accepts a real proposal. Restore the identical state and change only incoming `inj` from .14 to .45; the real proposal refuses with the same medical/repeat/core/fit explanation class as CI:

| Control | medical factor | Incoming value | Outgoing value | Required margin | Gain | Actual result |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Healthy | 1 | 106.651 | 53.374 | 26.426 | 53.277 | accepted |
| Risky | .7 | 74.656 | 53.374 | 26.426 | 21.282 | refused |

This is a controlled mechanism reproduction, not the unavailable exact CI world. Medical risk discounts price; it is not treated as an unconditional eligibility ban. No submission result was stubbed and neither scenario retried an offer.

An independent frozen-world replay of the complete original audit with current versus parent-795 `36_relations.js` produced identical full `evalTrade` objects and accepted results for both trades. `EVH.mpick.pick` was invoked zero times. Trade valuation/rules/movement/training source and the original audit are unchanged between those heads. The failed offer returns before the movement hook that removes `G.trnI`; there is no evidence of a training or manager-request regression.

## Change and validation

The fixture now explicitly creates healthy actors and checks `medTradeF===1`. A declared reproducible seed replaces the unrecorded random world. Real `evalTrade`, `cashFor` with the unchanged cash cap, spendable funds, eligibility, owner/cap approval and `proposeTrade` remain active. Offers outside the legal cash cap still fail. Both normal trades happened at zero cash in the declared bank; explicit funds prevent incidental budget failures, rather than overriding approval.

Added real underpriced and foreign-player refusal controls preserve ownership and the outgoing training instruction. Every original assertion remains: actual round trip, 45-day interval, acquisition stamp advancement, cleared outgoing instruction, AI policy away from the club, automatic policy after return, and all #12–#19/additional boundary assertions. `git diff --check` passed.

Commands (Node v24.22.1):

```sh
node tools/check-audit-training.cjs
TRAINING_AUDIT_SEED=1 node tools/check-audit-training.cjs
TRAINING_AUDIT_SEED=4294967295 node tools/check-audit-training.cjs
node /workspace/work/training-trade-fixture-1122/frozen-control.cjs
node /workspace/work/training-trade-fixture-1122/medical-control.cjs
```

Raw original/fixed output, observation-only wrappers, frozen states and controls are retained in `/workspace/work/training-trade-fixture-1122/`. Compact numerical receipt is committed alongside this report. This scoped validation does not claim full CI, QUICK, long-season or Node20 completion; root owns combined CI. No full simulation was duplicated for this test-only change.
