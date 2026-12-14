# Roster round trips · 2026-12-14

[Player instructions](roster-guide-1211.md) · [Hub](roster-hub-1213.md) · [Previous Excel flow](roster-easy-1212.md)

## Choose the right path

| Source | Destination | Contract |
| --- | --- | --- |
| A game started with a roster | Another new game | `rsPatchBook` uses the original season until that season's postseason finishes. The existing later-season export window still ends at 2028. Keep the original career to resume play. |
| A full exported roster and a newer Excel draft | A merged draft | Open the newer file first, then use 표 가져오기 → 내 로스터. Choose the 선수 sheet, the desired attributes and the players to update. |
| An external table or a worksheet from 작업용 엑셀 | A draft | `rsInPlan` computes changes against workbook rows. `rsInWorkPlan` stages additions before dependent rows. Only apply after the creator reviews the plan. |
| A table from a single player profile | That player's history | `rsHistoryPlan` supplies identity from the selected row. A team column normally means the historical club. Explicit conflicting identities and overlapping labelled season totals are errors. |
| Another creator's team file | One or more club slots | `rsTeamPlan` requires matching seasons and numeric club slots. History for the league stays in the destination. |
| A local roster or file | An active career | `rsLivePreview` builds a presentation-only payload in a draft. Keep the existing roster, money, contracts and results. The separate full patch importer still has its own rules. |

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
ROSTER_SEASONS=1 ROSTER_STRESS=1 ROSTER_OFFLINE=1 node tools/check-roster-studio-1214.cjs
node --test tools/test/roster-hub.test.cjs
node tools/check-roster-hub-1213.cjs
```

Set `SHOT` to a scratch directory for screenshots, downloads and the round-trip ZIP. For the split build set `ROSTER_SITE` to the built site directory and omit `ROSTER_OFFLINE`. The studio test blocks production API access. The separate hub test exercises local worker storage.
