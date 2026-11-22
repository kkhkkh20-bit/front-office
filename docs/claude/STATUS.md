# Status

## Release notes requirement (owner, 2026-11-22)

- Include each deployed new feature or visible UI improvement in the in-game `src/ui/media/75_patch_notes.js` in the same release. Add a unique newest-first entry with the actual release date and short player-facing copy. Keep pure bug fixes in the implementation report; do not advertise pending or unverified features as released.
- This release records the already deployed #365/#366 FA grade explanations, former-club portraits and name-search removal. The settings/cosmetic fixes below remain pending until their integration CI, merge and production release receipt succeed.

Updated: 2026-11-22. Integration branch: `codex/settings-cosmetic-batch-1122`, based on main `4893d6ba` (#365 FA UI release). Parent has since merged #366 into main `87a5c2ab`; deployment verification is parent-owned and not asserted here.

## Current local integration

- Original #350 tip `a53be0c8` and #351 tip `0e9daf3b` merged with ancestry. Merge commits `60365db8` and `8d228c4d`; generated HTML rebuilt, current FA jersey helper retained.
- Ten reports: cross-save player draft, CSV uploaded-photo override, protection-role filter; difficulty persistence, GM age metadata/draft, team-name draft, exported logo/name width, chart-use order.
- Eight UI source paths only. Engine/core/modules diff empty; engine SHA256 `2a3f0318a3658add2ba672397d871fe9f74122e133aae55a73dbbc7be00a7bcd` unchanged.
- Actual base-main before tests failed: 6 cosmetic/protection +10 settings/profile/chart checks and PNG logo/name assertions. After integration the same scripts passed (6/6 +10/10 +actual PNG at1366/390).
- Existing cosmetics/UI, team identity, save slots/failure/import/orphans, review1117e1/4/5/8, migration4/4, age freeze1/1 passed. Released FA/search UI88 assertions passed. See report for all results and limits.
- Strict3season node output says success through2029-01-01 in447sec and shell-captured CHECK_EXIT=0, but tool wrapper reported1 without diagnostics. Whole local strict receipt UNVERIFIED; required independentCI strict job remains a gate.
- First settings/review launches failed on disk capacity / missing Chromium executable respectively, before assertions. Environment corrected; unchanged tests passed. No test/threshold weakening.
- Source/test builds frozen; no remote push/PR/merge/deploy by child. Root reviews then synchronizes current main and explicit settings CI profile `54da0dfe`.

## Instructions

- Keep changes narrow, preserve current-main helpers, never push main or force merge.
- Do not waive failed checks. UI-only related CI requires proven engine/core/modules equality; engine changes retain full checks. No user/cafe posting.
- Owner authorized parallel work and eventual merge; root owns final GitHub and deployment actions. Do not close #350/#351 before verified integration.

Report: `docs/updates/2026-11-22-settings-cosmetic-batch/README.md`.
Local evidence: `/workspace/work/settings-cosmetic-batch-1122/`.

## Next overseas UI integration (local only)
- Branch codex/overseas-ui-release-1122 starts from frozen367 head58ac; original347 ancestry preserved in11bf8ed0.
- Own overseas menu/league-first default and estimated individualtools; restored original highknowledgehandedness/repertoire that347removed. Before-redregression and finalPC1440/phone390 ability/navigation+purity checks pass. Engine/core/modules unchanged.
- Current startup/settings/save/FA helpers preserved byte-identically. Actualnewmenu/cards recorded in next in-gamepatchnote; existing367entry retained.
- Existing packagedoverseascards1440/1024/390 andhub1280/390 passed withactualprocess exits0; no remoteactions. Root owns current-main sync, relatedCI anddeployment. Report docs/updates/2026-11-22-overseas-ui-release/README.md.
