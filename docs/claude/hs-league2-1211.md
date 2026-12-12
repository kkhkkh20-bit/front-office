# High-school league stage 2 + cafe requests | 2026-12-11 (branch hsl-stage2-1211)

## Stage 2: operating policy agreed with the coach (plan 12-07 §4)
- `src/engine/draft/13j_hs_policy.js`. Items: ace pitch cap 90/105, freshman usage low/mid/high, priority 주말리그/균형/전국대회, 승리/균형/육성.
- Coach style decides: default per style and fixed refusals (엄격형 refuses 90·1학년 많이·육성; 육성형 refuses 1학년 적게·승리; 데이터형 refuses 105·주말리그; 자율형 none). Deterministic, no RNG.
- Effects (13 amSide/amPitchIn/amGrowAll): order bonus for 1st-years and by grade, starter cap, league push (lg) or ace kept out of league starts (nat), winter +0.3 for 1st/2nd-years with 30+ PA or 30+ outs under 육성, injury proneness -0.004 for 250+ pitch arms under 90.
- On only while the user runs a program (same switch idea as 13i intake); then every school uses it. No director = old behavior, so check-same-output is unchanged.
- UI: director 지도자 tab "운영 방침" card (once a month, refusals marked ✕).

## Cafe (a): 102 high schools
- `AM_FILL` (13_amateur_league): 44 programs open on the first Jan 1 the save reaches (G.amFill=year), new and old saves. New-game world unchanged.
- Flag x.f in G.amNew: excluded from amScale (draft size unchanged) and from the expansion line. Weekend league becomes 13 groups of 6~9.
- Per-school main-RNG draws of fill schools (schYear, amLvDrift, schInit coach) run under withRng. FULL same-output will differ from the first winter on (intended).

## Cafe (b): territory map (10b_terr_pick)
- 2014~2022 real assignment: 서울 clubs 서울+제주, 인천 인천 schools, 수원·고양 경기, 대전 충청+강원 영서, 광주 광주·전남, 대구 대구·경북+강원 영동, 부산 부산 schools, 창원 울산·경남+전북. By original school (homeSchool0). Expansion clubs outside these cities keep the area rule.
- Shares (league avg 100%): 서울 109, 인천 59, 수원/고양 68, 대전 138, 광주 87, 대구 145, 부산 85, 창원 133 (58 schools).
