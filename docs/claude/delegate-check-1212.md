# delegate-check-1212

Owner rule: deep management is optional; a club run entirely on staff defaults must work.
Harness: `node tools/check-delegate-1212.cjs --seeds 11,22,33 --seasons 5 --engine <engine> --out <file>`, summary `node tools/lib/delegate-summary-1212.cjs <file>`.
Winter start (`newGame(6,{real:true})`), `autoAll(true)` + all opt-in areas + 의무팀 위임; the user only presses 진행하기. A blocker that stops 진행하기 is logged as a gap and resolved with the AI-equivalent action (forced). `(AI)` rows = after the GM was fired (club AI-run). AI med = median of the 9 AI clubs. str = mean OVR of top 26 at opening.

## Gaps found (main)
1. 신인 드래프트: 진행하기 blocks every September (7 forced). Draft was never delegable.
2. 외국인 빈자리: no default; seeds 11/33 opened 0/3 foreign for up to 4 seasons (AI 3/3).
3. 감독 계약 만료: slot empties at year turn, 개막 blocked (2 forced).
4. 로스터 정원: AI keeps ROSTER_MAX-3 weekly (trimRoster + aiDeadwood); user sits at 68, blocks before games after 군 전역/신인 합류 (3 forced) and leaves no room for imports.
5. Not fixed (design): FA bidding, trades, 비FA 다년계약 stay GM-only. A delegated club adds no outside talent, falls behind from season 2-3 (str 50-51 vs AI 53) and the GM is fired. Owner decision needed.

## Fixes (72_delegate.js; areas default on in 쉬운 진행 via AUTO_EASY_NEW, off in 직접 진행, no migration)
- draft: draftDelegate() = advanceDraft(false) (userAutoPick for our turns); dlgStep() runs before each blocker check and after each day (07_daily).
- fgn: fgnDelegDaily(pr) at the end of aiForeignDaily: same fNeed/aiForeignPick/foAiContest/fAsYB and same daily chance as AI, withRng(rngHash('dlgFgn'...)).
- mvac: mgrVacDelegate(): aiMgrPick over G.mmarket, hireMgr 2y, hashed stream.
- rost: rostDelegate() when blocker() is the roster cap; rostWeek() weekly = AI rule (trimRoster to ROSTER_MAX-3 + aiDeadwood(tid,true)), hashed stream.
- Main R() untouched (tests assert __rngCalls/__rngState). Tests: `ONLY="위임 12-12"` (4).

## Before (main 525e42ea7)

| seed | y | wins | rank | trust | fgn | roster | entry | draft | str | cash | unread 
|---|---|---|---|---|---|---|---|---|---|---|---
| 11 | 2026 | 79 (AI med 76) | 2/10 | 89.8 | 0/3 (AI med 3) | 59 | 29/29 | 0/0 (AI med 0) | 52.3 (AI med 52.7) | 5524 (AI med 3732.3) | 240 
| 11 | 2027 | 57 (AI med 69) | 9/10 | 82.8 | 0/3 (AI med 3) | 67 | 29/29 | 11/11 (AI med 11) | 50.8 (AI med 52.6) | 6320 (AI med 1646.1) | 240 
| 11 | 2028 | 48 (AI med 78) | 10/10 | 77.1 | 0/3 (AI med 3) | 68 | 29/29 | 11/11 (AI med 9) | 48.5 (AI med 52.6) | 6416 (AI med 2532) | 240 
| 11 | 2029 경질 | 39 (AI med 76) | 10/10 | 24.1 | 0/3 (AI med 3) | 68 | 29/29 | 11/11 (AI med 9) | 48.3 (AI med 53.5) | 4708 (AI med 1184.3) | 240 
| 11 | 2030 (AI) | 49 (AI med 76) | 9/10 | 5 | 3/3 (AI med 3) | 62 | 29/29 | 11/11 (AI med 10) | 51.9 (AI med 53.8) | 992 (AI med 706.3) | 235 
| 22 | 2026 | 65 (AI med 73) | 8/10 | 40.9 | 3/3 (AI med 3) | 63 | 29/29 | 0/0 (AI med 0) | 51.5 (AI med 51.9) | 3631 (AI med 3420) | 240 
| 22 | 2027 경질 | 62 (AI med 71) | 9/10 | 0 | 2/3 (AI med 3) | 68 | 29/29 | 11/11 (AI med 11) | 51 (AI med 52.6) | 2815.5 (AI med 3843.8) | 240 
| 22 | 2028 (AI) | 61 (AI med 75) | 7/10 | 5 | 3/3 (AI med 3) | 65 | 29/29 | 8/8 (AI med 9) | 52.8 (AI med 52.4) | 2190.5 (AI med 3878.6) | 239 
| 22 | 2029 (AI) | 66 (AI med 68) | 8/10 | 45 | 3/3 (AI med 3) | 63 | 29/29 | 12/12 (AI med 9) | 53.6 (AI med 52.7) | 1494.5 (AI med 3198.8) | 235 
| 22 | 2030 (AI) | 64 (AI med 68) | 8/10 | 13 | 3/3 (AI med 3) | 65 | 29/29 | 9/9 (AI med 9) | 53.1 (AI med 53.2) | 4269.8 (AI med 3032.6) | 235 
| 33 | 2026 경질 | 61 (AI med 77) | 8/10 | 3.9 | 0/3 (AI med 3) | 58 | 29/29 | 0/0 (AI med 0) | 50 (AI med 52.3) | 1932 (AI med 2364) | 240 
| 33 | 2027 (AI) | 80 (AI med 67) | 3/10 | 18 | 3/3 (AI med 3) | 64 | 29/29 | 11/11 (AI med 11) | 53.3 (AI med 52.4) | 2252.6 (AI med 5213.5) | 240 
| 33 | 2028 (AI) | 68 (AI med 70) | 7/10 | 45 | 3/3 (AI med 3) | 64 | 29/29 | 11/11 (AI med 10) | 53.4 (AI med 52.2) | 929.6 (AI med 4265.5) | 234 
| 33 | 2029 (AI) | 85 (AI med 70) | 2/10 | 67 | 3/3 (AI med 3) | 64 | 29/29 | 9/9 (AI med 9) | 54 (AI med 52.6) | 1543.6 (AI med 4834.5) | 234 
| 33 | 2030 (AI) | 76 (AI med 71) | 3/10 | 54 | 3/3 (AI med 3) | 63 | 29/29 | 10/11 (AI med 9) | 54.4 (AI med 53.1) | 1818.6 (AI med 3396.8) | 234 

Forced actions (Continue was blocked): {"draft":7,"no-manager":2,"roster-max":3}

seed 11 gaps: 2026년 9월 16일 수요일 draft; 2027년 9월 15일 수요일 draft; 2028년 3월 24일 금요일 no-manager; 2028년 3월 24일 금요일 roster-max; 2028년 9월 20일 수요일 draft; 2029년 3월 30일 금요일 roster-max; 2029년 9월 19일 수요일 draft

seed 22 gaps: 2026년 9월 16일 수요일 draft; 2027년 3월 26일 금요일 no-manager; 2027년 3월 26일 금요일 roster-max; 2027년 9월 15일 수요일 draft

seed 33 gaps: 2026년 9월 16일 수요일 draft

## After (this branch)

| seed | y | wins | rank | trust | fgn | roster | entry | draft | str | cash | unread 
|---|---|---|---|---|---|---|---|---|---|---|---
| 11 | 2026 | 79 (AI med 70) | 2/10 | 78 | 3/3 (AI med 3) | 62 | 29/29 | 0/0 (AI med 0) | 53.9 (AI med 52.9) | 3068 (AI med 3802.5) | 240 
| 11 | 2027 | 71 (AI med 70) | 5/10 | 90 | 3/3 (AI med 3) | 65 | 29/29 | 11/11 (AI med 11) | 52.9 (AI med 52.7) | 3141 (AI med 2338.7) | 240 
| 11 | 2028 | 35 (AI med 78) | 10/10 | 51.6 | 3/3 (AI med 3) | 65 | 29/29 | 9/9 (AI med 9) | 50.8 (AI med 53.3) | 3070.5 (AI med 1121.6) | 240 
| 11 | 2029 경질 | 54 (AI med 74) | 9/10 | 8.6 | 3/3 (AI med 3) | 60 | 29/29 | 8/8 (AI med 9) | 50.2 (AI med 53.5) | 2629.3 (AI med 2066.6) | 240 
| 11 | 2030 (AI) | 57 (AI med 72) | 8/10 | 5 | 3/3 (AI med 3) | 62 | 29/29 | 11/11 (AI med 8) | 52.3 (AI med 53.7) | 992.3 (AI med 1829.6) | 239 
| 22 | 2026 | 61 (AI med 69) | 8/10 | 35.5 | 3/3 (AI med 3) | 64 | 29/29 | 0/0 (AI med 0) | 51.8 (AI med 52.1) | 3631 (AI med 3186.5) | 240 
| 22 | 2027 | 69 (AI med 68) | 5/10 | 52.5 | 3/3 (AI med 3) | 65 | 29/29 | 11/11 (AI med 11) | 52.2 (AI med 52.8) | 3845 (AI med 2740) | 240 
| 22 | 2028 | 56 (AI med 69) | 10/10 | 44.5 | 3/3 (AI med 3) | 63 | 29/29 | 6/6 (AI med 7) | 52.5 (AI med 53.3) | 3422.5 (AI med 1903) | 240 
| 22 | 2029 경질 | 65 (AI med 68) | 8/10 | 44.4 | 3/3 (AI med 3) | 62 | 29/29 | 8/8 (AI med 9) | 51.3 (AI med 53.2) | 2347.3 (AI med 1276) | 240 
| 22 | 2030 (AI) | 54 (AI med 74) | 10/10 | 10 | 3/3 (AI med 3) | 62 | 29/29 | 11/11 (AI med 9) | 51.5 (AI med 53.3) | 1952.9 (AI med 1199) | 239 
| 33 | 2026 | 66 (AI med 71) | 7/10 | 51 | 3/3 (AI med 3) | 62 | 29/29 | 0/0 (AI med 0) | 51.8 (AI med 52.2) | 2682 (AI med 2554) | 240 
| 33 | 2027 경질 | 63 (AI med 73) | 8/10 | 0 | 3/3 (AI med 3) | 65 | 29/29 | 11/11 (AI med 11) | 52.5 (AI med 53) | 2182 (AI med 2577) | 240 
| 33 | 2028 (AI) | 83 (AI med 63) | 3/10 | 38 | 3/3 (AI med 3) | 63 | 29/29 | 11/11 (AI med 9) | 53.6 (AI med 52.5) | 2383 (AI med 1728) | 236 
| 33 | 2029 (AI) | 57 (AI med 70) | 8/10 | 45 | 3/3 (AI med 3) | 62 | 29/29 | 11/11 (AI med 9) | 54.2 (AI med 52.7) | 431 (AI med 2885) | 236 
| 33 | 2030 (AI) | 77 (AI med 68) | 3/10 | 56 | 3/3 (AI med 3) | 65 | 29/29 | 8/8 (AI med 9) | 54.7 (AI med 53.3) | 1451 (AI med 2075.6) | 236 

Forced actions (Continue was blocked): {}
