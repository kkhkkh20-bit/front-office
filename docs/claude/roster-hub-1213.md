# Roster hub (roster-hub-1213)

Owner 12-13: publish/download `.fopatch` rosters inside the app.

## Server (`worker/v1/rosterhub.js`)
- Storage: R2 `env.ROSTERS` if bound, else the existing cloud-save bucket `SAVES` (`fronttime-saves`) under `rosters/`. Rows in D1 `roster_hub`, `roster_reports` (created on first use; also `migrations/0009_roster_hub.sql` and admin migrate). No new binding required.
- Routes: `GET rosters?sort=pop|new&q=&page=`, `GET rosters/ID[/file|/cover]` (public), `GET rosters/mine`, `POST rosters` (multipart meta/file/cover), `DELETE rosters/ID` (author), `POST rosters/ID/report`; admin `GET admin/rosters`, `PUT/DELETE admin/rosters/ID` (CUP_ADMIN).
- Limits: file 20 MB, cover 160 KB (PNG/WebP/JPEG magic), 5 upload tries per device per 10 min, 5 uploads per player per day, 20 active per player. Zip central directory must hold manifest/identity/players.json; photo count is computed by the server.
- Sanitising: whitelisted meta (title 2-40, desc 200, tag real/fiction/fantasy, season, counts clamped, cup bad-word filter, markup/control/invisible stripped). Responses carry only `publicItem` fields; author = nickname. No player/device ids, tokens, IPs, even for admin.
- Reports: one per player; 3 reports hide the item (`hidden=1`) until admin review. Admin "다시 공개" clears reports; "내림" sets `hidden=2`. `DELETE /player` removes the player's uploads and reports.

## Client (`src/ui/players/72j_roster_hub.js`, CSS `92_roster_hub_1213.css`)
- New game › 로스터 모드 → 받고 시작 validates the file, stores a local copy keyed by public item ID and opens the team picker on a clean import. Warnings and 더보기 → 미리보기 show the review screen. 더보기 → 파일만 받기 downloads a portable copy. 내 로스터 replays the local file or shows a preview when the user selects its title. 로스터 만들기 separates the season and workbook controls from browsing. 올리기 packs the previewed world (patchPayload + `rosterSetWorkbook(ids)`).
- Editor › 파일 받기: tabs 파일 / 로스터 공유소; '공유소에 올리기' next to '패치 파일로 저장'. 적용 전 확인 → `patchOpenFile` -> 패치 적용. 올리기 = patchPayload + `rsSeasonBook(exlWorkbook())` (same as the file export with 엑셀 사본; drops the workbook if > 20 MB).
- 패치로 새 게임 links to the hub. Ladder admin page has a 로스터 공유소 검토 panel.
- Offline/503/static file: message only; file export/import untouched.
- [Creator workflow](roster-studio-1214.md) adds links on public items. The fragment `#roster=FO-r` plus 12 hex digits only exposes a public ID. Both title screens show 공유 로스터 보기 for valid links. The first click requests public metadata. Opening the roster remains a separate action. The link generator omits the query and any existing fragment, and hub search accepts same-origin links.

## .fopatch start block + balance (owner 12-13 follow-up)
- New game started from any `.fopatch` (patch new-game `patchApplyUI` title branch, roster mode `rsApplyData` with `data.patch`) gets `markEdited('patch')`; `editedBlock()` then returns one-line `EDITED_PATCH_MSG` (ladder/cup screens already show editedBlock). Applying a patch to the current save is unchanged: cosmetic-only stays eligible, rating/contract edits mark as before. Old games started from a .fopatch before this change are not marked (no reliable marker).
- `src/engine/players/22j_roster_bal.js`: `rosterBal(g)` (club strength = mean ovr of top 26; avg, stars ovr>=62, spread) and `rosterBalTag(b,ref)` std/boost/fantasy vs `RB_REF` (6 default worlds). `patchPreview` adds `bal/bal0`; roster preview adds `bal/bal0/patch`. Hub publish sends `meta.bal {a,s,d}` -> D1 `roster_hub.bal` ("a,s,d"; uploader-computed, display only). Rule test `ONLY="로스터 공유소"`.

## Checks
- `node --test tools/test/roster-hub.test.cjs` (worker, fake D1/R2).
- `CHROMIUM_EXECUTABLE_PATH=... node tools/check-roster-hub-1213.cjs` (needs `bash build.sh`; routes /api to the real worker in-process).

## Posts and discussion (2026-12-15)

- Migration `0010_roster_threads.sql` is also bootstrapped via `rosterStatements`. It adds text and attribution, comments and reports. Older posts still show their teaser. The first 200 characters summarize a new 3,000-character post.
- `GET rosters/ID/comments?before=...` returns a fresh post, its public parent and six newest public copies, plus a page of 20 comments. A bearer token adds ownership flags. Only visible posts can be read. Never cache this response. Public list counts may trail by the list cache interval.
- `PUT rosters/ID` edits body only. `POST rosters/ID/comments`, `PUT` or `DELETE .../comments/CID` and `POST .../comments/CID/report` require the device account. Limit each comment to 500 characters. Three distinct reports take a comment out of public views until moderation under `admin/rosters/comments`.
- A library record keeps the source post ID through saving, copying, closing and reopening. Uploading remains explicit. The server resolves public author and title by ID, never from user-submitted labels. Editing an exported file on another device does not provide verified ancestry. Deleting the original removes its discussion, leaving independent copies playable.
- Run `node tools/check-roster-threads-1215.cjs` after building. The browser test keeps all posts in a local, disposable instance.

See also the [creator guide](roster-guide-1211.md) and [data entry notes](HANDOFF.md#roster-inputs).
