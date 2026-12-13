# Status

Updated 2026-12-13.

## review2-money-1213-ready

- Fixed loan ids and accrual previews, parent funding guidance, foreign commitments, waiver salary, and delegation status. Reproduction and checks in HANDOFF.md.

## inbox-1213-ready

- [Inbox priority and summaries](inbox-1213.md).

## affinity-1212-ready

- Shared club affinity, trade rivalries, pay cuts and savvy asks. [Report](affinity-1212.md).

## main-green-1212-ready

- Baseline `2c87fde4a`, final main merge `d5ef9966e`. Build/static, 12-11 (133), load (35), engine comparison, and UI pass. [Regression report](main-green-1212.md).

## job-offer-toggle-1212-ready

- Setting 다른 구단 단장 제의 받기 (hide-only for employed GM; R() identical ON/OFF, test) + mail link. GM meal 400만->200만, player meal 200만->100만, season cap 8 relation from GM meals (spam: 15->8 user, 12->8 AI). Same-output vs main: world identical, R() counts identical, diff from AI wallets/cheaper meals. 12-11 fails (3) also fail on main.

## long-save-crash-1212-ready

- Cafe 12-12 iPhone inbox crash (75-season save): streamed autosave, render memos, 20-season pitch ledgers. Spike 701-796 -> 248-268 MB, click 204-261 ms at 4x. `long-save-crash-1212.md`.

## kit-crest-1212-ready

- UI 6ba6f7d6d on 525e42ea7. [Gallery and verification](kit-crest-1212/README.md). Requested checks passed. Extra 12-11 has three known failures.

## cash-display-1212-ready

- Finance cash chip and cash row show available spending and clarify the FA/trade signing budget. Direct engine comparison passed.

## war-drs-1212-ready

- Base main a6948ceb, branch HEAD after report. WAR fielding runs = DRS for seasons with DRS league tables; older seasons keep old runs, marked *. [Report](war-drs-1212.md). Checks: build, static, DRS 12-12 4/4, 11-09b 34/34; 기록/수비/12-11 failures all also fail on main; same-output differs only in a WAR news/mail line at open+40 (RNG calls equal).

## rest-rule-fix-1212-ready

- Rest-rule rows follow the game-plan lineup. [Report](rest-rule-fix-1212.md).

## sal-grv-ext-1212-ready

- Agreed extension raises immediately reduce salary grievance for all clubs. Details and checks in HANDOFF.md.

## delegate-check-1212-ready

- Delegated import recruitment/replacement and proactive player meetings reuse the AI decisions. Two 30-season experiments, UI captures and remaining domestic recruitment/performance gaps are in [the report](delegate-check-1212.md). Merged c3cf0f216. Same-output and old-save checks pass, with two preexisting 12-11 failures reproduced on main.

## review89-fix-1212-ready

- Landed in 2c87fde4a. The fixes, serial checks, and RNG comparison are in HANDOFF.md.

## scout-lock-1212-ready

- Inquiry counts + assignment locks. [Report](scout-lock-1212.md).

## staff-world-1212-ready

- Shared staff pool (training, school coaching, futures, promotions). [Report](staff-world-1212.md).

## editor-bulk-1212-ready

- Based on main 284746033, implementation 898159ef1. The editor exports one current-save club and previews ID-only spreadsheet edits. A real apply marks the save and retains ladder exclusion. Verification and captures are in HANDOFF.md.

## pitch-calib-1212-ready

- Base main 7a5c7d85b; source/tools a4ad8b6b2. Full-engine mode only (chase x1.10, whiff by strikes x[1.25,1,.80]); no new main draw sites, UI, migration or patch note. Report, before/after numbers, check results and known limits: `pitch-calib-1212.md`.

- prospect-1212-ready: [prospect report](prospect-1212.md).

- testfix2-1212-ready: [rule-failure report](testfix2-1212.md).

## trait-show-1212-ready

- Feature 4246b55a2 on main a918327c1. Player trait visibility, club scouting, winter changes and the trait book are complete. Verification, three season samples and captures are in HANDOFF.md.

## fgn-guide-1212-ready

- Foreign calendar, early agent offers, inquiry counts. [fgn-guide-1212.md](fgn-guide-1212.md).
