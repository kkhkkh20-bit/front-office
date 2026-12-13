# HS system audit (12-13, branch hs-audit-1213)

## Sweep
`tools/hs-sweep.cjs` (headless, dist/engine.js) + `tools/hs-sweep-ui.cjs` (renders every HS screen from saved snapshots in the built index.html).
Paths x seeds 1,2 (12 runs, ~15 simulated seasons, ~2 h CPU):
- a: new game -> resign at once -> HS director 2 seasons
- b: pro GM 1 season -> resign in October -> HS director 2 more seasons
- c: HS director -> pro job offer accepted July of year 2 -> pro to the end of year 3
- d: pro GM 3 seasons, HS league in background (both seeds got fired in Oct of year 2 -> unemployed)
- e: director under stress (fee 70, 3 assistants, account -3000, policy ask every month, paid camp)
- f: director quits in June, applies elsewhere next year
Probes every day: exceptions (thrown or swallowed by console.error), stalls (blocker), permissions, roster counts (hsdSquad / hsfMembers / hsqMembers / hsqSquadRaw), pipeline integrity (unknown school, id both amateur and pro, past graduation, seniors missing from the draft class, schools without a coach), NaN money, old decision mail.
Every 2 months: JSON save -> parse -> migrateDraft (as a load), main R() calls during load, second load idempotent.
UI: 58 snapshots x 21 HS screens (hub 9 tabs, 내 학교 11 tabs, school page) at 1366.

Result: **no HS crash, stall or save-breaker in 12 runs**; no NaN, no orphan/duplicate amateur, graduation and draft entry clean, no UI throw. Load migration uses no main R() and is idempotent on HS state.

## Findings

| path | seed | date | symptom | cause | severity |
|---|---|---|---|---|---|
| a,b,c,e,f | 1,2 | from take | School shows 30~39 players, roster list shows 1~5 (Sept-Dec: 1~2) — the cafe "29 vs 1" bug | headcount `hsdSquad` = named + default members (`hsiSquadN`, clamped 26~48); the list only has named pipeline entries (avg 6.3 per base school in March, 0~18) | display (known; hsdir-fix-1213) |
| a,b,c,d,e,f | 1,2 | whenever unemployed | Engine lets an unemployed/HS director release, talk to and trade old-club players | `releasePlayer`, `talk`, `proposeTrade/tradePreflight` check only `p.team===G.user`; `G.user` stays the old club while `G.unemp` | wrong rule (known; hsdir-fix-1213 — engine guards needed there, not only UI) |
| a,c | 1,2 | draft day (Sep 15-16) | Members list differs between screens for the rest of draft day (hsfMembers 2 vs hsqMembers 5) | `hsqMembersAll` cache keyed by day only; drafted seniors stayed listed | display — **fixed** (cache key adds draft progress, test `[12-13 고교 감사]`) |
| all director | 1,2 | 60+ days after | 학부모 총회, 최저학력제, 감독 재계약, 지자체 지원, 연투 논란 mails keep their buttons forever | events resolve by default on their date; mail buttons are not retired (clicks are guarded: "지난 일입니다/이미 정했습니다") | display |
| c | 1,2 | day of pro move | `G.hsDir` still set on the day a pro offer is accepted | by design: `hsDirDaily` calls `hsDirLeave('pro')` next day; actions are refused meanwhile | display (1 day) |
| e | 1,2 | whole run | Account -3000 recovers only ~+15/month at max fee; coach walkout path runs without error | deficit rules are soft (never game over) | design |
| all | 1,2 | first load | Second load adds `gmClubGames[tid]=0` | non-HS migration fills a key on 2nd pass | display (harmless, not HS) |
| c | 1 | Jun 2028 | stall: military returnees push roster to 70 | sweep harness had no roster delegation (fixed in harness); pro rule, not HS | none |
| — | — | Mar y1 | 25 of 44 new programs have 0 named players, avg 0.5 | new programs start with one freshman class (12-11 cafe expansion) | design |

## 5 biggest design problems (as a player feels them)
1. **The school is mostly invisible.** A 30-man team shows 1~5 real players; after the September draft often 1. The director cannot see, develop or pick most of his squad, so training, policy and recruiting feel like they act on nobody.
2. **The director's levers barely move results.** With no actions at all, two seasons ran with a positive account and normal discontent; under the worst settings the account just drifts back. Games, lineups and usage stay with the coach; policy is a monthly ask. Little feedback ties a choice to an outcome.
3. **Decisions live in mail.** Yearly events and coach renewals arrive as mail; they auto-resolve on their date without a clear "decided by default" note, and the old buttons stay. Easy to miss, hard to know what happened.
4. **Pro and HS roles leak into each other.** As a director you still own the old club in the engine (release/talk/trade), and for a day after a pro move you hold both jobs. The role boundary is not one shared rule.
5. **Three different squad numbers.** `hsdSquad` (clamped 26~48), `hsqSquadRaw` (named + default) and the named list (`hsfMembers`/`hsqMembers`) are shown on different screens; players compare them and see contradictions.

## Proposals (owner decision, not implemented)
- Make every member a named player for the director's school (generate default members as light entries with name/position/grade), or show "기본 부원 N명" as a separate line under the named list everywhere.
- One squad count function used by all screens; drop the 26~48 clamp from what is shown.
- A "내 학교 결정" list on the director home: open decisions with deadline, default choice, and a result line after auto-resolve; retire mail buttons once decided.
- One `userRole()` rule (pro / hs / none) checked by engine actions (release, talk, trade, contracts) and HS actions; leave the HS job in the same call that accepts a pro offer.
- Show cause -> effect after each director choice (fee -> discontent/freshman appeal, policy -> ace innings/freshman PA) in the season summary mail.
