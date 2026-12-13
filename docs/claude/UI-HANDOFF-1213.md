# UI handoff 12-13 (FM-style frame) — for the next UI agent

Owner wants a unified FM (Football Manager)-style UI: dense, intuitive, one frame for every screen. Owner judges by screenshots; reply to the owner in Korean.

## Where things are
- Frame CSS: `src/css/zz_features/90_ui_frame_1213.css` (loaded LAST via `src/modules.json`). Tokens at the top; later blocks are dated fixes.
- Second UI branch: `ui-p2-1213-ready` (ui-ref session): top bar slimming (record chips off PC, 검색·소식함·설정 + ⋯ menu), position/age own columns in FA/무적/외국인/트라이아웃/계약, roster # column + `rstList` status chips + 상태 filter, standings tint/form cells, `docs/claude/UI-FRAME.md`, check-static UI token lint. Merge it before starting new frame work.
- Roster table: `src/ui/players/36_roster_tab.js` — `slotRow/slotL/posLine` (구분 chip column), status chips column, name cell = face + name only.
- Screenshot tool: `SCREEN=<roster|inbox|gplan|club|foreign|free|calendar|stats|profile> node tools/ui-shots-1213.cjs before index.html <outdir>` (1366 + 390). Writes PNG + `-gap.json` (boxes above the table).
- Overlap sweep on the live site (uses a saved slot profile; noisy, treat hits as leads only): `tools/ui-overlap-sweep-1213.cjs desk|mob`.

## Tokens (do not add raw px; lint fails)
- Heights: `--h-ctl` 24px (28 on phones) for buttons/selects/seg; `--h-bar` 30px for L1/L2 strips and tabs; `--h-tag` 18 for chips. Touch exceptions: bottom bar 52, menu rows 44.
- Fonts: `--fs-ctl` 12, `--fs-body` 13 (14 phones), `--fs-title` 15.
- Colours: `--fr-head` strip, `--fr-open` #2e3a46 selected, `--fr-chip`, `--fr-hover`, `--fr-line`, `--fr-line2`.
- Ratings: ≤44 grey, 45–54 light grey, 55–64 yellow, 65–74 green, 75+ cyan.

## Owner rules (all decided 12-13, do not re-ask)
1. No accent bars (no green left/bottom lines). Selection = brightness (`--fr-open`), not colour lines.
2. No coloured button borders (green borders called tacky). Buttons are borderless, thin.
3. Two control heights, three font sizes only.
4. L1 tabs and the L2 strip are one continuous full-width band, same height and colour (fixed: `.fm2` = `--h-bar`, `--fr-head`).
5. No explanation lines under labels; help goes in a `?` tooltip. No `?` glued to table headers: hover title on headers + one glossary `?` per panel.
6. Tables: FM squad list is THE reference. No group rows between header and data (주전/백업 shown by the first 구분 chip column: starters filled by position line colour — C red, IF green, OF blue, DH ochre, P purple; others dark chip). Status = small stacked one-letter chips (부/정/이/명/불/관/군/외/신/F/연/원…), hover expands. Name cell = face + name only. Number, position, age are own columns. Traits column last. No vertical column lines. PC rows target ~22px.
7. PC: no page scroll, 8px air under the tab band. Phone 390: no horizontal overflow, no wasted space above/below tables.
8. Never fold or move menus unless the owner asks (mobile menu folding was rejected before).
9. Multi-line buttons (cards like star marketing options) must not get the one-line height (fixed with `:has()` rule) — check any card-like button.

## Open items (owner-visible, in priority order)
- Player profile: FM 4-column layout; phone profile still has a red header band and blue tab underline.
- PC roster rows ~30px → ~22px (shrink 사기 arrow, 컨디션 ring, 피로 bars); traits column pushed off-screen at 1366 (keep the 포지션 column — owner decided; make secondary positions small/muted instead).
- Foreign screen: 해외 스카우트망 panel (bottom right) select and text overlap.
- Inbox: "모두 읽음 / 옵션" row floats with empty space; align with the list panel header.
- Game plan (경기 운영): still older rounded cards; apply the frame (panel header strip, flat chips).
- Sweep every SUBS route at 1366 and 390 and send the owner before/after shots per screen.

## Deploy
Push to main deploys (no PRs/CI). Do not put `[skip ci]` in commit messages. Build before browser checks; `index.html` is never committed.
