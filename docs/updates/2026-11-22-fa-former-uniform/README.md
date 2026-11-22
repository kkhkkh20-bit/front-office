# FA portraits retain the former club uniform

Base: main `cabbf1fbaa8bba8875e1a8ece758f3ef7c9af7bd`.
Branch: `codex/fa-former-uniform-1122`.

Unsigned domestic FA players were falling back to the illustrated face because the real-photo renderer required a current team. The renderer now uses a shallow drawing-only copy with `team = faFrom` when the player is in the current FA pool and the former club has a supported uniform sheet. The player's actual affiliation remains null. Signing uses the new current club uniform and preserves the same face identity.

## Changes

- `src/ui/assets/77_assets_ui.js`: narrow former-club fallback in `face6Src`.
- `index.html`: generated build.
- `tools/check-fa-former-uniform-1122.cjs`: PC/phone real-browser regression covering all three domestic photo sheets, original face preservation, former club zero, loaded list photos, uploaded-picture priority, normal free-player fallback, stale FA metadata, photo-off preference, contracts/RNG preservation, new-team uniform after signing and overflow.

No engine, core, module order, contract rule or save schema changes. Ordinary free players, foreign candidates and prospects retain their existing portrait paths.

## Validation

- Before the fix, all six former-club photo checks failed (three photo sheets at each viewport).
- After the fix: **22/22** assertions passed at PC 1366 and phone 390 widths.
- Existing `tools/check-face-cooldown.cjs`: passed, including 30-year reuse scenarios.
- Both build modes passed. Static check passed (9,106 top-level declarations).
- Existing `ONLY='11-09b' node tools/check-logic.js`: **4/4 passed**.
- `git diff origin/main -- src/engine src/core src/modules.json` is empty. Engine SHA256: `2a3f0318a3658add2ba672397d871fe9f74122e133aae55a73dbbc7be00a7bcd`, identical to the base engine.
- `git diff --check` passed.

## Failed and unexecuted checks

`tools/check-face-pipeline.cjs` **failed** at line 49, the historical per-person photo-assignment fixture comparison (`사람마다 같은 사진 칸`). The same assertion failed when the unmodified base main HTML was supplied to the same test. This result is not a pass, is not waived, and the fixture was not changed to make it pass. The focused 22-assertion test verifies this change's actual portrait behavior separately.

QUICK/full `tools/check.sh` and a new long-season simulation were not run for this display-only change. Full FA declaration/negotiation gameplay was not replayed; the browser fixture constructs the unsigned FA state and then exercises the real portrait/list renderers.

No main merge or production deployment has been performed by this branch. Integration CI and merge/deployment status must be reported separately.
