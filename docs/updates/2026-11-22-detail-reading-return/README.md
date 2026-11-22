# Detail return: preserve the covered list position

Base: `b589c66f1e0e8ceca0572123bef90c1b536f6020`. Local branch: `codex/tablet-reading-restore-1122`.

## Reproduced boundary

The real browser roster is scrolled to 324px at 1194×834. Open a player or manager-candidate detail; enlarge the viewport height so the background roster fits in full and the browser naturally clamps its scroll position to zero. Render the covered app, restore the viewport, render again, and return. No test assigns a scroll cache or replaces a product function.

- Original base: both detail types return at **0px**, rather than 324px.
- Capturing/restoring around the detail alone fixes the plain reflow case, but still fails when the whole covered app renders after its viewport has returned.
- The fix also prevents that covered render from overwriting the checkpoint with zero.

This reproduces a real layout boundary. The precise trigger behind the Ubuntu Chrome-for-Testing touch failure remains unconfirmed; the existing touch assertion and its 3px tolerance are unchanged.

## Minimal product change

- `39_player_sheet.js`: remember the visible app once immediately before entering a detail. Restore it after all workspace/table fitting when closing, only if the current reading context still matches.
- `52_reading_state.js`: do not remember the covered app while a detail is open. Sheet reading state continues to be remembered normally.

The existing reading-state helpers and context keys are reused. No new stored data, engine changes, timing delays, assertion changes, fixture rebaselines or main pushes.

## Validation

Evidence logs: `/workspace/work/full-ci-harness-1122/detail-*.log`.

The independent regression is `tools/check-detail-return-reading-1122.cjs`. It checks player and manager detail returns through native geometry changes and repeated app/detail renders, plus a different-route close control. The build, static declarations and diff whitespace checks were run locally. Actual final pass counts and any further checks are recorded in the parent handoff.

The full `check.sh`, long-season simulation and exact Ubuntu touch CI were not run locally. The parent owns the final combined CI and deployment. Generated `index.html` is rebuilt for the local test but is excluded from this source-only handoff; rebuild the final combined branch before testing/deploying it.

## Follow-up: checkpoint before detail DOM insertion

The checkpoint originally ran after `renderSheet0()` had inserted the new detail. It now runs at the start of `renderSheet`, before any detail DOM is written, when the app is still uncovered. The existing covered-app guard and same-context restoration remain unchanged.

`check-detail-entry-checkpoint-1122.cjs` controls a CSS layout boundary: inserting the real detail makes the background list tall enough to naturally clamp its native scroll to zero. No product helper, cache or scroll assignment is replaced. On the previous placement both player and manager cases failed (324 → 0); the early placement passes both (324 → 324). The earlier native viewport/repeated-render regression also passes all three cases.

This is a proven checkpoint-placement boundary, not proof that the exact intermittent Ubuntu touch failure has been fixed. The unchanged actual touch sequence and Chrome-for-Testing CI must still pass before release.

## Child follow-up: native touch selection after the detached-node control

The child `4dcc4795` common touch job timed out selecting a live player after the deliberate detached-node control on568×320. The unmodified small-device test passed locally; its exact CI world/scroll offset was not retained, so this is not claimed as a natural local reproduction of that run.

A controlled real-DOM probe found an attached, visible550×85 roster with no hidden duplicate list. At scrollTop0 the header ends at250px, the list ends at262px and the first player's name starts at294px: no player can satisfy the original safe-center rule. The old ordering (native swipe, then forced render, then selection) was forced back to this real offset and failed with the same3000ms selection timeout. Merely rereading live DOM or waiting longer cannot reveal a player there.

The detached-node control now happens before the unchanged native swipe. A further controlled probe showed that one genuine swipe can move44px and reveal only a partial name: name250–280px, center265px, strict safe band212–260px. This still correctly fails the old tap eligibility rule. The fixture may therefore select an intersecting row only as a **navigation candidate**; the existing `scrollIntoViewIfNeeded()` then positions it. Before a native tap, the original safe-center function must accept that exact player ID. No center limits, timeout or3px return-scroll tolerance are loosened, and there is no direct player action or whole-test retry.

The controlled zero-offset case now passes portrait and landscape, including an explicit refusal of the header-only offset, partial-row navigation, strict eligibility before native tap, actual detail/back and scroll restoration. Failure diagnostics for either selection phase log every matching list, header/row rectangles, scroll bounds, hidden state and workspace groups, then rethrow the original failure. No app/CSS/index changes were made. The final exact `check-touch.cjs` run passes all ten native-touch viewport cases (exit0), including strict player selection, detail return/scroll restoration, date advancement, filter/menu/calendar/save reload and axis-lock checks; all recorded page-error arrays are empty. Logs: `/workspace/work/child-touch-live-1122/{before,phase,controlled-before,controlled-after-candidate,all-ten}.log`. Exact Ubuntu CfT CI and full integration checks remain parent-owned.

## Sticky-header navigation: force native centering

On the combined child `fbdd07c0`, the strict same-player check exposed a further placement boundary. A name at195–225px is entirely inside the177–262px scroll container, so `scrollIntoViewIfNeeded()` correctly does nothing by its container-intersection rule. The sticky header nevertheless covers through210px; the original safe tap band is212–260px, so its center210px remains ineligible. This is a fixture navigation problem, not grounds to lower the safe tap threshold.

The single navigation call now uses native `scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})`. The same-player strict center check, native swipe/tap/detail/back,3000ms deadline, page errors and3px scroll-return tolerance are retained. No app/CSS/index changes are made.

A deterministic control uses the **same saved world** before and after and an actual roster offset where the selected name is completely inside the container but occluded by the sticky header. The old call leaves scroll143 and center210 unchanged, then fails the original3000ms strict check. The replacement moves native scroll to134 and center to219, inside the unchanged212–260px band. The exact same player then opens through a native tap and returns with the original scroll tolerance; both small-device orientations pass. Logs and saved fixture: `/workspace/work/sticky-roster-tap-1123/{before,after-control,all-ten}.log` and `world.json`. The final exact `check-touch.cjs` passes all ten native-touch viewport cases (exit0), including native detail/back and unchanged scroll restoration, filter/menu/calendar/save reload and axis-lock extras; all ten page-error arrays are empty. Exact Ubuntu CfT CI remains parent-owned. No simulations or unrelated UI tests were run.
