# Independent original PR350

Initial base: verified remote main `9c911a07d0e5ca46c8cf756afbbd37924a2e7a3d`. Before the first push, live main `bba127726572279226d8ed02c1d9ca22ed50ed80` was normally merged; see the current-base checkpoint below. Original PR350 head `a53be0c8ac09ecbd303af517a976ee59a5cff6d4` was normally merged, then shared test-only baseline commit `4319290ec23370492745434b532d27526127aba1` was normally merged. Current main's STATUS content is preserved; the original branch's stale status replacement was rejected during conflict resolution. No other pending feature implementation is imported.

## Scope and cause

Only the original three runtime UI files change (9 additions/6 deletions):

- `72_cosmetic.js`: player edit drafts and existing DOM inputs must match both the current game/slot scope and player ID. A same-save redraw still retains the draft. The common successful face-template setter clears the uploaded photo and origin marker, so CSV application behaves like direct selection. Rejected templates and name-only CSV edits preserve uploaded photos.
- `01_layout.js`: the common `saveOpenGame`/`prepG` → `uiSaveSync` reset clears player-editor selection, draft and error, and refreshes the scope reference when G changes. Previous game references can then be released.
- `10_requests.js`: protection filters and their counts use the same existing `isSPr` role-first predicate as the cards; legacy pitchers without a role keep the existing stamina fallback. Filtering does not change selected protected IDs or player records.

The manifest/call order, actual protection selection, engine/core, save schema and RNG implementation are unchanged. At the initial 9c911 checkpoint, engine bytes exactly matched that main: 4,433,026 bytes; SHA-256 `f9e97efcf4ea13abac02001033c63b27f1c315e4f74bd91e9560e61d1fb4c309`. This is a bug-fix-only scope; no new-feature patch note is added, and all main notes remain intact.

## Validation before the live-main update

Artifacts: `/workspace/work/cosmetic-protection-independent-1123`. Product and dedicated-check hashes are frozen in `frozen-proof.json` at source merge `e153afbf3993193cbaec217b0daa9f3525080809`.

- Before integration, the original actual-UI fixture fails all three reported cases at both 1366 and 390 pixels: copied-slot draft leakage, retained uploaded photo after CSV face selection, and wrong SP/RP classification. **Six failures, actual exit 1** (`red.log`).
- After integration: expanded dedicated regression **8/8, actual exit 0** (`green.log`). Adds real browser reload/continue with exact slot identity and cleared editor state, plus missing-role legacy pitchers. Includes successful/invalid/name-only CSV face controls, unchanged source-slot saved name and complete player/protected-ID equality across filter clicks.
- Single-file and engine builds passed; static passed with 9,119 declarations. All available main unit tests passed **154/154**, zero skips (`units.log`).
- Existing cosmetic rules passed: 527 valid player face pools, CSV validation, 300 renames preserving nonappearance records, zero gameplay RNG draws, and tournament/ladder photo rules (`cosmetic-engine.log`). Existing save-slot suite passed its 16 items plus legacy regressions (`save-slots.log`).
- Existing cosmetic UI passed at 1366/390, with zero page/horizontal overflow and screenshots (`cosmetic-ui.log`, `cosmetic-ui/`).
- Original workflow's selected review cases 1/4/5/8 (CSV LF/BOM/CRLF, atomic name/number validation, draft retention after face selection, keyboard file picker): **4/4, actual exit 0** (`review-csv-fixed.log`).

No duplicate shared-harness probes, broad common CI or long-season simulation was run. Engine equality makes a new strict-season run unnecessary for this UI-only patch. Shared gameplay/common-CI status must be taken from the parent; this feature evidence does not claim those runs passed. FA compensation state is a valid focused fixture, not a complete FA acquisition/compensation playthrough. Already persisted incorrect names are not inferred or automatically restored. No remote push, ready transition, PR merge or deployment was performed.

## Related native-chooser harness repair

The initial selected review run passed cases1/4/5 but case8 timed out observing the second Space-triggered native chooser with focus still on the file button (actual exit1, `review-csv.log`). One instrumentation-only unchanged case8 probe passed (exit0, `filechooser-native-red.log`), demonstrating timing sensitivity rather than a consistently blocked product action. Actual tools Playwright1.64.1 source confirms listener registration/removal sends subscription updates without awaiting them, while the server awaits native chooser interception. Excerpts are retained in `filechooser-mechanism.txt`. The necessary test-only hunk keeps a filechooser listener registered before navigation, following the isolated802d8841 fix. All original Enter/Space/Tab checks and the10-second timeout remain; no delay, retry, skip or assertion reduction was added. The complete selected1/4/5/8 run then passed with actual exit0. Product bytes stayed frozen.

The audit agent independently confirmed main/original/shared ancestry, the exact three-file runtime scope, save/DOM identity guarding, successful-only photo clearing, existing role-first fallback, and no other pending runtime features or engine/core/modules changes. Source syntax and whitespace checks passed.

## Current-base checkpoint before first push

Normal merge `26e3358bb5218f4f8afd74799fa4302d363610b5` incorporates live main `bba127726572279226d8ed02c1d9ca22ed50ed80` without conflicts. Against reviewed350 head `6ea47501`, the full source delta is only the two upstream voice files29c/29d (5 additions/3 deletions). All three owned UI files are byte-identical to6ea. Against live main, the full source delta remains exactly the three original350 UI files (9 additions/6 deletions); no other pending runtime features appear. Originala53, initial main9c, shared431 and live mainbba are all ancestors.

Current-base single-file and engine builds, static (9,120 declarations), syntax and whitespace checks completed with actual exit0. The current-head module/save-transfer unit subset passed **13/13**, zero skips, actual exit0. The previous154-unit and UI/cosmetic results above belong to the initial9c checkpoint; they are not relabeled as fresh current-head runs. The owner explicitly requested no duplicate8-case/cosmetic/review run when the owned UI bytes remain unchanged. Shared disk had only36MB free, so the full suite including large temporary site packaging was not repeated.

Engine/core/module source equals live main exactly. The compiled engine also equals the engine embedded in live main: 4,433,577 bytes, SHA-256 `976b5188c50250ffae5ab1a97c49be36e28834a37d227c63fbe26c754664cc95`. Rebuilt index embeds those exact bytes: 65,418,466 bytes, SHA-256 `2b00c547b844d78f6b1dc40d693d685bba9cb021dfca1ae844760cb6a96bd668`. Current-base receipts and full scope hashes are under `live-main/`, including `scope-proof.json`. The final documentation commit changes no product or check bytes. No own push, ready transition, PR merge or deployment was performed.
