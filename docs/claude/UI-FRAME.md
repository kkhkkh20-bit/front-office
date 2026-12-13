# UI frame (owner 12-13, style sheet v6/v7 approved)

Tokens and global component rules live in `src/css/zz_features/90_ui_frame_1213.css` (loaded last). New CSS must use them; `node tools/check-static.js` rejects raw px for font-size / height / min-height / border-radius in any CSS file not listed in `tools/data/css-raw-allow.txt` (files that existed on 12-13; never add to that list, remove entries as screens are cleaned).

## Sizes
- Heights: `--h-ctl` 24px PC / 28px phone for every button, select, L2 tab, L3 segment, icon button, pager, table row, roster band. `--h-bar` 30px for the L1 strip, panel header bars and PC menu rows.
- Exceptions: tags/rating boxes `--h-tag` 18px; phone bottom bar 52px + safe area; phone menu rows `--h-touch` 44px; icon circles `--h-icon` 16px.
- Type: `--fs-ctl` 12 (controls, table headers, meta), `--fs-body` 13 (14 phone) (body, table cells), `--fs-title` 15 bold (panel titles, L1).
- Radius `--r` 3px, `--r-sm` 2px. Spacing 4/8/12/16.
- Phone controls keep an invisible hit area of 44px via `::before`.

## Tabs
- L1 `nav.subtabs`: dark strip, active = lighter raised cell (`--fr-open`) + white text. No underline.
- L2 in-panel text tabs (`.seg.itabs`, `.stx-tabs`, `.ibx-tabs`): muted text, active = white text on a lighter chip. No underline.
- L3 segmented control (`.seg`): one bordered group, active = lighter neutral cell.

## Colour
- No coloured accent lines anywhere (no border-left/bottom bars, no inset box-shadow accents, no 2-3px bars).
- Selected / hover / "our club" = neutral lighter fill (`--fr-open` / `--fr-hover`). Team colour is not a highlight.
- Green only for primary buttons (`--acc-btn` = `--go`) and good values. Red/yellow only for values and status.
- Toasts: neutral panel with an icon, no side stripe.

## Phone
- Bottom bar: flat, active = lighter cell + white icon/label, grayscale icons, red count dot only.
- 메뉴 sheet: grouped list (same item names and order), 44px rows; PC rows `--h-bar`.

## Controls (FM-flat)
- Secondary/ghost buttons, selects, segments, pager, icon buttons: no border. Surface `--sf1` (one step lighter than the panel), hover `--sf2`, pressed `--sf0`.
- Segment = one filled track (`--sf0`), active cell lighter, no dividers.
- Primary = filled green (`.btn.primary`), danger = filled red only for irreversible actions; no border.
- Focus ring 2px only on `:focus-visible`. Borders only on typing inputs and tags/OVR boxes.

## Tables
- No ? inside column headers. Term help = `title` tooltip on the header text (dotted underline; long-press on phones).
- One ? in the panel header opens a glossary listing every term of that table.
- Headers sort on click (▲▼), stay sticky; the shared table wrapper owns scrolling.

## Wording
- No middle dot between a label and its count/rank: '주전 9명', '보통 6위'.
