# Status
Updated 2026-11-21 KST. Branch codex/roster-toolbar-cleanup-1121, base main e011fbf9.

Owner requests: compact roster summary and filters; move staff market candidates up; fold analyst role explanation; remove in-game name search; hide title Front Cup HOF until event opens. Name-search source eadfcdaf is integrated as 2420f127, preserving toolbar wrapper and prior initialization order. HOF f214c2dc is integrated as e43d4a7b. No gameplay/core/worker/schema change. Engine byte-equal main (SHA256 bb8d1f2a07bde9aecf754f3ba947701b9973a7a7c5396b9a3b7d0908174c354c).

Build2/static and integrated density PC1440/1720/mobile390/568 passed. Existing roster counts passed. Integrated name-search PC/mobile, HOF14/14, packaged startup and paired same-save before/after captures also passed. Baseline paired run intentionally fails new layout expectations. Standalone name-search PC/mobile and free/network/CSV/contracts related regressions passed; first network load timeout retained, original-limit retry passed. Initial integrated density launch lacked default Playwright binary; installed Chromium explicit-path retry passed.

Docs: docs/updates/2026-11-21-management-layout/README.md. Additive management-ui workflow only; existing full CI/protection unchanged. QUICK/full/long-season and broad check-ui/career-review/experience are unrun by owner-related-only scope. New draft PR/CI planned; no merge/deploy approval for these new changes. Separate overseas #347, Google-login branch and cosmetic-protection branch must not be overwritten.
