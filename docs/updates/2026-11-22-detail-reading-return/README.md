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
