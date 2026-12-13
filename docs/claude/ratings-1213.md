# ratings-1213: detailed ratings, stage 1

Module: `src/engine/players/48r_ratings.js` (header comment has the design). Fields are derived, not stored:
core rating + zero-mean hash shape (`hn('rt2'+k, id)`, no RNG) + editor offset `p.rx[k]`. No migration; growth moves
every field through the core rating (no per-field potential, owner 11-30). Shapes are 0 while `WORLD_BUILD>0`, so the
new-game world equals main.

## Field -> engine
| Field | Reads in |
|---|---|
| BABIP / 삼진 회피 (split of contact; 컨택 = mean) | batProbs babip / k (02_records); PE two-strike whiff (S.wc2) |
| 갭 파워 | batProbs doubles |
| 번트 | sacrifice/bunt roll (06_game) |
| 당겨치기 | spray in 46b/46c BIP and shifts (pullOf) |
| 구종별 대응 (직구/변화구/오프스피드) | PA anchor (pitchMatch) + PE per-pitch whiff/cq + mix lean toward weak family |
| 좌투/우투 상대 | platB/platP |
| 도루 / 주루 센스 | stealAdj / runAdj |
| 수비 범위, 포구, 송구 강도 | dsubOf (existing sub-ratings) |
| 반응 속도 | 46c reaction time, 46b line drives |
| 송구 정확도 | infield throwing errors (errV) |
| 병살 처리 | dpV |
| 블로킹 / 도루 저지 | passed balls (calSk) + catLead / catArm |
| 무브먼트, 땅볼 성향, 견제 | pitProbs mv, gbT, holdOf |
| 퀵모션 | steal attempt and success |
| 승부처 / 꾸준함 | mentalOf / consOf |
| 큰 경기 | postseason PA boost (PSG) |
| 적응력 | new-club penalty for 30 days (foreigners: p.adapt) |
| 리더십 | existing leadOf cha (display) |
| 회복력 | daily fatigue recovery (recoverAll) |

Dropped: catcher framing (fixed ABS zone; nothing to act on).
The pitch engine (46e) runs only for selected batters (plate preference / play styles) or with the flag; the PA-level
matchup always applies.

## Balance
See the report in the ready message (6 seeds x 3 seasons, `tools/ratings-balance-1213.cjs`).
