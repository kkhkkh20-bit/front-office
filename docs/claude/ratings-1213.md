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

## Balance (1군 regular season, 6 seeds x 3 seasons pooled; main = origin/main after the two-way merge; `tools/ratings-balance-1213.cjs 3 <seed> 1`)
| | main | branch | diff |
|---|---|---|---|
| AVG | .2662 | .2673 | +0.41% |
| OBP | .3392 | .3401 | +0.28% |
| SLG | .4055 | .4073 | +0.45% |
| ERA | 4.412 | 4.459 | +1.06% |
| K% | 20.56 | 20.50 | -0.30% |
| BB% | 8.91 | 8.89 | -0.13% |
| HR/G | .941 | .933 | -0.83% |
| SB/G | .551 | .559 | +1.55% |
| E/G | .658 | .665 | +0.96% |
| R/G | 4.756 | 4.810 | +1.14% |

Per-seed spread is about ±4% (seed-to-seed noise; single-team steal attempts swing with roster/plan changes).
An earlier build leaked the new values into new-game setup outside buildWorld (overseas lines, world players): SB was
+7.7% and K% -2.1%. Fixed by RT2_OFF around newGame / worldForPick / UI startGo.

## Same-output
newGame stage equals main (seeds 11/22/33). First difference: foundingDraft. fdStart opens the foreign market and
newForeign simulates each candidate's past lines with simBat, which now reads the BABIP/avoid-K split, so the lines
and the main R() call count (more/fewer branches inside the same call sites) change from there. No R() call site
was added or removed.
