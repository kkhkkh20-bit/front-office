# rest-rule-fix-1212 (cafe 12-12, 뤼롱)

## Three sources
- 포지션 배치도 (36_roster_tab fieldSVG): `gpShowDepth(tid)` = agreed game-plan lineup (lnR/lnL by the next opponent's starter hand), else `depth(tid)`.
- 휴식 규칙 rows (44d rrPanel): `depth(tid).ln` = the manager's own depth pick. With an agreed lineup the rows showed other players (the report).
- Game day: `gameSide` builds the manager's lineup from `depth(tid)` and runs rest checks (incl. `rrRest`/`rrBack` keyed on the slot) on the manager's starters; then `gpSideApply`→`gpLnApply` replaces it with the agreed lineup. Only plan starters moved to a new spot got the slot rule there.

## Engine bugs (user club with agreed lineup + rest rules only)
1. A slot rule hit the manager's starter, not the plan's: e.g. plan DH = manager's RF; the RF rule rested him in gameSide, so he missed the DH spot (repro test: 0/8 games at DH on old code, 8/8 fixed).
2. A plan starter at the manager's own spot: if gameSide had no backup it skipped him; plan starters resting in gpLnApply ignored the GM's named backup and wrote no rest log.
3. Streaks: a plan starter rested in gpLnApply never got his streak reset (n-rule could rest him several days in a row).

## Fix
- 47b `rrKey`: in gameSide a slot rule/backup applies to a player only if every agreed line puts him in that slot (true when no plan).
- 47d gpLnApply: plan starter at the same spot gets the rule check (`rrRest(...,c0=false)`, deterministic); resting plan starter's slot goes to the GM backup first; rest log; `s.gpRrLn` so rrTrack records the plan starters.
- 44d rrPanel reads `gpShowDepth`; a stored backup equal to today's starter is labelled "지금 주전 · 다시 고르세요" (not auto-dropped; engine never uses it since he is the rested starter).
- No main R() change (rrRest/rrOver use withRng; c0 draws unchanged). AI, world build, no-plan games unchanged.

## Repro
Test `[휴식 규칙 12-12 계획 라인업]`: mid-season, plan = bench X at SS, manager's RF Y at DH; rules SS fat 80% + backup, RF fat 80%; X/Y/M at stamina 60%.
UI capture: `REST_SHOTS=<dir> node tools/capture-rest-rule-1212.cjs`.
