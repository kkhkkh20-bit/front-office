# limits-ui-1212: count limits and deadlines

Display only. No rule number, game result or main `R()` call changed. Overseas/foreign screen excluded (fgn-guide-1212).

Shared pieces:
- Engine registry `src/engine/progression/07l_limits.js`: `limDl` (D-day), `limCnt` (count), `LIM_DL` (deadlines), `LIM_CNT` (our club's count limits), `limUpcoming(days)`, `limDaily()` (inbox D-7/D-1, ledger `G.limAl`). Every entry reads the same state/constants as the rule check and creates no state.
- UI chip `src/ui/components/59_limit_chip.js` + `src/css/components/59_limit_chip.css`: `limChip`, `limLine`, `limWhy`, `limBtnAttr`, `limDlLine`, `limUpcomingCard`.
- Schedule screen (both PC FM view and mobile month view): "다가오는 마감" card, next 30 days, sorted, each row opens its screen.
- Alerts: D-7 and D-1, one mail per deadline day (`dl:<id>@<day>:<offset>` id). Offsets an older notice already sends are skipped (`pre`): trade D-7 (07_daily 7/24), foreign D-7 (8/8), fall league D-3 is a different day so 7/1 are sent.

Status legend: before = shown before this branch; after = this branch.

## Deadlines

| Feature | Limit / deadline | Code | Before | After |
|---|---|---|---|---|
| 트레이드 마감 | 7/31 | `05_calendar.js` `tradeDL` | banner only in last 30 days; mails D-7, D-0 | chip all season in trade center/block (pre-season too), "지남" after; D-1 mail; upcoming list |
| 외국인 등록 마감 | 8/15 | `foreignDL` | calendar; mail D-7 | upcoming list + D-1 mail (screen itself: fgn-guide-1212) |
| 연봉조정 신청 | 1/10 | `07_daily.js`, `41_salary_talks.js` | date text in salary header, no D-day | chip with D-day in salary header; upcoming; D-7/D-1 |
| 연봉 계약 마감 | 1/31 | `07_daily.js` `confirmContracts` | date text | same as above |
| FA 시장 마감 | 1/24 (closes 1/25) | `07_daily.js` `faClose` | calendar only | chip on FA screen while open; upcoming; D-7/D-1 |
| 상무 지원 마감 | 4/14, 10/14 | `20_military.js` `sangmuPeriod` | date text | chip with D-day on 병역 관리; upcoming; D-7/D-1 |
| 가을 교육리그 신청 | 10/10 | `31_dev_medical.js` `fallApplicationDates` | D-day text, D-3 mail | shared chip; D-7/D-1 (until applied) |
| 트라이아웃·육성 계약 | 1/20 | `94_tryout.js` `tryCloseD` | date text | chip with D-day; upcoming; D-7/D-1 |
| 신인 드래프트 | `G.cal.draft` | `10_draft.js` | calendar, D-14 scout mail | upcoming; D-7/D-1 |
| 코치 제의 기간 | post-season end ~ 12/31 | `38_poach_fagrade.js` `poachOff` | sentence | chip "제의 기간 마감 12월 31일 (D-n)" |
| 담장 공사 기간 | 10월~2월 | `37_stadium.js` `stadWindow` | sentence | reason line under the button |
| 해외 연수 프로그램 마감 | per program | `31_dev_medical.js` `OVS[k].close` | D-3 mail | not changed (several programs, own screen) |
| 결정 기한 / 트레이드 제안 기한 / 감독 약속 기한 | per item | `27_calendar.js` `calEvents` | calendar | not changed |

## Count limits

| Feature | Limit | Code | Before | After |
|---|---|---|---|---|
| 선수 면담 (칭찬·분발/출전/2군/계약) | 1 per group per week | `29_mood.js` `talkUsed` | "이번 주에는 했습니다", no reset day | chip "남은 0/1 · 초기화 <day>" on every topic; player card shows the reset day |
| 구단주 자금 요청 | 3 per season, 45-day gap | `36_relations.js` `OWN_ASK_N/GAP` | "지금은 요청할 수 없습니다" | chip with count, next request day; reason line under the button; rule sentence |
| 회장님과 이야기 | 1 per week | `92_own_scenes.js` `ownScnMem` | "이미 나눴습니다" | chip + reset day |
| 프로모션 데이 | `PROMO_MAX` 10 per season | `38_promotions.js` | n/10 | shared chip + reason line |
| 레전드 시구·기념 행사 | `LEG_CER_MAX` 2 per season | `22d_club_legends.js` | sentence | chip; button locked when used up, reason line |
| 코치 빼 오기 | `POACH_MAX` 2 per winter | `38_poach_fagrade.js` | reason only after clicking | chip |
| 담장 공사 | 1 per year | `37_stadium.js` `fenceY` | sentence | chip + reason |
| 2군 주전 기용 요청 | `FUTREQ_MAX` 4 at once | `29_mood.js` | n/4 | unchanged (shown) |
| 감독과 이야기 | 1 per day | `53_meeting.js` | "하루 한 번" | unchanged (shown) |
| 트레이드 협상 (월간/맞대결) | `negInfo` cap | `14_trade_center.js` `negChip` | n/cap + reset | unchanged (shown) |
| 외국인 교체 2 / 아시아 1 | `F_REPL_MAX`, `ASIA_REPL_MAX` | `01_rules.js` | foreign screen | fgn-guide-1212 |
| 해외 영입 문의 3 per period | `ovqKey` | `35d_ovs_act.js` | foreign screen | fgn-guide-1212 |
| 팬 행사 (시즌 1회/쿨다운) | `FAN_EV[k].cd` | `56_fan_ops.js` `fanEvLeft` | reason text on the button | not changed |
| 기자 통화 | 14 days per reporter | `74_press_play.js` | message after clicking | not changed (next pass) |
| 학교 방문 1/week, 2군 방문 효과 2/month | `53_gm_schedule.js` | message when scheduling | not changed (next pass) |
| 투타 진로 변경 1/year | `47_two_way.js` | reason text | not changed |
| 코치 연수 상한 | `COACH_STUDY_LIMIT` 12 | `24_coaches.js` | forecast text | not changed |
| 개인 생활 연 상한 | `PL_YCAP` | `83_personal_life.js` | not checked | not changed |
| 스폰서 자리 월 1회 | `49_sponsors.js` | not checked | not changed |
| 시설 투자 간격 120일 | `CAPEX_CD` | `57_club_econ.js` | not checked | not changed |

## Tests (tools/check-logic.js, `ONLY="마감 표시 12-12"`)
1. Chip maxima equal the rule constants; reading chips leaves the save and main RNG untouched; owner ask season/gap and weekly talk match the rule check and reset on the shown day.
2. D-day text, trade deadline D-day, upcoming list sorted and limited to 30 days, each row has a screen.
3. Alerts: trade D-7 skipped (older notice), D-1 once even after read and on repeat calls, foreign once, none on other days, no RNG, mail ids of other mail unchanged, ledger pruned.
