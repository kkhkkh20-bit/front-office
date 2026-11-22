# Explain FA compensation grades

Base: main `371ce701`. Branch: `codex/fa-grade-reason-1122`.

The FA list showed a letter without explaining why a higher-paid player could have a lower compensation grade. Every live-market grade chip now shows a short reason (`첫 FA`, `재FA`, age/third-FA exception). Clicking or tapping the chip opens the saved rank or applicable repeat-FA rule, plus the recorded previous FA year and whether it predates the founding season. Old saves without rank evidence explicitly say the basis was not preserved; the UI does not reconstruct ranks after players have entered free agency.

This changes display only. Grade assignment, compensation, asking prices, AI rules, loading order and save fields are unchanged. The specific screenshot player's FA history was not available, so this PR does not claim that his stored B grade has been independently validated.

## Files

- `src/ui/contracts/06_fa.js`: pure reason/chip helpers and three market list/card renderers.
- `index.html`: generated build.
- `tools/check-fa-grade-reason-1122.cjs`: real-browser regression and unchanged-grade comparison.
- `.github/workflows/fa-grade-reason-1122.yml`: focused build/static/migration and PC/mobile browser checks.

## Validation

- Before: both viewports reproduced missing reason controls; existing engine classified the controlled players B/A/B.
- After: PC 1366 and phone 390 browser assertions cover repeated/first FA, recorded ranks, old saves, age/third-FA/C carryover, filters, explanation click isolation, save/RNG purity and overflow. All 20 assertions passed locally.
- Both builds and static check passed (9,108 declarations); existing `11-09b` migration checks passed 4/4.
- Engine/core/modules diff is empty. Engine artifact SHA256 equals pristine main: `2a3f0318a3658add2ba672397d871fe9f74122e133aae55a73dbbc7be00a7bcd`.
- QUICK/full `tools/check.sh` and a new long-season simulation were not run for this UI-only change. GitHub results are reported separately; pending checks are not passes.

## Initial-history investigation

A full, unmodified main-world generation with seed 1122 produced age-28 players with `faN=1`, `lastFA=2022`, and one remaining contract year. Their generated season/timeline records began in 2023 and contained no FA contract entry. Thus a first-played-season B grade with no visible FA history is reproducible independently of the screenshot. This is evidence of a disconnected initial-history/display path, not proof about the screenshot player or validation of the generated contract date. Initial contract chronology remains a separate engine issue to assess; this display-only patch does not rewrite it.

## Remaining limits

Legacy saves can lack the rank snapshot. No historical ranking is invented. The screenshot player's actual FA count/ranks still require his save data. This branch overlaps the separate name-search-removal PR in the same renderer; integration must preserve both changes.

No main merge or production deployment performed.
