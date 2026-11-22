# Preserve a GM name draft when the form redraws during native input

Base main76a53720. A later settings CI for merged347 failed its desktop negative draft case: immediately after filling the name, the visible value reverted from the typed draft to the saved name. An instrumented unchanged full local run passed, so that CI failure is not claimed as consistently reproduced.

A deterministic actual browser regression now inserts a one-shot capture-phase redraw during the real input event. Before the fix, both1366/390 fail the same visible-draft contract. The existing document listener read the replacement DOM field, losing the actual event target's value. The fix reads the event target and restores the current field only when it was replaced. Existing trim/10-character rules, save action and ephemeral UI-only storage remain unchanged.

After: all14 original-plus-new packaged settings checks pass on PC/phone, including the unsaved-profile/team-name negative controls and photo rerender. Build2/static pass. Engine/core/modules/save format are unchanged; compiled engine remainsacda0cb8b54551c3e0cac307ee938cf5bbcbf5884dedf49fd72e721b13ae00df. No new gameplay RNG, metadata or production feature is added.

Receipts: /workspace/work/gm-input-event-draft-1123/{red,green,build,engine,static}.log. Original CI failure and the unchanged local probe remain separate evidence. No threshold, retry, wait limit or prior assertion was removed/relaxed. New long simulation and literal QUICK/full check.sh are unrun because this is an input-handler-only UI change. Latest GitHub CI and deployment are pending; no completion is claimed before checking them.

## Follow-up after actual current CI

The first385 CI still failed the original mobile negative case; the16-case completion is not claimed for that failed run. A second actual browser boundary reproduced lost focus/selection when a background redraw occurs BEFORE native typing (2/2 red; the first attempt failed setup ENOSPC and is not a product-red receipt). Preserve the GP field value, focus and selection across render, only for the same game/draft/form context; never restore a removed/cancelled form or overwrite another connected focus target. After this minimal UI follow-up the full16 packaged PC/phone cases pass, including both native-input redraw boundaries. Failure traces now record only synthetic test-name/focus data. Additional cancel/no-save checks are run separately on the same source. No engine/core/modules bytes changed. Latest GitHub rerun must still be inspected; the original failed385 remains recorded.
