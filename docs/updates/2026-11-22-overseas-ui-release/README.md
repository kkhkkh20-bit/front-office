# Overseas navigation and individual scouting tools

Branch: `codex/overseas-ui-release-1122`.
Base: pending settings/cosmetic release `58ac0e854504a3e0012623bca14dd9d5de7c5967`.
Original PR #347 tip `3411c8c6` remains an ancestor through merge `11bf8ed0`.

## User-facing behavior

Overseas leagues have their own PC sidebar/mobile menu entry, opening league standings first. KBO alumni remain available in a separate tab. The previous `league:ovs` route and saved old route remain usable.

Overseas player cards show individual scouting ranges for batting or pitching attributes, using the stored attribute and the existing scout uncertainty. Insufficiently known/missing tools remain unknown. Card rendering does not infer tools by splitting overall rating and does not expand a full player to compute the new tool estimates.

The existing high-knowledge deep report remains available, including handedness and a pitcher's repertoire. It uses the existing seeded, temporary `wpsDeepH`/`wpsExpand` path. This information was accidentally removed in the original #347 patch; the integration restores it without changing engine helpers.

The in-game patch note `2026-11-22-overseas-menu-tools` records the new menu/card behavior and preserves the existing release entry. Publication still requires parent-owned CI, merge and deployment.

## Integration review

Production changes are limited to eight original UI/CSS paths plus `src/ui/media/75_patch_notes.js`. No engine/core/module-order change was made.

The original action conflict included old startup code. Resolution retained current `startGo` in full and applied only the overseas navigation addition. AST/source comparisons confirm `startGo`, `softOff`, `dsLoad`, `uiSaveSync` and `face6Src` remain byte-identical to the base helpers. Generated HTML was rebuilt rather than manually merged.

## Regression evidence

Before merging #347, the original regression failed on the missing independent overseas route and missing ability card. After merging the original patch but before restoring the deep report, the new targeted regression failed on lost high-knowledge handedness/repertoire.

The final ability/navigation regression passed on real PC 1440 and phone 390 browser views, including:

- Desktop sidebar and mobile menu entry; league-first default, old routes and unemployed viewing.
- Stored individual tool ranges, old/missing data, low-knowledge hiding, independence from other tool values.
- No full-player expansion in the new ability estimator.
- Retained high-knowledge handedness and pitcher repertoire in real cards; low-knowledge cards hide it.
- Unchanged save contents, lookup cache identity and main RNG across card rendering.
- PC page fit and phone horizontal containment.

The new deep-report fixture prepares the existing non-enumerable player lookup before its purity snapshot, matching the original ability test's setup. The cold lookup initialization was not treated as a rendering regression; all save/cache/RNG assertions remain active.

Two builds, static analysis (9,113 top-level declarations), whitespace checks and engine/core/module equality passed. The engine artifact remains SHA256 `2a3f0318a3658add2ba672397d871fe9f74122e133aae55a73dbbc7be00a7bcd`.

Existing packaged overseas card checks passed at 1440/1024/390, covering real list clicks, candidates, clubs, prior seasons, back navigation, information limits and optional artwork. The league hub passed at 1280/390 across all five leagues and its standings/player/records/history tabs. All three browser commands were executed directly and returned actual process exit 0. Final source and engine hashes remained unchanged across the runs. Logs are under `/workspace/work/overseas-ui-release-1122/`. No full/QUICK `tools/check.sh`, new long-season simulation, remote PR, push, main merge or deployment was performed by this task. Current-main resynchronization and required related CI remain parent-owned gates.
