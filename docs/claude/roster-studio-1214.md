# Roster round trips · 2026-12-14

[Player instructions](roster-guide-1211.md) · [Hub](roster-hub-1213.md) · [Previous Excel flow](roster-easy-1212.md)

## Imported seasons and team identity · 2026-12-15

- For custom starts, `rsClubHistory` counts distinct pre-start first-team seasons with appearances, by club. Totals, minor-league rows and covered generated history never add years. Affinity uses actual seasons and championships. `p.rsFran={t,y,n}` only replaces the pre-start count for that club in the cap rule. Zero is explicit. A blank reverts to observed seasons. Neither changes FA service.
- `rsInPlan` extends older templates when importing new columns. The tenure task permits one numeric field and identity only, defaults to excluding manual totals, and omits foreign players. Career rows subtract observed first-team lines, including mid-season transfers. Unspecified optional counters keep the known season sums and produce a note. Deliberately smaller totals still fail validation.
- The club owner is a new-game identity edit. Keep the live presentation-only importer isolated. Service months are optional and the legacy June default still round-trips. Existing custom names must not go through generated-name cleanup on reload.
- The preview opens `rseLib` in a separate draft for either a single club or all clubs. `선수 → 구단 경력` filters domestic, rostered players. The workbook still contains every player. Saving this copy must leave its source intact.
- In an existing custom save the table and the player contract popup both use `edrFranWhy`, `edtCheck` and `edrPlayer`. Only the count through `G.rosterSet.y - 1` changes. Reverting to automatic deletes the override. Never change `p.svc`, add generated historical rows or transfer a manual count to another club. Reject simultaneous team changes and respect editor and designation locks. The table, review and undo follow the normal edited-save rules.
- `tools/check-roster-tenure-1215.cjs` covers the older workbook, scoped enrichment, service changes, a shared file and the budget/limits screens, scoped preview shortcuts, live table edits, confirmation, undo, export and hard-mode locks. Use `ROSTER_SITE` for a packaged build. All fixtures are synthetic.

## Choose the right path

| Source | Destination | Contract |
| --- | --- | --- |
| A game started with a roster | Another new game | `rsPatchBook` uses the original season until that season's postseason finishes. The existing later-season export window still ends at 2028. Keep the original career to resume play. |
| A full exported roster and a newer Excel draft | A merged draft | Open the newer file first, then use 표 가져오기 → 내 로스터. Choose the 선수 sheet, the desired attributes and the players to update. |
| An external table or a worksheet from 작업용 엑셀 | A draft | `rsInPlan` computes changes against workbook rows. `rsInWorkPlan` stages additions before dependent rows. Only apply after the creator reviews the plan. |
| A table from a single player profile | That player's history | `rsHistoryPlan` supplies identity from the selected row. A team column normally means the historical club. Explicit conflicting identities and overlapping labelled season totals are errors. |
| Other creators' team files | One or more club slots | `rsTeamBundle` takes one source per numeric slot in the same season. Remove all chosen teams before adding any replacement. League results stay in the destination. |
| A local roster or file | An active career | `rsLivePreview` builds a presentation-only payload in a draft. Keep the existing roster, money, contracts and results. The separate full patch importer still has its own rules. |

## Research and table import

- `22p_roster_assist.js` builds a Korean request for a user-selected research tool. The game has no provider credentials, scraping endpoint or model calls. The user can copy a request or save it as text. The template ZIP also contains a generic request. No league data is bundled.
- `72r_roster_assist.js` handles delimited text, fenced blocks, Markdown and the existing workbook codec. Requesting an identity list is opt-in every time. It contains only the requested names, clubs and birthdays. The out-of-band correction message can quote a validation error. A user must choose to copy it.
- `rsAiWorksheet` emits only the current group, its requested period or registration columns and a separate instruction sheet. Re-import through the same partial task. A blank work row must never overwrite a player. `exlApplyStats` marks players with imported seasons but no explicit career in a preview-only `seasonOnly` set. Preserve this distinction in AI drafts, team contributions and hub copies. A career equal to one season can be intentional. Never infer it from the numbers.
- Bulk photos accept both `이름_YYYYMMDD` and `YYYY-MM-DD_이름`. A mismatched date cannot fall back to a name. In a multi-file contribution, each file resolves images in its own scope, then the bundle assigns unused paths. Only selected sources propagate patch restrictions.
- `rsTeamExtract` exports one club. Pictures default off. Exclude unrelated staff, images, league results and metadata. Use `구단 기준 목록` for scoped identity matching. A plain `기본 목록` on a one-team file would ask older builds to delete the other nine teams. The importer limits removals to the specified slot. The team picker suggests only unambiguous scoped contributions. Preserve unprovided staff jobs and logos in the destination.
- `rsAiPlan` whitelists columns before calling `rsInPlan`. Use the short list option if an answer cuts off. Preview club size changes even for valid CSV. Inspecting a draft never modifies it. Full replacement deletes the old club's players and records only after confirmation. Records-only keeps old values for empty cells, including zeroes. Missing filters are based on actual draft rows. A re-export can already contain a computed career total, so users can also request just career or prior-year corrections including existing rows.
- `rsAiLeaguePlan` changes the prior season separately. The regular-season order never determines the explicit playoff winner. Only unambiguous cities give a suggested team slot. Club renames carry players, other teams' historical club references, staff, the previous winner and the draft order in one undo unit.
- `rsSeasonApply` consumes the most recent 우승 연도 as a champion. Preserve it in `rseMergeMeta` when the file's champion cell was empty. `rosterSet.defaultRanks` identifies a file with no custom rankings. Never re-export default ranks as creator input for that same season. This would trigger a simulated postseason on a file that originally had no winner. Actual ranked files retain their postseason rules.
- See the [Korean forum draft](../cafe/2026-12-14-roster-ai.md) and [link entry](roster-hub-1213.md). Nothing here verifies an external source's facts, licensing or rights to redistribute content.

## Invariants for maintenance

- An old save can differ from its original roster in hundreds of randomly assigned morale values. Only when overlaying details or personality from a complete roster, include morale by explicit choice. Full roster starts and partial worksheets keep the provided morale. Search accepts space-separated terms and comma-separated alternatives. It preserves the global selection and reports any selected players outside the results. 검색 결과만 선택 narrows it. A filtered apply always rechecks the selected set without the search filter.
- Some editor controls keep pending values in the DOM through blur. `faceImageRefresh` updates registered portraits in place while an editor is open. `check-editor2-1208.cjs` forces a late photo during a multi-year offer and again just before applying a foreign contract.
- The local library stores files in IndexedDB. Saving a copy, opening a ZIP and downloading a file do not upload anything. Public posting is still an explicit hub operation. Use fictional samples for QA.
- Engine IDs belong to their own world. External table matching uses name, club and date of birth. Partial updates may narrow a unique name with a club or birthday. Never guess among homonyms. Photo references, worksheet row numbers and jersey numbers are distinct.
- `22o_roster_details.js` supplies the dynamic player columns to both editors. Keep generated repertoires automatic. A velocity-only edit does not pin pitches. Usage-only edits must preserve raw quality. An explicit complete snapshot replaces the pitch list as a unit.
- A 1군 career line includes its individual seasons. Game history stores the remainder to avoid double counting. Innings use outs. Keep regular-season order separate from the champion and include the roster's starting year in `clubPreEnd`.
- `rsClaimTeam` must preserve the selected club's imported players and staff by slot through appointment. Keep testing a different human club on reimport.
- A `.fopatch` start keeps its competition restrictions through library copies and merges. `rsOmitPictures` strips references and aliases as well as image data. A roster-mode patch needs its workbook.
- The single-file build embeds the spreadsheet codec. The split site loads the versioned codec from the site. Check both paths after editing the workbook reader.

## Local reproductions

Run the normal builds and project checks first. Run the checks below sequentially, with `CHROMIUM_EXECUTABLE_PATH` set to the local Chromium binary. All fixtures are synthetic.

```sh
JOBS=2 ONLY='로스터 제작 12-14' node tools/check-logic.js
JOBS=2 ONLY='로스터 AI 12-14' node tools/check-logic.js
ROSTER_OFFLINE=1 ROSTER_STRESS=1 node tools/check-roster-assist-1214.cjs
ROSTER_OFFLINE=1 ROSTER_STRESS=1 node tools/check-roster-collab-1214.cjs
ROSTER_SEASONS=1 ROSTER_STRESS=1 ROSTER_OFFLINE=1 node tools/check-roster-studio-1214.cjs
node --test --test-concurrency=1 tools/test/roster-hub.test.cjs tools/test/site-title-selection.test.cjs
node tools/check-roster-hub-1213.cjs
```

Set `SHOT` to a scratch directory for screenshots, downloads and the round-trip ZIP. For the split build set `ROSTER_SITE` to the built site directory and omit `ROSTER_OFFLINE`. Both the studio and assist tests block production API access. In online mode the assist test also checks the actual title's share-link entry with a local fixture. The separate hub test exercises local worker storage.
