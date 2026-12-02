# Ladder boundary review — 2026-12-02

Branch codex/engine-rules, reviewed revision 6bbeeff. Review and design only; no source fixes, build or deployment. Three additions bring the documented total to 56 open findings. Do not count test portability failures as game defects.

## 54 — P2: Exporting a two-way career player silently loses the batting role

Sources: src/engine/cup/01_cup.js (CUP_PK, cupPSnap, cupEntryNow, cupInstall); src/engine/ladder/02_ladder_series.js (ladderSide).

A healthy registered relief pitcher configured as a two-way player with strong secondary batting ratings was selected as the career game's DH and recorded 5 PA in a full production simGame. cupEntryNow included the player in a valid deck, but CUP_PK excludes tw, so the exported player has no secondary ratings or two-way mode. A full cupMatch three-game series recorded zero batting PA for that player. The ladder side builder also does not select the career two-way DH view.

This is a controlled two-way fixture, not a naturally generated prospect followed through development. The engine functions, export, validation and all four games are real; no helpers are stubbed. Player selection, batting strength and rest dates are controlled.

Fix needs a versioned two-way deck contract through snapshot, sanitization/validation, hash, ID remapping, installed roster selection, manager lineup UI and separate batting/pitching statistics. Adding tw to the snapshot alone is insufficient. Preserve compatibility with old decks and avoid counting one player twice in roster/payroll totals. Verify both roles across starting, non-starting and resting days.

Evidence: artifacts/review-ladder-boundaries.cjs/.json (intentionally uncommitted).

## 55 — P2: The friendly three-game action consumes career main RNG

Sources: src/engine/uladder/01_uladder.js (ulExhibit); src/ui/uladder/03_uladder_v3.js (A.ulEx); src/engine/ladder/01_ladder_pool.js (ladderSwap).

The UI invokes ulExhibit directly. It calls cupMatch without the independent ulRng wrapper used by ranked series. ladderSwap restores G and caches, but does not restore or isolate the RNG source. With the light world already warmed, a successful three-game exhibition consumed 2,126 main FO_RNG calls. JSON.stringify(G) remained identical before/after, demonstrating why a state-only check misses this defect.

This changes the main random stream used by later career processing in a seeded session. No particular later career result is claimed. Use a fresh exhibition seed independent of the career source and a scoped RNG wrapper; do not rewind the shared random source or silently force every exhibition to be identical.

The existing rule titled '[유저 레더] 래더 v3(사용자 11-17 ...)' claims RNG neutrality but checks stored G and G.rng absence, not actual random-call state. Add a real main-RNG state/call assertion around the friendly action, including a cold world, warm world and failure path. Keep the independent exhibition result reproducible from its own seed.

Evidence: same boundary script. Assertions reproduce existing behavior, not corrected-behavior passes.

## 56 — P3: Season recap promises tier retention despite server demotion

Sources: src/ui/uladder/03_uladder_v3.js:22-27 (ulSeasonEndHtml); worker/v1/season.js:56-67 (entryFor).

The recap says '단계는 그대로 이어집니다.' unconditionally. A real Worker/local SQLite fixture registered a player, stored a season result, set their prior tier to Champions (3), advanced 14 days and called production currentSeason/entryFor. The new tier was First Division (2), as specified in the current v1 server rules. The production recap renderer, evaluated in Chrome with a prior-season summary, still rendered the retention sentence.

The prior tier is controlled; no natural ladder ascent is claimed. Server reset is correct for the documented v1 policy; the user-facing explanation is wrong. Explain actual previous/new tiers and distinguish any legacy/offline mode without promising one common behavior.

Evidence: artifacts/review-ladder-season-boundary.cjs/.json. No live service data or existing user save was touched.

## Actual play and checks

- tools/check-ladder-manager-1125.cjs PASS with real local Worker, temporary SQLite and isolated Chrome: deck registration, league creation, games 1/3 marked direct, batting-order/starter changes, eight tactic classes st/ph/pr/pc/ibb/al/hr/bunt, resume/replay equality, series commit, league finish and one local server result submission. Direct-series scores were 5:3, 5:3, 6:0. PC 1366x768/mobile 390 layout checks passed. Inspected captured PC gameplay screenshot. This is automated real UI interaction, not live PVP or a 3D broadcast check.
- Static PASS: 10,797 declarations. Start-world/main RNG PASS main16c369cd, 1,511,372 calls, unchanged baseline hash dfe8b663ced0594923cd964950f2c960fcb1213f64a4fcc2a0d71c5d217c8a11.
- First server/client test batch: uladder-worker, ladder-auto, ladder-records, ladder-client = 23 PASS / 2 FAIL of 25. Both failures compare SQL text with LF against checked-out CRLF migration files (0004, 0005).
- Second batch: ladder-ranks-1119, ladder-live-1019, ladder-top-decks-1124 = 18 PASS / 1 FAIL of 19. Failure is the same LF/CRLF comparison for migration 0006. No test skipped. These three failures are reported, not suppressed or counted as gameplay defects.
- Windows absolute import paths initially caused ERR_UNSUPPORTED_ESM_URL_SCHEME before execution. An uncommitted loader converts only drive paths to file URLs; tests and assertions are unchanged. Installed Chrome used because the documented Playwright binary is absent. Shell wrappers ending with Get-Content can return zero even when Node tests fail; counts above come from test logs, not wrapper exit codes.
- ONLY="래더 v3(사용자 11-17" node tools/check-logic.js: 1/1 PASS. Its state-only assertion misses the measured exhibition RNG consumption. All three failed schema comparisons were independently confirmed identical after newline normalization; test expectations were not changed.
- Raw logs/fixtures/screenshots: artifacts/review-ladder-*; all intentionally uncommitted. No production API requests, full rule-suite run, new fixed-behavior tests or changes to existing tests.

## Design handoff

Owner-facing proposal: docs/design/ladder-manager-expansion-2026-12-02.md. Preserve existing 10-team/27-game promotion league, unrestricted ladder salary and cosmetic-only rewards. Improve pre-series preparation and evidence-based decision recap before adding more modes. Current matches are against other players' snapshots controlled by AI; the server stores result summaries and does not re-simulate matches. Optional future competition restrictions are proposals, not current requirements or newly discovered bugs.
