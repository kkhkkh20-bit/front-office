# Digest performer attribution

Separate follow-up from main `ae56ee97cfe6c5b9099da0940f9bcc2e7ecb20b0`. Pending release `795103faf9d310c059703d394cbacbdd5aaded96` retains the same affected season-delta loops.

A player's absence from `G.dig.snap` meant a zero starting total. An April 9 waiver acquisition therefore received credit in an April 8 summary for all previous-club season statistics. The results sheet already aggregated the selected team's match boxes correctly.

Extract that existing aggregation into `wkPlayerTotals`. Results, digest mail and the home digest-card component now consume the same team/period box totals. Missing boxes contribute no invented statistics. Each consumer retains its existing thresholds, scoring, formatting and selection: mail/home require five batting PA, results require four. Layout, spoiler guards, actual season records, engine, save schema and gameplay RNG are unchanged. Saved mail retains its frozen body and original `ctx.tid`.

## Validation

`tools/check-digest-waiver-attribution-1122.cjs` plays three real former-club games, releases the batter on April 2, plays the user's April 8 game, submits an actual waiver claim, then resolves it through `wvDaily` on April 9. The acquired batter has 12 former-club PA, 4 hits, 1 homer and OPS 1.235, and zero new-club PA. The original mail/home incorrectly selected him; the original results sheet excluded him.

- Original source: RED, actual exit 1, eight attribution assertions failed across 1366/390 pixels (`red-home.log`).
- Final source: GREEN, actual exit 0, **30/30** checks (`verified.log`, `verified/results.json`). Production inbox and its actual results button are exercised at both widths, with screenshots. The home-card component is mounted directly for its visual check; the existing main overview route does not display that legacy component.
- Controls cover established players' exact box statistics, one actual post-acquisition game (4 PA, correctly below the unchanged five-PA summary threshold), a period containing both clubs' games, missing boxes, unrelated clubs, JSON-restored mail after changing employers, complete game/player state purity except intentional mail insertion, and zero gameplay RNG draws.
- Existing `modules.test.cjs` and `save-transfer.test.cjs`: **13/13**, actual exit 0 (`existing.log`). Build, syntax and whitespace checks passed.

Artifacts: `/workspace/work/digest-waiver-attribution-1122`; `after.html` is an external local review build (SHA-256 `e2ca0bf65e8ff8ce7ef00d45e71697cf4d297e8ae350d1c5f7881b4a33d33203`). Earlier expanded UI harness runs assumed the digest appeared in the main overview and that a sheet close button remained present after full-page routing; `verified` corrects those setup assumptions and supersedes them.

Command: `DIG_HTML=<review-build.html> DIG_OUT=<output-folder> CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium node tools/check-digest-waiver-attribution-1122.cjs`.

No long-season/full-suite run, generated index handoff, remote write, PR, merge or deployment. The adjacent `digestDiag` advice calculation still lacks a participating-team filter; `G.dig` has no recorded club ID, so deriving an old digest's employer safely needs separate identity handling rather than inventing it from the current employer. This patch changes performer totals only.
