# Status

Updated 2026-12-13.

## ui-rules-sweep-1213-ready

- UI fff974c3b on 75ad16263. Merged with cb9f458a2 (five other views). [Checks and 37 capture pairs](ui-rules-sweep-1213.md). Direct main comparison passes. The old JSON baseline differs. No menu changes.

## affinity-1212-ready

- ready (hash below). Club affinity, rivalries (trade premium), pay cut/savvy ask; user=AI. [Doc](affinity-1212.md). Same-output: world + R() identical, only new fields differ. Pay cuts 0 in 3x5 seasons.

## main-green-1212-ready

- Baseline `2c87fde4a`, final main merge `d5ef9966e`. Build/static, 12-11 (133), load (35), engine comparison, and UI pass. [Regression report](main-green-1212.md).

## job-offer-toggle-1212-ready

- Setting 다른 구단 단장 제의 받기 (hide-only for employed GM; R() identical ON/OFF, test) + mail link.

## Earlier work

See HANDOFF.md and the feature reports in this directory.
## long-save-crash-1212-ready

- Cafe 12-12 iPhone inbox crash (75-season save): streamed autosave, render memos, 20-season pitch ledgers. Spike 701-796 -> 248-268 MB, click 204-261 ms at 4x. `long-save-crash-1212.md`.

## kit-crest-1212-ready

- UI 6ba6f7d6d on 525e42ea7. [Gallery and verification](kit-crest-1212/README.md). Requested checks passed. Extra 12-11 has three known failures.

## cash-display-1212-ready

- Display only: spendableParts()/spendWhy() (94), spendHelp (38d), 현금 in top chip, finance cash row, refusal parts.

## war-drs-1212-ready

- Base main a6948ceb, branch HEAD after report.

## rest-rule-fix-1212-ready

- Rest-rule rows follow the game-plan lineup. [Report](rest-rule-fix-1212.md).

## sal-grv-ext-1212-ready

- Based on main 187a92b6b, implementation 0aaf65ad9. Agreed extension raises reduce only salary grievance immediately for user and AI clubs. Public salary grievance mail explains how a raise can help. Checks in HANDOFF.md.

## delegate-check-1212-ready

- Delegated import recruitment/replacement and proactive player meetings reuse the AI decisions.

## review89-fix-1212-ready

- Landed in 2c87fde4a. The fixes, serial checks, and RNG comparison are in HANDOFF.md.

## scout-lock-1212-ready

- Inquiry counts + assignment locks. [Report](scout-lock-1212.md).

## staff-world-1212-ready

- Shared staff pool (training, school coaching, futures, promotions). [Report](staff-world-1212.md).

## editor-bulk-1212-ready

- Based on main 284746033, implementation 898159ef1.

## pitch-calib-1212-ready

- Base main 7a5c7d85b; source/tools a4ad8b6b2.

- prospect-1212-ready: [prospect report](prospect-1212.md).

- testfix2-1212-ready: [rule-failure report](testfix2-1212.md).

## trait-show-1212-ready

- Feature 4246b55a2 on main a918327c1. Player trait visibility, club scouting, winter changes and the trait book are complete. Verification, three season samples and captures are in HANDOFF.md.

## fgn-guide-1212-ready

- Foreign calendar, early agent offers, inquiry counts. [fgn-guide-1212.md](fgn-guide-1212.md).
