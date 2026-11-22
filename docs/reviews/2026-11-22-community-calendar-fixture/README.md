# Theme-day calendar prerequisite

Child7b common45028801947 browser3 job137227884900 failed the first marketing assertion:30 instead of80. The original scenario enabled pitch/theme plans and assumed opening day always met the theme requirement of at least2home games in7days. It already prepared that condition for a later theme repeat, but not the initial assertion.

Controlled RED: construct one actual home game in the opening window, assert fanHomeGames=1 and fanPlanReady(theme)=false, then run the original assertion. Real fanPlansGame correctly charges30 and the old80 assertion fails (community-opening-before.log, exit1). This reproduces the failure mechanism; the original CI calendar itself was not saved, so exact CI world attribution is not claimed.

The successful two-event scenario now selects an actual home date whose seven-day window qualifies, asserts eligibility before processing, and keeps all original80/110/160fee, cooldown, duplicate, saved-state, new-year, old-club, realplayDay, FA expiration and draft assertions. A separate one-home negative control verifies only30charged and no theme cooldown consumed. No engine eligibility/fees/budget calculation is changed or stubbed.

Root complete script exit0: /workspace/work/release-integration-1122/community-opening-after.log. No production source, save schema, loading order, generated index or gameplay RNG implementation change. Latest-head GitHub CI still required.
