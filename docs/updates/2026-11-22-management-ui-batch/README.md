# Management UI integration: overseas leagues, density and bulk editor

Local branch: `codex/management-ui-batch-1122`. This is a local batch for the parent's single final integration PR. It has not been pushed, merged into main or deployed by this task.

## Scope and integration

PR #347's original tip `3411c8c6` remains an ancestor through `11bf8ed0`. Follow-up `7059df12` preserves the existing high-knowledge handedness/pitch repertoire report and adds a failing-before/passing-after regression. Current settings/FA/test-stability head `b589c66f` is included through `15577abd`; the merge changed neither the generated application nor engine bytes. The overseas implementation and its original tests are documented in `../2026-11-22-overseas-ui-release/README.md`.

Only the remaining approved portions of PR #348 were selected: original `c85c769d` (density), `747dfba7` (scout market initialization) and the test debounce adjustment in `694b1ea4`. Their local commits are `63a5b297`, `d2e8a561` and `239ae639`. The original #348 tip is not claimed as merged ancestry. The old cup-title probe and unrelated historical docs were excluded; they are superseded by current main. Already released search changes and current FA chip/network/page-focus helpers were retained.

Visible changes:

- Overseas leagues have their own menu entry, opening league standings first. KBO alumni remain a separate tab. Cards show individual scout-estimated tools while preserving information limits, handedness and pitcher repertoire.
- Roster capacity starts as a compact summary with expandable detail. Repeated counts and list/detail controls are reduced.
- Staff candidate lists start higher. Market movement news and analyst-role explanations start folded; existing scout-market initialization remains intact.
- The remaining name-search input in the bulk name/face editor is removed. Old query state is ignored by both the visible list and CSV export; scope filters, unsaved editing, file import and export remain usable.

The bulk change is two narrow edits in `72_cosmetic.js`: remove the input markup and stop applying obsolete queries in `cosmList`. Existing draft scope/grab/box and uploaded-photo replacement functions remain byte-identical to `b589c66f`. No unrelated cleanup was performed.

Newest in-game notes record the actual density/bulk changes and retain the overseas and previous FA entries. Their presence in this branch is not a deployment receipt.

## Regression evidence

Baseline density tests failed at 1440/1720/390/568: expanded/repeated roster information, unfolded market news/role explanations, and desktop candidates starting at y=397. Baseline bulk tests failed four relevant checks: the search remained visible and an obsolete query hid 58 players at each of 1366 and 390. The other 16 bulk checks already passed, distinguishing intended removal from existing CSV/draft behavior.

The frozen combined application passed:

- Density/count/expand behavior at 1440/1720/390/568.
- Bulk editor 20 checks at 1366/390, including obsolete-state immunity, actual scope filters, draft/focus preservation, first-click CSV panel and full scoped export.
- Released search/FA grade/former-uniform regressions: 46 + 26 + 22 checks.
- Existing cosmetic/protection 6 checks; settings/profile/chart 10 checks; actual exported PNG checks at 1366/390.
- Review 1117e cases 1/4/5/7/8, retaining actual CSV data, atomic edits, face/name drafts, first-click/focus and Enter/Space/Tab file import checks. Case 7 now exercises the remaining live name editor/scope controls instead of a deliberately removed query input; case 8 is unchanged from the inherited test-stability fix.
- Packaged touch: large-tablet portrait and landscape, including internal scrolling and player return. Chromium emulation is not physical Safari verification.
- Overseas abilities/navigation at 1440/390, existing cards at 1440/1024/390, and the five-league hub at 1280/390 across standings/player/records/history views.

All three sequential browser streams completed with actual process exit 0, including the final phone hub run. Index and engine hashes were rechecked unchanged after completion.

Both builds, static analysis (9,113 declarations), whitespace and engine/core/module-order equality checks passed. Engine SHA256 remains `2a3f0318a3658add2ba672397d871fe9f74122e133aae55a73dbbc7be00a7bcd`. Frozen index SHA256 is `6389abaccaf9e6e61c18f92d4af687cde42f6dd3a4516a23e24a4dbf24b7ea39`.

One initial density invocation lacked the local Chromium executable setting and failed before launching. One initial bulk phone fixture waited for full page load and timed out; it was changed to DOM readiness plus the application's existing menu-ready signal without increasing timeouts, adding retries or removing assertions. Corrected invocations passed. These setup failures are not described as passing runs.

Evidence is in `/workspace/work/management-ui-batch-1122/`: `before-density.log`, authoritative `before-bulk-corrected.log`, `after-density-correct-browser.log`, `after-bulk-app-ready.log`, `after-review-1117e.log`, `after-touch-large.log`, `after-*.log` for related FA/settings/PNG/overseas checks, and `frozen-bundle.sha256`.

## Limits and remaining gates

No new engine, save schema, main RNG or loading-order change is present. Existing startup, difficulty/save synchronization, CSV photo replacement and slot-scoped player-draft helpers were preserved. The current FA contracts, personal network, player card and table-pager source files remain identical to `b589c66f`.

No full/QUICK `tools/check.sh` or new long-season simulation was run for this UI-only batch. Earlier settings strict-simulation output had a contradictory wrapper receipt and remains unverified locally; this batch does not convert it into a pass. Parent-owned final integration CI, any needed current-main resynchronization, merge approval checks and production deployment verification remain required. There is no all-CI-green claim here.
