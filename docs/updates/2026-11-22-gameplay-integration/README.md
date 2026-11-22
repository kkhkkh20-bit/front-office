# Gameplay / contracts integration review (2026-11-22)

Local branch: `codex/gameplay-integration-1122`, based on `b589c66f`.
Original heads included with merge ancestry: #357 `d9435322` (also #354 `c0b10018` and #356 `26717460`), #360 `a198f4cd`, #361 `163d1cbc`, #277 `1907372d`.
No remote writes, main mutation, deployment, or cafe replies were performed by this preparation batch.

## Integration decisions

- Read `src/modules.json` before resolving conflicts: match engine precedes workload/contract helpers; all UI files share globals. No module/load-order change.
- Keep the current FA grade explanation, former-uniform drawing, removed ordinary name search, and settings/cosmetic changes. Combine #357's `face6Team`/index handling with current drawing behavior and the prospect exclusion. Keep dynamic foreign limits while retaining the removed name-search controls.
- Team share data now retains both the record year (#357) and joint-live-rank calculation (#360). Preserve both sets of rule helper/test definitions when merging `tools/check-logic.js`.
- #277 uses pitcher runs allowed for normal user and AI starter hooks. Retain #356's natural starter target and 100-pitch boundary; do not restore its older `armM` discount.
- Compatibility fix: `needChange` uses the old earned-run input only while `WORLD_BUILD>0`. Exact repository requirement: `CLAUDE.md`, Game rules: “New-game world must stay identical to main: gate new behavior off during buildWorld if it touches pre-season sims.” Normal gameplay continues to use runs allowed.
- All work is bug repair. Retain the current `2026-11-22-fa-market-ui` patch note and omit #277's pure-bug note. No new feature entry was added.

## Independent compatibility evidence

Evidence directory: `/workspace/work/gameplay-integration-1122/` (not committed bulk output).
`check-world-compat.cjs` independently runs seeded `newGame(6)` on the original b589 engine and the final gated engine.
Both use 1,504,298 main random draws and finish at RNG state -731019719. World differences are exactly PR361's appended recent-record columns and `amBootMs` elapsed time. Removing only those additions/timing yields the same canonical full-state SHA256:
`196a7c64230d58e49ce21a6b3b55e227982e2ba16e285b2d82da78ed217ba9e5`.
No RNG calls were added/removed in the production engine change.

## Validation

- Original b589 engine reproduces four existing #356 regression failures: separate pressure caches, no duplicate starter discount, natural 100-pitch ceiling, and completing a long plate appearance at 110 pitches.
- Added an independent real-game unearned-run hook case to the existing starter regression suite: three forced fielding errors, then three home runs, produce six runs with zero earned runs. It checks user/AI and directive on/off separately.
- Final source build and static check passed with 9,125 top-level declarations. Final engine SHA256: `3eefaf78318343738754889755287a5606500b3a95984f699084325866a1bc5b`.
- The final real-game starter suite passed all 12 cases, including all four unearned-run user/AI × directive scenarios. The original b589 engine fails the four existing arm cases plus the new unearned-run case (five reproduced failures total).
- Desktop/mobile strength/posting UI and posting-return deadline checks exited 0. Contact/coach desktop/mobile UI passed 22 checks.
- At 18:40 KST, remaining desktop/mobile checks and strict managed-starter simulation through 2029 are running. Related-rule process is paused to limit CPU contention while the sequential browser checks and one final strict simulation run. It has not completed and is not a pass. Results and any failures must be appended before this review is considered complete. This is not a passing full-CI receipt.
- Original baseline SENS failures are not waived, and no thresholds, engine balance, tests, skips, or workflows were weakened to obtain green checks. Root owns combined full CI and final integration/deployment.
