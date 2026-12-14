# fgn-guide-1212: foreign signing calendar, alerts, early agent offers, inquiry counts

Branch `fgn-guide-1212-ready`. The owner started a game in the November world and struggled: agent offers arrived late, no deadline was visible, and the 3-per-window inquiry limit was hidden.

## 1. Current rules (code facts on main before this branch)

| Item | Date / limit | Where in code | Notes |
|---|---|---|---|
| Winter-start game begins | Oct 13 (seeds 11, 33), Oct 17 (seed 22) | `worldForPick` → `W.win` | The day after the previous Korean Series. |
| Foreign market opens | **Dec 1** | `foreignOpen()` 12_foreign.js | Closed in Oct–Nov and the postseason. Open during preseason; open in season until Aug 15. |
| Agent offers (agency candidates) | Before: none in Nov, a refill on Dec 1 (`refreshFMarket(12,3)` then `contractStart` → `refreshFMarket(12,99)`), then weekly via `fNewWeek` (3–5 in winter, 2–3 in season, while the market is open), and monthly refills on the 1st (Feb 1, Mar 1) | 07_daily.js, 12_foreign.js | Candidates expire after 80 days at a monthly refill. Keyed top-ups (`fPoolTop`, `fpt`) run at refills. |
| Re-sign talks for foreign players | **Dec 1 to Jan 31** | `contractStart` (Dec 1), `confirmContracts(true)` on `KD(1,31)` | On Jan 31, an over-cap roster is cut starting with the highest salary. |
| Camp join | **Jan 25** (spring camp start, `G.cal.camp`); camp ends Mar 5 | 05_calendar.js, `campAttendanceFraction` 79_camps.js | No hard deadline: a player signed after Jan 25 gets camp growth only for the share of camp days he attends. |
| In-season registration/replacement deadline | **Aug 15** | `foreignDL()` 05_calendar.js | Two regular replacements and one Asia-quota replacement per season (`F_REPL_MAX=2`, `ASIA_REPL_MAX=1`). |
| Overseas inquiry limit | **3 per window** | `OVQ.per`, `ovqKey()` 35d_ovs_act.js | One count for the winter market and one for the in-season window. The winter count resets at the opening; the in-season count resets with the next winter market, which opens Dec 1. Refusals by the player do not use an inquiry. |
| Agency meeting | Once every 30 days | `agcMeetWhy` 35j_agencies.js | This is a cooldown, not a count. |
| Agency introductions | 1st of each month, plus the 8th/15th/22nd at relationship 50 or more | `agcMonthly` | Hash only. |

The brief listed the order as "re-sign deadline → market opens". In code, re-sign talks start with the market on Dec 1 and end on Jan 31. The bar therefore follows the real order: agent offers Nov 15 → market opens Dec 1 → camp join Jan 25 → re-sign deadline Jan 31 → replacement deadline Aug 15.

## 2. What was added

- `src/engine/contracts/73b_fgn_guide.js`
  - `fgnCal()` and `fgnNow()` hold the calendar above. Both are pure.
  - `ovqLimitInfo()` returns inquiries left, the max, and the reset point. Display only.
  - **Early agent offers.** On Nov 15, 22 and 29, `FGE.n`=6 agency candidates arrive each day from `newForeign(kind,{market:true})`, seeded with `withRng(rngHash('fgEarly',year,day,i))`. They are flagged `fge` until the market opens. They use their own id range (`FGE_ID0=7000000`, like `AM_DEP_ID0`). `G.nextId` and the name counter `G.nmK` are restored, and the overseas pool `G.ovp` is not touched. `refreshFMarket` and `scoutFindWeek` do not count them, and `fTop3` does not offer them to AI clubs while flagged. No club can sign them before Dec 1. On Dec 1, right after `contractStart`'s refill, `fgnEarlySwap()` removes the same number of that day's fresh agency draws, preferring generator-made ones, never watched or negotiating ones, and without `ovpBack`. The early ones then become ordinary candidates. The market count after Dec 1 and the Nov 15 to Dec 1 total therefore equal main.
  - `fgnAlertDaily()` sends user-club inbox alerts. Each is sent once per cycle and recorded in `G.fgAl`: market open, a weekly agent-offer bundle (Nov 15 to Mar 1, sent only when there are new offers), camp minus 14 days when a slot is empty, and the replacement deadline minus 7 days. The existing per-week "새 외국인 후보" mail for strong candidates (owner feedback 11-09f) stays as is; the bundle is an additional weekly list.
- `src/ui/contracts/32b_fgn_cal.js` with `74_fgn_cal_1212.css`
  - A one-line, five-segment bar sits at the top of the foreign screen in both layouts: inside `.tf-top` on PC and as a card above the tabs below 1100px.
  - A dot marks today. Tapping a segment (`A.fgSeg`) shows one line on what can be done in that stretch.
  - A status line shows foreign n/3, Asia n/1 and the remaining total cap. In season it adds replacements left n/2 and n/1. While the market is open it adds inquiries left n/3 and the reset point.
- Inquiry button (`ovqBtns`, 16b_ovs_league.js): "남은 문의 2/3 · 초기화 …" appears next to it. With none left, the button is `disabled` and the reason stays visible. The agency meeting button shows the cooldown reason, or "미팅 가능 · 30일에 1번".
- Hooks:
  - `07_daily.js`: `fgnEarlySwap()` after `contractStart` on Dec 1, and `fgnDaily()` at day end.
  - `08_year_turn.js`: the late `contractStart` path also runs the swap.
  - `12_foreign.js`: `!q.fge` in `refreshFMarket` ag, `scoutFindWeek` and `fTop3`.
- No save migration is needed. New fields are `G.fgE`, `G.fgId`, `G.fgAl` and `p.fge`; all are created lazily and are RNG-free.

## 3. Agent-offer timing: before/after

Measured with `tools/measure-fgn-guide-1212.cjs`: the real winter start (W.win → claimTeam 3), auto-managed like check-same-output, Nov 1 to Mar 1. It counts agency candidates that newly appear on the market, by week from Nov 1 (week 0 = Nov 1–7).

Weekly new agency offers (seed 11 / 22 / 33):

| Week (from Nov 1) | Dates | Before (main) | After |
|---|---|---|---|
| 0–1 | Nov 1–14 | 0 / 0 / 0 | 0 / 0 / 0 |
| 2 | Nov 15–21 | 0 / 0 / 0 | 6 / 6 / 6 |
| 3 | Nov 22–28 | 0 / 0 / 0 | 6 / 6 / 6 |
| 4 | Nov 29–Dec 5 | 33 / 35 / 34 | 21 / 20 / 22 (6 of them on Nov 29) |
| 5 | Dec 6–12 | 4 / 4 / 3 | 4 / 4 / 3 |
| 6 | Dec 13–19 | 4 / 3 / 5 | 4 / 5 / 5 |
| 7 | | 5 / 4 / 4 | 5 / 5 / 4 |
| 8 | | 4 / 4 / 3 | 4 / 3 / 4 |
| 9 | | 5 / 3 / 5 | 5 / 3 / 3 |
| 10 | | 2 / 4 / 5 | 5 / 4 / 4 |
| 11 | | 3 / 3 / 2 | 1 / 3 / 4 |
| 12 | | 2 / 3 / 1 | 0 / 2 / 5 |
| 13 | | 4 / 4 / 4 | 3 / 3 / 5 |
| 14–16 | Feb | 0 / 1 / 3 | 1 / 1 / 1 |
| 17 | Feb 28–Mar 1 (Mar 1 refill) | 15 / 17 / 12 | 14 / 14 / 10 |
| **Total Nov 1–Mar 1** | | **81 / 85 / 81 = 247** | **79 / 79 / 82 = 240** |

- By construction, Nov 15 to Dec 1 matches main. On Dec 1 the refill is visible minus the 18 early offers: 33−18=15 on seed 11 (and similarly for the others), and 6+15 appear in week 4.
- Main RNG: per-day call counts are identical to main through Dec 14 on seed 11 (checked day by day). From Dec 15, AI clubs pick among a different set of candidates, so the run diverges. The difference after that is ordinary sample variation: weeks 10–17 move both up and down, and the window total is −7 (−2.8%).
- First version: E came from `fCandNew` with ids from `G.nextId`, which diverged on Nov 16. Two couplings were found and removed: `G.nextId`, which shifted the scout-find stats keyed by id, and `G.nmK`, which shifted the name picks that later stat sims depend on.

Quality (ovr of new agency offers in the window, 3 seeds pooled):

| | Regular imports n / mean / p25 / p50 / p75 / p90 | Asia quota n / mean / p50 / p90 |
|---|---|---|
| Before | 195 / 51.47 / 47.4 / 51.5 / 56.7 / 58.4 | 52 / 51.02 / 51.3 / 55.9 |
| After | 189 / 50.56 / 46.8 / 50.8 / 54.6 / 57.6 | 51 / 51.90 / 51.9 / 55.9 |
| Early offers only (weeks 2–3, regular, non-top-up) | 33 / 51.34 / p50 54.2 | |
| What they replace: main Dec 1 batch (week 4, regular) | 78 / 50.43 / p50 50.2 | |

The early offers are not weaker than the Dec 1 batch they replace. The pooled regular-import mean moved −0.9, with a standard error of about 0.9 for the difference. That change comes from the post-Dec 15 weeks, where the runs have diverged.

## 4. Checks

Full group runs were on the merge with origin/main 74c5699b. After merging origin/main 2c87fde4 and then b73cd6d1 and 52fd9594 (UI-only IME guard; build, static, fgn-guide rerun): build, static, `ONLY="fgn-guide"` 3/3, `ONLY="11-09b"` 34/34 (main fixed `ovsPlateFixture`), same-output with STRIP vs the 2c87fde4 and b73cd6d1 engines PASS, and screenshots retaken on 2c87fde4 (b73cd6d1 changed only the expansion-GM flow).


| Check | Result |
|---|---|
| build, check-static | pass |
| `ONLY="fgn-guide"` | 3/3 pass |
| `ONLY="외국인"` (294) | 281 pass, 13 fail. All 13 fail on main 74c5699b with the same message (11-18 #825, P2 11-19 store, 해외 리그 estimate, 3-3 pool return, 카페 11-21 Asia slot, 11-24 in-season direct signing, 11-25 MLB FA, 12-09 Asia ask, 4× 외국인 OB 12-12 `fob1212Pl is not defined`, ovs-league1-1212 `ovsPlateFixture is not defined`). 11-09f failed on this branch first (the weekly bundle had replaced the strong-candidate mail) and passes after restoring that mail. The group was run as 206 + the remaining 88 because the first run hit the 30-minute limit. |
| `ONLY="12-11"` (130) | 128 pass; 2 fail on main too (도루 견제 RNG, `playStylesVisible is not defined`) |
| `ONLY="11-09b"` (34) | 33 pass; 1 fails on main too (`ovsPlateFixture is not defined`) |
| check-same-output | The stored baseline is stale against main (it fails on main too). Against the main engine (`BASE_ENGINE=<main dist/engine.js>`) with `STRIP=tools/same-output-strip-fgn-1212.cjs`: **PASS** (3 seeds × 5 stages). Main R() calls are identical at every stage. Without STRIP the hashes differ only by the new inbox mails (fgA alerts, weekly bundle) and the mail-id renumbering that follows. This harness starts in January and ends at open+40, so it never reaches Nov 15. The winter-start divergence is measured in section 3: main R() per day is identical through Dec 14 (seed 11), and from Dec 15 the market contents differ (intended). |
| Screenshots | `docs/claude/fgn-guide-1212/` (`tools/capture-fgn-guide-1212.cjs`), 7 states × 1366×768 / 390px: no page scroll on PC, no horizontal overflow at 390px, no page errors. The calendar card takes about 80px on PC; the market list and "우리 외국인 선수" table scroll inside their own wrappers (visible height 108px → 67px for the latter at 1366×768, Nov 20). |
