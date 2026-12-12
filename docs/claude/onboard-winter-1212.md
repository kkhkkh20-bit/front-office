# onboard-winter-1212

Home card "첫 겨울 할 일" for winter-start games (G.tut.win). Logic: `winOn()` / `winSteps()` in src/engine/progression/28_mail_tutorial.js; render: `homeWinPanel()` in src/ui/home/06_home_workspace.js; phase hook in src/ui/components/55_guide_bar.js.

## Steps, deadlines (from the rule that runs them), hand-off

| # | step | window | source | 직원에게 맡기기 |
|---|------|--------|--------|-----------------|
| 1 | 보류 명단·방출 | start → 11/25 | TUT_W hold check (KD(11,25)) | winHoldAuto (existing; not in hard) |
| 2 | 외국인 재계약 | 12/1 → 1/31 | contractStart 12/1, confirmContracts KD(1,31) | AUTO `fre` |
| 3 | FA 시장 | G.fa.openDay → 1/25 | faAnnounce/openDay, faClose KD(1,25) | none (단장 직접) |
| 4 | 외국인 영입 | 12/1 → 개막 | foreignOpen | none (단장 직접) |
| 5 | 연봉 협상 | 12/1 → 1/31 (맡기면 1/5) | contractStart, autoConfirm, KD(1,31) | AUTO `sal` |
| 6 | 스태프 점검 | now → 개막 | manager required before opening | AUTO `cvac`/`svac`/`scout` as needed; manager hire: none |
| 7 | 2차 드래프트 | SD_OPEN 11/12 → sd2.exp-1 (odd years) | 94_second_draft | none. Existing fallback: ops team submits protection list at deadline (sdStart), unanswered pick skipped |
| 8 | 캠프 준비 | now → 1/24 | sprcAutoUser on camp-1 | none. Existing fallback: ops team books cheapest open sites on 1/24 |

Status: done = completion check; doing = window open now; todo = window not open. `by:'운영팀'` when fre/sal is delegated but not yet done.

## Other changes
- Card shows until all steps are done or opening day (was: winter guide ended at camp). Saves with G.tut.done or no G.tut.win show nothing.
- TUT_W `go` now completes on opening day; classic in-season steps med/dev/lineup follow (post: skipped silently if already done). lineup uses new flag tutFlags.lineupS (roster tab during season).
- Collapse: G.cfg.winFold. No migration, no RNG.
