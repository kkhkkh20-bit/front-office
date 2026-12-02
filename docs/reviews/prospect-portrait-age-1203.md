# Prospect portrait age audit — 2026-12-03

Base: engine-1201 commit 2354abd, fast-forwarded into codex/engine-rules. No deployment.

## Cause and scope

The school family concatenated six school photos, **60 general pro photos**, and 300 AM_FACES. Its existing exclusion set covered only 27 near-duplicates. It did not filter mature-looking photos borrowed from the pro catalog. Several source slots, especially 41, visibly reproduce the reported elderly-prospect appearance. The exact reported Han Seo-jun save was not supplied, so that player's precise source slot is unverified.

All 366 school sources (including all 300 AM_FACES) and all 260 FACE21 amateur sources were captured and visually reviewed. Excluded 32 mature-looking school/pro slots and 86 amateur slots (7 mature-looking, 79 too juvenile for the requested early-twenties adult appearance). This is an art-direction assessment, not an assertion of actual age. Index lists and capture coverage are in prospect-portrait-age-1203.json. AM_FACES required no new age exclusions; the earlier duplicate exclusions remain.

## Saved identity behavior

- Never remove or reindex catalog entries; pro/staff uses of those source files remain intact.
- School allocation retains every eligible saved slot and its existing hash/balancing rule. Removed the roster-object-only cache guard so a newly loaded invalid assignment is revalidated even with an identical roster object.
- Amateur allocation filters new choices. An excluded saved FACE21 slot repairs only that player's entry with a deterministic ID hash, even after drafting. Valid saved slots, custom images, staff maps and other families are preserved.
- School amDep identity still persists through promotion/drafting; cap and jersey continue using the existing school/team renderer.
- faceSVG sends only persona objects to face7Src. All 255 real draft candidates produced zero staff-route calls. No coach/staff route leak was found in this test game.

## Evidence and validation

- tools/check-prospect-photo-age-1203.cjs: actual Chrome renders, seed 12032026; before and after capture both **58 schools / 1,512 roster entries / 255 draft candidates** (195 school, 60 amateur).
- All 58 after-school contact sheets and all six draft contact sheets visually inspected. Each school contact sheet extracts every roster row's rendered image, including internally scrolled rows. The JSON records player IDs and after-slots. No excluded after-slot, broken photo or uncaught browser error.
- Actual school page at 1366x768: no page scroll. At 390x844: no horizontal overflow.
- Old-save slot 41 -> 272 comparison is explicitly labeled as a controlled fixture, not the reported save.
- Evidence remains uncommitted: artifacts/prospect-age-1203/index.html, before/, after/, coverage.json, source-counts.json, old-save-repair.png.
- Build PASS: node tools/build.cjs; node tools/build.cjs --engine-out dist/engine.js. Untouched index.html line endings retained; normalized content exactly equals the generated build.
- Static PASS: 11,357 declarations, problem-free.
- Full newGame state/main RNG baseline PASS: main16c369cd, 1,511,372 calls, unchanged hash and next RNG value.
- ONLY="11-09b" node tools/check-logic.js: **15/15 PASS**.
- node --test tools/test/prospect-photo-age-1203.test.cjs tools/test/portraits27.test.cjs: **11/11 PASS**, including six new regression tests. Existing duplicate-count expectation updated 27 -> 59 with an explicit reason; no weakened behavior assertions.

## Limits

This certifies the captured initial world and source catalog, not every historical user save or future season. Save-repair tests exercise the excluded slot range, idempotence, preserved assignments, main-RNG isolation, browsing-order independence for amateur repair, and drafted identity. Player ages and game simulation rules were not changed. Existing white-cap recoloring edges are visible in some screenshots and are outside this age-selection fix.
