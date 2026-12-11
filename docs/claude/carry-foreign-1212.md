# carry-foreign-1212: budget carryover + winter foreign candidate top-up

Owner-approved player suggestion (12-12). Branch `carry-foreign-1212`, ready branch `carry-foreign-1212-ready`.

## A. Budget carryover (긴축 이월) — `src/engine/finance/19d_budget3.js`

Existing rule (unchanged): 40% of unused 운영비 → next 영입 예산. Unused 영입 / 연봉 money was lost (the parent's deficit support simply shrank).

New rule at settlement (`b3Settle` → `b3LeanOf`, applied in `b3Make`):
- unspent = 영입 left (≥0) + 연봉 left limited to the money-backed room (`r.room + r.mv`; the owner's payroll line is not cash, so it never counts).
- share by owner type: win 60% · pr 50% · profit 40%; trust < 35 → half.
- capped at 20% of next year's 영입 base (sign + FA backing). Stored as `r.lean` (+ `lean0`, `leanU` for the screen); added to the 영입 allowance (`b3Allow`, `b3MoBase`), so AI spending (signFunds / faFundsCheck) sees it.
- independent clubs: none (their budgets are their own cash, which already carries over in full).
- Finance screen (재정 > 올해 예산, note line): `작년에 아낀 영입·연봉 예산 X의 N%를 영입 +Y(상한: 영입 기본 예산의 20%)`.
- Fields are only written when non-zero; old saves read them as 0 (no migration).

## B. Winter foreign / Asia-quota top-up — `src/engine/contracts/12_foreign.js` (`fPoolTop`, called at the end of `refreshFMarket`)

- Winter only (`fImportFutureOn()` and not in season): off during world build and the first preseason, so new worlds are identical.
- "Clear upgrade" = ovr ≥ median of rostered imports of that kind + 2 (live). If the agency market holds fewer than 6 (용병) / 4 (아시아), add candidates: at most 2 / 1 per market refresh (Dec 1, Feb 1, Mar 1) and 6 / 3 per winter.
- A top-up is an ordinary agency candidate (`newForeign(kind,{market:true,bq})`: same flaws, asks, agency balance, import-tail and elite caps, public records) drawn until one clears the bar. `bq` = +5 (용병) / +2 (아시아) to the base before the squeezes: without it only 1.5% of 용병 draws cleared the bar (sampled 400 draws: bq0 1.5%, bq5 6.5%).
- All randomness in `withRng(rngHash('fpool-top',…))`; no main R() calls (rule test counts them).
- First try had no per-refresh limit: all top-ups landed on Dec 1 and the AI contract-start / weekly upgrade passes took them the same day. Spreading them fixed that.

## Measurement

`tools/measure-carry-foreign-1212.cjs` (SEED, YEARS=3) + `tools/measure-carry-foreign-1212-report.cjs`. Seeds 11/33/44 (seed 22 stalls at a May blocker on main too), 3 seasons + 3 winters each, auto-managed user. Before = origin/main 1f0ba3ad engine, after = this branch.

### A. Settlement (parent clubs, 81 club-seasons, 억)

| | before | after |
|---|---|---|
| 영입 left at settlement, median | 60 | 73 |
| 연봉 left, median | 52 | 49 |
| 영입 used per season, avg / median | 21 / 10 | 19 / 7 |
| lean carry before cap, avg | – | 43 (all 81 club-seasons > 0) |
| lean carry applied (after 20% cap), avg | – | 15 |
| next-year 영입 base (sign+fab), median | 65 | 68 |

AI clubs leave most of their 영입 money unspent, so nearly every club gets the capped carry; their actual spending did not rise (21 → 19 avg). The rule matters for clubs whose 영입 money binds (a user saving for next winter's FA).

### B. Foreign market (rostered 용병 median 57.5 = display 62; 아시아 median 50 = display 51–52)

Clear upgrades (≥ median+2) on the market at each snapshot, average per winter:

| | before | after |
|---|---|---|
| 용병 Dec 1 / Dec 20 / Jan 20 | 2.6 / 4.8 / 4.4 | 4.2 / 5.1 / 4.7 |
| 아시아 Dec 1 / Dec 20 / Jan 20 | 3.7 / 3.9 / 2.7 | 4.6 / 4.9 / 3.4 |
| 용병 top-ups per winter (avg ovr / ask) | – | 5.2 (60.1 ≈ display 66 / 13.0억) |
| 아시아 top-ups per winter (avg ovr / ask) | – | 2.2 (53.4 / 2.7억) |
| top-ups signed by next opening (closed winters) | – | 용병 AI 2 · user 0 · unsigned 29; 아시아 unsigned 13 |
| 용병 median at next opening | 57.8 | 57.7 |
| 아시아 median at next opening | 50.3 | 50.7 |
| WAR top-10 foreign share (9 seasons) | 33.3% (용병 31.1, 아시아 2.2) | 33.3% (용병 31.1, 아시아 2.2) |
| WAR top-30 foreign share | 31.1% | 31.1% |

Most top-ups stay unsigned: AI clubs only replace an import when their slots open or a candidate is estimated ≥ 5 above their weakest, and the foreign pay cap holds. League balance did not move; the user sees more good options through the winter.

## Checks

See the commit message of the ready branch and STATUS.md. UI: `tools/check-carry-foreign-1212-ui.cjs` (1366x768, 390x844; screenshots in `docs/claude/carry-foreign-1212/`).
