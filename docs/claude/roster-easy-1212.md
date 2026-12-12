# roster-easy-1212

## Before (main a918327c)
One sheet `#sheet` (`UI.edr`, 72b_editor.js) with 8 chip tabs + a 선수 tab:
| tab (`UI.edr.v`) | view | write path |
|---|---|---|
| 선수 능력 표 `grid` | edrGridView: ratings/pot per club, display scale | edrGrid -> edrPlayer |
| 선수단 내보내기/가져오기 `bulk` | exlBulkView (72c): one club, ID-only sheet | exlBulkPreview (draft, row errors, whole-file reject) -> exlBulkApply (no undo) |
| 구단 `team` | edrTeamView | edrTeam |
| 편집 기록 `log` | edrStatus + edrLogHtml | - |
| 엑셀 `excel` | exlView (72c): league workbook/CSV/template/zip, roster-file save | exlPreview (row errors skipped) -> exlApply (undo once) |
| 스태프 `staff` / 리그·구단 `identity` / 패치 파일 `patch` | 72d_patch.js | patch* |
| 선수 `p` | edrPView (per-player form, injuries, contract, move) | edrPlayer / edrMove |
Entries: player sheet 편집 (`edrBtn` -> `p:id`), settings card (`edrCard`), top-bar lock (72f_editor_lock, maps screen -> v).
Pre-game roster editor (72f_roster_editor.js, roster files) is separate and unchanged.
Overlap: `excel` and `bulk` both export/import players; first-timers had no start point.

## After
- Home `home` (default): 3 cards -> `tbl`, `xl` (= `bulk`, scope select can switch to `excel` 리그 전체), `patch`; wizard CTA `wiz`; status line.
- Top nav (shared `.subtabs`): 처음 / 게임 안에서 고치기 / 엑셀로 고치기 / 파일 받기 / 더 보기. 더 보기 (`more`) holds grid, team, staff, identity, log (+ `p`).
- Table `tbl` (72g_editor_easy.js UI, 22g_editor_table.js engine): pending `{id:{key:text}}`; 적용 = edtApply -> exlBulkPreview -> exlBulkApply (same validation, edited flag, ladder block). Cell errors from the preview map back to cells. Paste TSV (edtPaste), Enter/Tab moves, IME-safe (no render while composing), per-change undo (edtUndo). <=560px: card per player.
- EXL_BULK gains 투타 (`hand`) and 학력 (`edu`); exlBulkValueErr checks hand/edu/pos.
- Wizard `wiz`: 구단 -> 시작점 (current roster | empty template `exlClubTemplate`) -> 고치기 (table or Excel) -> 미리보기 -> 적용. Empty template uses exlPreview but blocks apply on any row error.
- Shortcuts: `edrBtn` (player sheet) and `edrPen` (roster table name cell) open `tbl:<id>`, row highlighted `.edt-hit`.
- Owner addition (via app session): club picker (home `homeT`, table `tbt`) defaults to the user's club and includes 자유계약 (`tid 'fa'`, isFree players). Columns 소속 (`team`, edrMove), 부상/부상 남은 일/회복/부상 체질 (`injNow` read-only, `injDays`, `injClear`, `inj`, edrPlayer). Club bulk keys go through the bulk sheet, the rest through edrPlayer/edrMove; all checks run on draft copies (exlDraft) first, so a bad cell blocks everything. Free agents have no 등번호/연봉/계약 columns.
- 51_table_pager skips `.edt-tw` (input grid scrolls sideways; column paging hid cells from Enter/Tab/paste).
- Lock mapping (72f_editor_lock) unchanged.

## Checks
Rule tests `[12-12 roster-easy 에디터 표]` x5. Browser: `tools/capture-roster-easy-1212.cjs` (SHOT=dir), `tools/check-editor-bulk-1212.cjs` updated for the scope select.
