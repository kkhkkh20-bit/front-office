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
- FM-style entry (owner 12-12): top-bar lock -> pencil (72f). `A.edrLock` drops `#edr-menu` under the pencil (72i edrMenuDraw); first item = this screen's editor via `A.edrMenuGo('main')` (edrLockTarget; player sheet -> `pp:<id>`). First use shows the edrAck confirm in the menu. Menu also: 우리/shown club 편집, 숨은 값 보기, 선수단 한꺼번에 고치기 (`home`), 편집 기록.
- Player popup `#edr-pp` (72i): centered modal over the dimmed player sheet (own overlay, survives sheet re-renders), tabs 기본/능력/성격·멘탈/몸·부상/특성/포지션/계약, dense label|number rows (edtInput, own pending UI.edrPP), live overall, hint line on focus, 되돌리기/취소/확인. Apply = edtApply (same checks). 390px: full screen, tabs scroll inside.
- 숨은 값 보기: `G.cfg.reveal` (edrRevealSet marks edited; hard mode never shows). scoutReport = scoutReportBase + edrRevealRep (base always runs: same calls). curView skips the foreign estimate when on. Player sheet card `edrHiddenCard` (72h): values open the popup on that field; presets + undo.
- Undo: session-only snapshots (EDR_UNDO, edrSnap/edrUndoLast), not saved. Presets edrPreset (prime/young/heal/vet via edrPlayer), club presets edrClubPreset (even/boost).
- Club money for any club (edrTeam): + debt (reduce/clear only, loans scaled), tpop (t.pop x100), sponX (t.sponX 50-200%, applied at the end of sponPay; absent = unchanged), owner (t.owner), gRank/gFan (user G.goals only), fac.<k> (t.fi.it / G.fac, lv recomputed). Read-only cap room (edrClubMoney).

## Player field audit (owner 12-12)
| Field | Shown in game | Editable before | Editable now |
|---|---|---|---|
| name, age, no, pos, hand (th/bt), school, edu, nat | yes | name/age/no/pos via 선수 편집; Excel | table 기본, popup 기본, Excel |
| ratings r.*, pot | estimate (scouted) | grid, Excel | table 능력, popup, Excel; true values with 숨은 값 보기 |
| pop (인기/명성) | indirect (all-star, FA) | no | popup 기본 |
| mor (사기) | yes | no | table 성격, popup, Excel |
| pers.pro/amb/loy/temp | scouted text only | no | table 성격, popup, Excel (3-20) |
| mentalOf/consOf (멘탈·꾸준함) | derived | no (hash + pers) | read-only, follows pers |
| injury (injOut), inj 체질, fat 피로 | yes / hidden / yes | no | table 몸, popup, Excel (inj, fat) |
| sty traits | by scout skill | no | table 특성, popup toggles, Excel. No per-trait "discovered" flag exists; fixed traits (playStyleFixed) are read-only |
| pexp position experience | 수비 위치 | no | popup 포지션 (px.<pos>, 0-100) |
| sal, yrs, multi, copt, svc, rsy, fEnd | yes | contract fields in 선수 편집/Excel | table 계약, popup, Excel |
| mil, milY (병역) | yes | Excel league sheet | table 계약, popup, Excel |
| season lines p.hist | yes | no | 기록 지우기 (this season, non-import) |
| photo | yes | league Excel only | unchanged (league Excel) |
| team (소속) | yes | team move in 선수 편집 | table 기본, popup 기본 |

## Checks
Rule tests `roster-easy` x11 (table, personality/traits, military/records, reveal toggle, presets/undo, AI club money through a month of sim, popularity/positions); `editor-lock` updated for the pencil menu. Browser: `tools/capture-roster-easy-1212.cjs` (SHOT=dir), `tools/check-editor-bulk-1212.cjs` updated for the scope select.

## 12-12 additions (cafe)
- 구종 tab: edrArsenal(id,{list:[{k,q,u}],fbU,velo}) writes p.ars/p.fbU/p.velo; 48_sim_traits pitchOwnK/arsenal/pitchProfile read p.ars (absent = hash arsenal, so unedited worlds are unchanged); peMix weights by use. Max 6, shares normalized to 100.
- 모기업: edrTeam pName/pHealth -> G.ownership.clubs[tid].parent (ownershipInit first if missing).
- 영구결번: edrRetNo(tid,{no,name}|{del}) rows ed:true in retNosOf books; not disc (no cap); lore numbers view-only.
- 통산 WAR: Excel 기록 column WAR -> h.impWar on import rows; counted only by careerOf(p,true) (career displays), never warOf (salary/awards/HOF).
- Staff: PATCH_STAFF mgr/coach gain sal [30,3000], yrs [0,5]; Excel staff sheet picks them up. Club move for staff is NOT supported (hiring flow owns slots/clans).
