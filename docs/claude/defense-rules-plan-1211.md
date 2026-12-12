# Defense situation rules — owner-approved spec (12-11)

Owner saw an interactive mockup and approved it as is ("그대로 만들어 너무 좋다").
Replaces the 6 fixed situations x single formation table (deployed eaf6c1072).

## UI (경기 운영 > 수비 tab)
Left: the existing field board with player cards. Right (stacked under the board on phones):
1. Rule list: one row per situation rule, showing the situation name and a summary of
   its non-default choices (e.g. "당겨치는 우타자 — 우타 시프트 · 좌측으로"). Selected row highlighted.
   "+ 상황 추가" adds a rule; a rule can be deleted (평소 cannot). Max ~12 rules.
2. Editor for the selected rule (labeled dropdowns):
   - 조건 (situation): 평소, 3루 주자·2아웃 전·접전, 1루 주자·2아웃 전, 9회(후반) 1점 차 리드,
     번트 예상 타자, 당겨치는 좌타자, 당겨치는 우타자, 발 빠른 타자, 장타자, 끝내기 위기.
   - 내야 깊이: 감독 판단 / 보통 / 전진 / 코너만 전진 / 병살 대형 / 후진
   - 내야 좌우: 감독 판단 / 정상 / 좌타 시프트 / 우타 시프트 / 부분 시프트 / 5인 내야
   - 외야 깊이: 감독 판단 / 보통 / 전진 / 후진(장타 방지)
   - 외야 좌우: 감독 판단 / 정상 / 좌측으로 / 우측으로
   - 특수: 없음 / 라인 수비 / 번트 수비 / 견제 강화
3. Board preview: choosing any option moves the cards CLEARLY (about one card height for
   depth, real shift geometry with SS/2B near 2nd base), with a ~300ms transition.
   감독 판단 previews what the manager would actually pick in that situation and says so in one muted line.
   Tapping a player card still sets that player's own depth/lateral band for the selected rule.
Default: one 평소 rule with everything 감독 판단 == old auto behavior (new games and old saves).

## Engine
- Rule matching per batter: first matching rule by priority (specific > 평소); conflicts resolved by
  rule order (list order = priority, user can reorder by moving up/down if cheap).
- Each axis maps to physical fielder positions in the BIP physics (46c_bip_phys.js bpTacticsStart /
  fs.gpPosition) with real trade-offs: 전진 cuts runs at 3rd but raises hits through the infield;
  후진(장타 방지) cuts doubles but allows singles; shifts help vs pull hitters and hurt vs opposite field;
  5인 내야 = an outfielder moves into the infield; 라인 수비 guards the lines (fewer doubles down the line,
  more singles in the holes); 번트 수비 = corners charge; 견제 강화 = fewer steals / slightly worse range.
- AI clubs use the same rules, built from manager style (same code path; parity).
- RNG: no new/removed main R() calls; anything random goes on withRng(rngHash(...)).
- Saves: migrate the 12-11 six-row table into rules idempotently and RNG-free; ONLY="11-09b" passes.
- New-game world identical (default == auto).
- Calibration: league BABIP/2B%/SB% with all-감독 판단 stay within noise of current; report
  per-option effect sizes from a sim harness.

## Checks
build, check-static, ONLY="12-11", ONLY="11-09b", tools/check-gameplan-1208.cjs at 1366x768 /
390x844 / 844x390 (strengthen: depth/shift moves a card by >= 25% of card height), screenshot helper.
Patch note (soft 해요체, why first) replacing the 12-11 field-rules entry text if not yet seen, else a new entry.
