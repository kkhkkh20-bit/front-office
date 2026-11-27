# PR355: independent regular-season title reactions

Base: `bba127726572279226d8ed02c1d9ca22ed50ed80` (current main at preparation).
Original approved PR355: `8817f0554e9c895be3ec7bb7c03578e64b86ae6f`.
Both the original PR and shared test-only repair `4319290ec23370492745434b532d27526127aba1` are retained as normal merge ancestors. No other pending feature branch was imported. The original stale STATUS and generated HTML were resolved to current main; generated HTML is built for validation and excluded from this source handoff.

## Scope and behavior

- Only the original three engine media files implement the feature: `52_interviews.js`, `81_fan_talk.js`, `91_league_events.js`.
- Once the official regular-season first-place seed is confirmed, the owner congratulates the club, fans react, and the GM can answer one preparation question with three choices. The next-day article uses the existing interview screen.
- The user's support decision is **messages only**. No grants, cash, expenses, player morale, owner trust or fan/press numerical bonuses are added. Existing title article effects and existing reporter relationship behavior remain intact.
- Pending tiebreaks, unseen results, live games and saved commentary defer optional reactions. Receipts are scoped by season and champion club; JSON reload, retries, old saves without receipts, season-end rebuilding, resignation and transfers are tested.
- The preparation flow uses its own seeded RNG; ordinary caller RNG is preserved. Original qualification/elimination articles continue after optional reaction failures.
- One short November 23 in-game patch note describes the visible feature. Existing patch IDs and notes remain unchanged.
- `src/modules.json` order was inspected: interviews load before fan reactions and league events; all calls run after module loading. No module order, save loader, core, simulation or finance code was changed.

## Reproduction and verification

Full local logs are under `/workspace/work/regular-title-independent-1123/`; selected receipts are preserved in `evidence/`. Screenshots here are from this independent build, not the original PR's historical runs.

- Before implementation: the actual approved-base engine fails `Official first place should receive owner congratulations` (`before.log`).
- After original feature merge: all 22 engine boundary, financial parity, caller-RNG, expiry, historical-season, club-identity, rollback and retry checks pass (`after-engine.log`, exit 0).
- The financial comparison now uses the frozen current-main base above rather than old `038176f8`; no expected amounts or numerical assertions were replaced.
- A separate full-state comparison verifies unchanged ordinary interviews across answering/publication, refusal and expiry. Initial diagnostic comparisons differed only in `G.amBootMs` (world-build elapsed milliseconds); a common fixed `Date.now` removes that non-gameplay timing variance without omitting any state fields. All three final comparisons pass (`legacy-parity-fixed-clock.log`, exit 0).
- Actual owner/fan mail and interview interactions pass at desktop 1366 and mobile 390, including all three answer buttons, question/answer transition, queued article, no page errors and no horizontal overflow (`ui.log`, exit 0). Fixtures prepare the championship state with engine functions; these are not claims of manually playing an entire season through the UI.
- Formal builds: `bash build.sh` and `bash build.sh --engine-out dist/engine.js` succeeded. Static checking passed with 9,123 declarations.
- Full unit execution: 153 passed and the packaging test failed with `ENOSPC` while creating its temporary asset directory; no assertions were changed. The same unmodified `tools/test/site.test.cjs` then passed 1/1 using a task-specific `/dev/shm` TMPDIR (`site-unit-after.log`, exit 0). This covers all 154 tests; the first resource failure remains recorded.
- Related rules pass: title articles 2/2, interviews 4/4, media-day 3/3, existing 11-09b rules 4/4 (`related-rules.log`). Existing comment-context checks pass with 33 PASS labels; comment-boundary checks pass 8/8 (both exit 0).
- Strict three-season simulation: `STRICT=1 SEED=19 TEAM=6 node tools/check-sim.js 2029` ran once, reaching January 1, 2029 in 595 seconds with no errors or abnormal values (`strict3.log`, exit 0). Engine SHA256 stayed `acda0cb8b54551c3e0cac307ee938cf5bbcbf5884dedf49fd72e721b13ae00df`. The checked HTML SHA256 was `f0ba3e8f16c2536242c9b4de64f674f71cbc36d12295dcb7b6475531e502ea6f`.

## Limits

Local QUICK and the complete `tools/check.sh` are not run for this independent handoff. Required GitHub checks remain intact and are not claimed passed locally. No push, PR-state change, main merge or production deployment was performed by this agent. Remote CI and merge/deployment review belong to the parent release owner.

## Main synchronization before PR355 shipping

The reviewed head `0483bbfb91f5f02b60be264973e9f7c8c79bc559` had dedicated GitHub run [45052786251](https://github.com/kkhkkh20-bit/front-office/actions/runs/45052786251) completed successfully. New-head CI is required again after synchronization; that earlier result is not presented as the new head's CI result.

Normal merges now include main `ed21d3a7c567e47f87bcaf80538e089c6bada789` and then `b16440b127b08d33060cf41791d1e929e1287f39`, retaining merged PR350/353/351. The only conflict was the first PATCH entry; both the existing postseason item and this regular-title item are retained. All 13 affected product paths from PR350/351/353 remain byte identical to main. This PR still adds only the original three media engine files and one patch-note item relative to that main.

The engine and loading-order sources are unchanged from the previously reviewed head. Actual before/after engine SHA256 is identical (`acda0cb8b54551c3e0cac307ee938cf5bbcbf5884dedf49fd72e721b13ae00df`), so the original once-only strict three-season result (595 seconds, exit 0) applies to this exact engine artifact; no redundant long simulation was run.

After the final main synchronization, both formal builds and static checking (9,130 declarations) succeeded, and actual regular-title mail/interview UI passed again at 1366/390. The 22 engine boundary checks and the actual PR353 single-HTML desktop/mobile regression passed before the last UI-only PR351 merge; their affected engine/home/inbox paths are byte-identical afterward. Receipts and the exact preserved-path/engine comparison are in `evidence/main-sync/`.

One initial verification command never started because sandbox marker creation encountered ENOSPC (exit 101). Only this agent's rebuildable engine copies were removed, and the release owner cleaned completed duplicate site artifacts. All reported build and test successes are from later completed commands. Generated `index.html` is excluded from this source handoff; deployment must rebuild from these sources.
