# Follow-up status

Updated2026-11-22 KST. Branchcodex/reported-events-digest-1122 is separate from release369 and based on795103fa. No follow-up merge/deployment yet. Parent release369 CI is still running; never claim this branch is merged.

## Scope
Three newly authorized reports: stale manager-recommended players after release; null club rates removing the monthly attachment; waiver player's former-club season stats leaking into digest performers. Changes limited to engine36 and report/home/results consumers, with independent regression scripts. Existing dates/rosters are test-prepared, not fullUI-season validation.

Applied mpick76e3, monthlyd4af+de715, digestd6b94; parent rule groups retained in append conflict. Source/helper/module dependency inspected. Shared totals do not change actual season records or RNG. Partial box arrays safely omitted, never substituted with season totals. Adjacent digestDiag identity concern is outside this scope becauseG.dig has no original-club ID.

## Checks
Root newrules9, actualmail15, normal competitor-morale1, monthly64, digest30, build2/static9162/units201(no skips) pass. Real newGame instrumented: changed decision handler0 calls during world generation. Migration11-09b4/4 passed; final remote full16rules/browser3/strict3 and focused workflow remain required. Local full/QUICK check.sh and final strict longsim not claimed complete. Engine change is high risk and NOT merge-ready without those gates.

## Parent/other work
Parent369 includes18 original sources and patch notes; latest795 fixes final camera/pitch order plus test observers. Current mainae56 contains docs over app87a5c2ab.328 rejected original remainsHOLD; Google optional-off without publicClientID. Other-thread370/371 outside this branch. Preserve dirty mobile/broadcast worktrees. No cafe posting.

## Release
Draft stacked PR basecodex/release-integration-1122; merge parent first, then retargetmain and check exact base/source equivalence plus latestHEAD/reviews/conflicts. No mainpush/force/failurewaiver. Merge with expectedSHA and verify actualrelease.json commit. Read-only CI watcher replaces duplicate model polling.

Reports: docs/updates/2026-11-22-reported-followups/README.md and linked component reports.
