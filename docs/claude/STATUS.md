# Status

Updated 2026-11-21. This worktree only: codex/overseas-ability-card-1121, base main e011fbf971952aa7b844e9f29c3ef4f92ba6b0ce. Local work only; no push/PR/merge/deploy authorization for this batch. Root agent reviews before push.

## Overseas ability cards and independent league navigation
- Owner wants proper individual overseas ability cards and an independent sidebar overseas entry, league-first rather than KBO alumni-first.
- UI-only: actual stored tool ratings + existing deterministic foreign-scout error => ranges. No exact hidden tool values, no splitting OVR into made-up tools. Low knowledge/missing tools show unknown. Old missing history/age/contract amount handled without changing save schema.
- Removed card-only wpsExpand deep report: it manufactured a temporary full player to show hand/pitches absent from the compact record. Existing world-list deep report untouched.
- New `overseas` UI tab in desktop sidebar/mobile full menu, default league hub. `league:ovs` compatibility and old UI state preserved; resetting old lseg avoids trapping later domestic League navigation. KBO alumni secondary. Unemployed GM can browse.
- Report/actual same-seed PC/mobile before-after: docs/updates/2026-11-21-overseas-ability/README.md and preview.html.
- Source UI only; built engine byte-identical to base, SHA256 bb8d1f2a07bde9aecf754f3ba947701b9973a7a7c5396b9a3b7d0908174c354c.
- All final related checks exited 0: focused ability/nav/purity PC1440/mobile390, existing cards 1440/1024/390, existing hub 1280/390 (5 leagues x4 views), builds2/static, engine parity. Logs /workspace/work/overseas-ability-1121. Baseline ability assertion failed as expected; baseline cards 3 widths passed.
- Added additive .github/workflows/overseas-ui.yml: relevant UI paths, Node20/npm ci/Playwright, builds2/static plus these 3 browser suites and screenshots. Existing check.yml/deploy/protection unchanged. YAML parsed locally; actual GitHub execution unrun until root push.
- QUICK/full rules/long-season/GitHub Actions/deployment unrun; related-only testing per latest owner request. No tests disabled/weakened. Do not commit tools/node_modules symlink.
- Other agents handle roster/staff compact UI/global name search/Google login separately. Do not include their changes.
