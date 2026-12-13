# Editor .fopatch in roster mode: 0 skipped (fopatch-skip-1213)

Owner 12-13 (roster top priority): an editor-exported `.fopatch` opened in roster mode showed "건너뛴 항목 102건".

## Cause (measured on newGame(6) at day 732, roster world `rsSeed(2027)`)
The patch's `data.xlsx` was the editor table (`rsSeasonBook(exlWorkbook())`), not a roster-mode workbook. Roster mode always builds a different world, so rows import as new players (non-id mode):
- 7 per club "정식 명단이 가득 찼습니다(68명)": no 등록 column, so every 육성 player registered as 정식 (clubs hold 75 incl. 육성).
- 32 "새 외국인 선수는 소속 구단을 함께 넣어 주세요": free agents (소속 없음) were exported; foreign FAs cannot be created without a club.
- 310 "스태프 N행: 일치하는 대상을 찾을 수 없습니다" (engine path): every staff row was sent, names from the other world never match.
- With the roster workbook: "X은(는) 고정 특성과 맞지 않습니다": fixed traits come from hidden values keyed by player id, so a recreated player can clash with an exported trait.

## Fix
- `rsPatchBook(title,author)` (22i): the editor patch copy and hub editor publish use `rosterSetWorkbook` (club players with 등록·병역·특성, standings/champion, staff photo sheet, ids), season = next one clamped to 2026-2028. The editor Excel import of the same workbook on the same save changes nothing (tested).
- `rosterSetApply`: 육성 rows register outside the 정식 cap (`RS_YS` set only during the call; `exlPlayerNew` checks `rsYsRow`/`rsYsPend`), then the existing ysRows pass makes them 육성.
- Staff: only rows with a photo; a name from another world falls back to the same club + role + order slot (`rsStaffPhotoRows`).
- 특성: clashing traits are left out with a note, not a row error.
- `rsSeasonBook` removed (only caller was the export).

## Not changed
- Foreign rows in a roster import draw main `R()` (already on main: 45 calls for 36 foreign rows, newForeign path). Left as is (RNG rule).
- A club whose file rows hold no foreign player keeps the roster world's own foreigners (existing design), so a user club with no signed foreigner gains them.
- Saves past 2028 export season 2028; very young players may fall outside the 16-45 age check there.

## Checks
- Rule `ONLY="[로스터 파일 12-13]"`: default and edited league (name, rating, contract, photo, logo, staff photo) -> 0 skipped, domestic 정식/육성 and foreign counts per club kept, edits and images land.
- `tools/check-roster-hub-1213.cjs` now asserts 0 skipped for the editor upload opened in roster mode.
