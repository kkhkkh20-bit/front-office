# front-staff-1213: front-office departments

Staff menu > 프런트 sub-tab. Five departments: 운영 ops, 육성 dev, 홍보 pr, 마케팅 mkt, 국제업무 intl. 전력분석팀 and 스카우트팀 are link rows to the existing screens.

## Design
- Engine `src/engine/staff/95_front_office.js` (prefix `frt`/`FRT_`, store `G.frt`); UI `src/ui/staff/34f_front_office.js`; CSS `zz_features/92_front_office_1213.css`.
- Each department has a head and one staff member. Ability = front aptitude + experience (cap +12) + background fit + hash noise, 25..92. Level = head ability + max(0, staff−45)×.25. Effect share = clamp((lv−40)/40, 0, 1). An empty department has no effect.
- Caps (`FRT_CAP`):
  - ops: salary ask −2%, tolerance +.01
  - dev: futures growth +3%, rehab −5%
  - pr: negative personal-news tone −15%
  - mkt: attendance +1.5%, merch +3%, sponsor +2% (hook only)
  - intl: foreign adaptation +0.5 per month
- Salary is in the ledger key `front`. The user pays daily into `G.spend.front`. AI clubs pay through the aiOpsCost line `프런트 부서 연봉`. There is a settlement/budget row.
- People come from a hash market (`rngHash('front',…)`, no main R()) and from OBs (own-front OBs; free OBs only when hired manually).
- Auto fill: AI clubs always; the user via delegation `fvac` (default on). Heads only. Market top-up per club, rotating fill order each month. Nov 1 contract tick: renew if ability ≥48 and age <65.
- World gate: the store is created only from month 11 of the first season. buildWorld is untouched. Migration `frtMigrate` (10_draft list) is idempotent and RNG-free.

## Sponsor hook (for sponsor-1213)
- `frtMktMul(tid,'att'|'merch'|'spon')` returns a multiplier ≥1 (1 when the department is empty or the store is missing). 49_sponsors.js was not edited; multiply sponsor income by `frtMktMul(tid,'spon')`.

## Measurement (3 seeds × 5 seasons vs main 8140715b, headless)
- All-club settlement totals:
  - income +0.07%
  - expenses +0.33%
  - ticket +1.05%
  - merch +1.57%
  - front pay = 0.39% of expenses (~23–28억/yr league-wide)
- Per-year income diff ranges from −2.72% to +3.21%; the +3.21% is seed 11, 2030, world noise. The cash-stock diff is noisy from world divergence.
- Per club-season, user vs AI:

  | measure | user | AI |
  |---|---|---|
  | dev level | 51.7 | 60.4 |
  | ops level | 58.0 | 58.8 |
  | salary (백만) | 211 | 261 |
  | ask saved (백만) | 11.7 | 14.3 |
  | attendance | +0.41% | +0.65% |
  | rehab days saved | 5.4 | 7.1 |

  The user is lower because of a budget room input (plan, cash<0), not a different rule.

## Limits
- Staff members are manual only.
- AI never hires free OBs, to keep obYear R() flow intact.
- Ops does not handle roster paperwork; delegation already covers it.
