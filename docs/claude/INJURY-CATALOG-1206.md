# Injury catalog 12-06i: real-data basis

This file is for agents. It shows how `INJ` / `INJ_W2` (45_injuries.js) and `INJ_CONTACT` (45b_inj_body.js) map to published pro-baseball injury data.

## Sources
- [S1] Camp CL et al., "Summative Report on Time Out of Play for Major and Minor League Baseball: 49,955 Injuries 2011-2016", AJSM 2018 (MLB HITS). Mean 16 / median 6 days missed (all injuries of 1+ day). Pitchers 39.1% of injuries. Surgery 6.5%, season-ending 9.7%. Top diagnoses: hamstring strain 3337, rotator cuff strain/tear 1874, paralumbar (low back) strain 1313, biceps tendinitis 1264, oblique strain 1249, elbow UCL 1191. UCL: 60% season-ending; SLAP: 50.9%. https://pubmed.ncbi.nlm.nih.gov/29629813/
- [S2] Posner M et al., "Epidemiology of Major League Baseball injuries", AJSM 2011 (DL 2002-2008). Pitcher incidence 1.34x that of fielders. Upper extremity 51.4%, lower 30.6%, spine/core 11.7%, other 6.3%. Pitchers: 67% upper, 16.9% lower. Fielders: 32.1% upper, 47.5% lower. Mean DL stay 56.6 days. Highest rate in April. https://pubmed.ncbi.nlm.nih.gov/21709023/
- [S3] Camp CL et al., "Epidemiology and Impact of Abdominal Oblique Injuries in MLB/MiLB", OJSM 2017. 22.2 days per injury on average. 46% of injuries while batting, 35% while pitching. Pitchers miss 5 more days than batters. Leading side 77%. https://pubmed.ncbi.nlm.nih.gov/28451598/ . Conte (1991-2010): hitters about 27 days, pitchers about 35 (https://www.mlb.com/news/oblique-strains-more-common-in-baseball-c226211408).
- [S4] Hamstring strains in pro baseball 2011-2016 (HITS, Ahmad co-author): 2633 strains, 14.5 days on average, recurrence 16.3% (MLB) / 14.2% (MiLB). Recurrences last longer (16.4 days). Grade 2-3 strains last much longer than grade 1. https://pmc.ncbi.nlm.nih.gov/articles/PMC6685122
- [S5] Chalmers PN et al., "Is Workload Associated With Hamstring and Calf Strains in Professional Baseball Players?", Sports Health 2023. 175 calf strains (71% position players) and 1042 hamstring strains (97.8% position players). Fewer rest days and more innings raise the risk.
- [S6] Hit-by-pitch injuries, MLB/MiLB 2011-2015 (HITS): 2920 injuries, 8.4 days on average (MLB 11.7). Most common regions: hand/finger and head/face. After contusions, concussion is the most common diagnosis. Surgery 3.1% (MLB). https://journals.sagepub.com/doi/full/10.1177/2325967120943161 (and PMC7225593)
- [S7] Adio AA et al., "Return to Play After Hook of Hamate Excision in Baseball Players", AJSM 2026. Professionals return in about 7 weeks on average; 88% of professionals return.
- [S8] Green G et al., concussion in MLB position players, AJSM 2021: mean 11.4 days lost. Sabesan et al. (OAJSM 2018): catchers and pitchers have the highest concussion incidence, and foul tips are the most common cause. https://www.dovepress.com/concussion-rates-and-effects-on-player-performance-in-major-league-bas-peer-reviewed-fulltext-article-OAJSM
- [S9] Tanenbaum JE et al., "Evaluating the Chase Utley Rule", OJSM 2022: about 37-58 slide-collision injuries per season at second base, 42-50 at first base, about 15 at third base (MLB+MiLB).
- [S10] Tommy John: Sports Info Solutions return study (median 16 months), already cited in the 45_injuries.js header.
- [S11] Korean news wording: "손등 사구 … 3주 재활" (newsis 2026-06-17), "왼쪽 내복사근 손상 … 약 4주" (same), "옆구리 근육 손상" (sports.khan 2026-07-20), "우측 외복사근 손상" (newsis 2025-04-19), "'햄스트링 부상' … '발가락 미세골절' … 1군 말소" (daum 2025-08-06), "어깨 근육 파열 … 최소 1개월" (osen), "손목 미세 골절" (daum 2025-08-20).

## Catalog summary (new path)
| group | types (key: Korean name) | days | source |
|---|---|---|---|
| hamstring | ham1 햄스트링 부상 / ham2 근육 손상 / ham3 파열 수술 | 10-21 / 28-56 / 90-150 | S1 #1, S4 (mean 14.5, recurrence 15%: `re`) |
| trunk | oblique 옆구리 근육(복사근) 손상, icost 늑간근 손상, rib 늑골 피로골절, back 허리 통증, disc 허리 디스크, neck 목 담 증세 | 21-45, 14-35, 35-70, 10-30, 45-120, 4-10 | S1, S3 (x1.6 in spring camp) |
| legs | calf, groin, quad, ankle, plantar, knee, acl, achil | as before | S2, S5 |
| pitcher elbow | elbowInf, flexor, uclP 팔꿈치 인대 손상, tj 토미존, chips 뼛조각 | 10-25 ... 365-480 | S1 (UCL most often season-ending), S10 |
| pitcher shoulder | shInf 어깨 염증, biceps 어깨 이두근 건염, cuff, cuffS, labrum, tos, lat | | S1 #2/#4 |
| pitcher hand | blister 손가락 물집, nail 손톱 부상 | 7-15, 7-14 | |
| hand (hitters) | hamate 유구골 골절 수술 (swing), wristS 손목 건염, finger 손가락 골절 | 42-60, 10-25, 28-50 | S7 |
| contact only (`ev`) | contus 사구 타박상, handFx 손등 미세골절, wrist 손목 골절, face 안면 골절, concus 뇌진탕, thumb/thumbS 엄지 인대, footFx 발등 미세골절, liner 강습 타구 타박상 | | S6, S8, S9 |

Contact rates (`INJ_CONTACT`, per event, from the box score; same for all clubs):

| event | per | P(injury) | type mix |
|---|---|---|---|
| HBP | each HBP | 1.2% | contusion 55, hand fracture 20, finger 10, wrist 6, concussion 5, face 4 |
| stolen-base slide | each SB/CS | 0.4% | ankle 45, thumb 30, knee 15, shoulder dislocation 10 |
| foul ball off the foot | each PA | 0.003% | foot fracture |
| catcher foul tip | each catcher start | 0.3% | concussion 55, finger 45 |
| collision | each fielder start | 0.015% | concussion, shoulder, knee, ankle |
| comebacker | each batter faced (pitcher) | 0.005% | contusion 70, hand fracture 20, concussion 10 |

Hitter random-pool risk is scaled by 0.82 in the new path, so the season total stays about the same after contact injuries were split out.

Distribution targets for a simulated season (loose test bands): pitchers 40-65% of injuries; hamstring the most common hitter injury; arm injuries 55%+ of pitcher injuries; length buckets <15 / 15-60 / 60-180 / 180+ days within broad bands around the IL mix (S1 median 6 days counts day-to-day injuries, so our IL-level injuries are longer).
