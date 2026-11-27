# Compact FA grade badge

Follow-up to deployed #365, base main `4893d6ba18718a4c8e305e2e0146c3ccd3c48b33`.

The grade explanation was rendered as an unreset native button, exposing a 2px light frame. It is now a small grade tile and plain muted reason text, with no outer frame. Click/touch explanation, native button semantics and a visible keyboard-focus outline remain. CSS selectors apply only to `button.fa-grade` and its children; existing tooltip `.gl span` styles are explicitly reset inside this component.

Files: `src/ui/contracts/06_fa.js`, `src/css/contracts/10_fa_and_patches.css`, regenerated `index.html`, existing grade browser test. No other game button styling or grade/contract/engine rule changed.

Before: computed 2px border in both PC1366 and phone390; new appearance regression failed. After: 26/26 grade/appearance/behavior assertions passed, including no native frame, compact hit area, plain label, keyboard-accessible button, tooltip isolation, filters, state/RNG purity and overflow. Builds passed and engine/core/modules stayed unchanged. Final integrated local/GitHub results are recorded in the PR body.

CI checkout now reads depth2 for scope/UI jobs and fetches the exact validated PR base only if missing. Full browser route retains all history. The existing FA stylesheet was added explicitly to the reviewed UI allowlist; unknown CSS and all unknown/engine/build/dependency changes still retain full CI. Scope/base-fetch tests cover 10 groups and preserve failure propagation. No assertions or thresholds were removed/lowered.

QUICK/full `tools/check.sh`, a new long-season simulation and physical Safari testing were not run for this visual-only follow-up. Only the selected related checks may authorize release. No merge/deployment is asserted by this document.
