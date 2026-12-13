# cash-flat-1213: user cash stuck at a negative value

Report: user club cash -25.35억 unchanged for several seasons (Nov 2035, 창원 앵커스, d841b42).

## Cause (bug, parity)
Settlement (08_season_events): deficit support = min(gap - selfCover, supCap). Self cover only takes cash above 30억, so at cash <= 30억 support equals the gap and net = 0.
AI clubs then get "부채 정리" (45% of debt; full clearing from unused room when payroll is affordable), but it was `t.id!==ME()` only. User negative cash therefore never moved.
In-season `aiOwnerBail` stays AI only (owner 11-24 "slightly favourable", unchanged).

## Fix
- `finDebtRelief()` (19_budget) is the shared formula; settlement uses it for every club after world build (`WORLD_BUILD<=0`), so new worlds are unchanged.
- `budget()` adds the same relief to `endCash` and returns `relief`; 재정 전망 settlement rows show "모기업 지원(부채 정리)".
- No R() added/removed (the existing `t.cash<-3000&&R()` neglect roll now sees the relieved cash for the user, like AI). No save migration needed.

## Sims (3 seeds x 10 seasons, easy progress, team 9, measure-longrun-1212 + extension)
"user" = club the user ran at the year boundary (delegated runs change jobs).
- before: user settlements with negative cash 5, flat 1 (seed 11, 2031 수원 -28.4억 -> -28.4억, support 150.9억 = gap). AI negative 69, flat 0.
- after: user negative 2, flat 0, both relieved to 0 (seed 22 2029 -20.7 -> 0; seed 33 2035 -9.7 -> 0). AI negative 70, flat 0.
- Cash 0..30억 in a deficit season stays flat by design for both (before: user 11/11, AI 55/69; after: user 7/7, AI 62/73).

## Tests
`ONLY="cash-flat 12-13"`: repro (fails on main: support 8000 = gap, cash -25350 unchanged) and parity + forecast test.
