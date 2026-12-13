# delegate-defaults-1213

Base: main bffae1008 (merged). Scope: three new delegate areas only (draft, mvac = manager vacancy, rost = roster limits). The foreign-vacancy part was dropped; main's implementation is used.

- `AUTO_EASY_NEW` = draft/mvac/rost: on by default in easy mode, off in manual mode or when the user turned them off.
- draftDelegate: picks in recommended order. mgrVacDelegate: hires like AI. rostDelegate + ysDelegate: trims the 1st-team/registered/developmental (YS_MAX) overflow with the AI rule (lowest relKeep). All new randomness uses withRng(rngHash(...)); main R() count is unchanged (test checks __rngState).
- Tests: 4 `[위임 12-13]` tests in check-logic.

## Measure (tools/check-delegate-1212.cjs, seeds 11/22/33, 5 seasons, easy mode)

| | before (main) | after |
|---|---|---|
| forced Continue blocks | 22 (draft 15, no-manager 6, roster-max 1) | 0 |
| GM fired | seed 22 in 2030 | none |

## Checks
- Build, static OK. `ONLY="위임"` 85 tests, 4 fail (멘토위임 x3, 스카우트팀장 12-01): same 4 fail on main.
- `ONLY="12-11"` 133/133. `ONLY="11-09b"` 2 fail ([리뷰 13 12-02 미계약 FA 보상], [delegate-fa-1213]): both fail on main.
- check-same-output vs main engine: PASS.
