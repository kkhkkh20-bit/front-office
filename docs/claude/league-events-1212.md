# League calendar supplements, 2026-12-12

Branch: league-events-1212-ready. Base: origin/main 6128b88b2.

Existing coverage (searched before editing): spring/exhibition games in 97_spring_camp; opening/Children's Day attendance, Memorial Day uniforms and Liberation Day in 95c_league_cal; blended fan/player evaluations and recommendation rosters in 91_league_events; interim fan votes and derby results in 93b/93c; postseason media day in 80_media_day.

Supplement only: opening entry announcement and ceremonial pitch, May 3–5 special uniform notice, fan-vote opening and existing interim results mirrored into inbox/league feed, existing player-evaluation/recommendation roster announcement, derby-result mirror, deadline-day notice, standings special 14 days before season end, and neutral postseason media-day coverage for both clubs (including AI-only matchups).

Attendance demand: opening +2%, May 3–5 +4%, June 6/August 15 +2%. Multiplies the real attOf demand before its existing capacity clamp, for every home club. Disabled before opening and in next-season projections so initial budget locks remain identical. These are small game settings, not empirical estimates. No new main RNG calls. WORLD_BUILD disables all supplements. Lazy year-scoped event markers are RNG-free and idempotent; dated announcements are not backfilled; an existing derby result can be mirrored once.

Validation results and capture paths are recorded in HANDOFF.md.

## Verification

Heavy checks ran sequentially. Build (HTML + engine), static, feature rules (2), `ONLY="12-11"` (129), `ONLY="11-09b"` (29) passed. The first direct world comparison found an initial budget lock change (35920 -> 35931); preseason/next-year projection gating fixed it. Build/static/feature rules were rechecked after that fix; already-passed broad groups were not restarted, per CLAUDE.md.

`FOREIGN_MARKET_BASE_ENGINE=/tmp/league-main-engine.js node tools/check-foreign-market-baseline-1124.cjs` passed complete initial save identity and main RNG (1511372 calls, next 0.6247502127662301). The main reference engine was reconstructed by substituting the two changed engine module bodies with their exact origin/main versions; both source bodies matched the generated engine verbatim before substitution.

`check-same-output` reports the first difference at opening for all three seeds. Initial world/draft/setup hashes match the stored baseline. Opening call counts match (1678504 / 1646742 / 1683268). State changes at opening are intentional new announcements and attendance accounting. The stored baseline also has an existing main divergence after play: seed 11 opening baseline aacf02b9cd852228 vs unchanged main d4e292e484016ef1. No baseline was rewritten.

`LEGEND_CHECK=1 BASE_ENGINE=/tmp/league-main-engine.js node tools/check-same-output.cjs`: PASS same pre-play output and main RNG (3 seeds, 5 stages each), including the next draw through opening +40 days. This permits intentional post-play save differences only; initial world/draft/setup hashes remain strict.

`node tools/check-league-events-1212-ui.cjs`: PASS 1366×768 (document 1366×768) and 390×844 (document 390×844). Inbox contains the opening ceremonial-pitch announcement. Captures `artifacts/league-1366.png`, `artifacts/league-390.png` were opened and visually checked; no desktop page scroll or mobile horizontal overflow. Generated HTML/engine and captures are not committed.
