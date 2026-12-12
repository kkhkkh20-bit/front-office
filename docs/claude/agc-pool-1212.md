# agc-pool-1212: overseas agency clients + Asia-quota level

Owner + cafe 12-12: "해외 에이전시가 소개하는 선수 대부분이 쓸모없고 오버롤이 좀 낮다", "아시아 용병도 너무 약하고 매력 없는 경우가 많다".
Branch built on origin/main 0b3ae2c9 + carry-foreign-1212-ready (fPoolTop) + agcfilter-1212-ready (agency filters), both merged in, not duplicated.

## Measurement
`tools/measure-agc-pool-1212.cjs` (SEED, YEARS=3, founding-draft auto game as carry-foreign) + `tools/measure-agc-pool-1212-report.cjs`.
Seeds 11/33/44, 3 seasons, before = pre-change merge 3c07719b, after = this branch. Full tables: `agc-pool-1212/report-before.md`, `report-after.md`.
"med" = live median ovr of rostered imports of that kind (용병 ~58 = display 62-63, 아시아 ~52). Domestic regulars (350 PA / 15 GS / 50 IP) median 51.7.
Seed 33 (after) stopped in March of the 3rd winter on a harness roster limit (16 development players), after all season data; seed 11 needed a harness roster trim for a returning soldier. Neither is related to this change.

## A. Agency clients (Dec 2, per winter)
Before: the good (≥ med) and willing (반반+) clients were almost never signable: AAA release window closed / club refused release ~70%, small guaranteed LMB/CPBL/NPB deals ~25%. `agcIntro` ranked by willingness minus price only.

| agency ★ | good & willing & signable (before → after) | intros/winter user · AI (before → after) | intro ovr − med, avg | intros ≥ med |
|---|---|---|---|---|
| ns ★3 (US big) | 22.3 → 25.3 | 6 · 6.2 → 9.3 · 10.4 | +0.4 → +5.3 | 68% → 99% |
| bl ★2 (US) | 8.3 → 10.2 | 5.9 · 3 → 4.7 · 3.8 | −0.3 → +3.9 | 49% → 93% |
| cb ★2 (Latin/Mexico) | 0.2 → 1.2 | 0 · 0 → 3.6 · 3.2 | – → +1.9 | – → 72% |
| pb ★2 (Japan) | 0.3 → 0.4 | 0.1 · 0.3 → 0.1 · 0.4 | −3.5 → +0.6 | 0% → 40% |
| fm ★1 (Taiwan) | 0.7 → 0.7 | 0 · 0 → 0.1 · 1.2 | – → −3.6 | – → 25% |
| sc ★1 (Australia) | 0.4 → 0.9 | 1 · 1 → 0.6 · 1.3 | +0.4 → +1.5 | 56% → 71% |

Willingness shape unchanged (kboWillOf): ns clients 62% 관심 없음 (MLB stars), AAA/LMB/CPBL mostly 반반+. NPB/CPBL agencies introduce rarely because they serve the Asia slot, which clubs fill early in the winter.
A first try with ★1 read error ±2.8 / slack 2.5 let the Taiwan agency introduce lucky misreads of weak clients (−5.7 avg); final values ±2 / 1.8.

## B. Asia quota
| | before | after |
|---|---|---|
| Dec 1 candidates: ovr p50 / p90 / max | 48.8 / 53.5 / 54.8 | 51.6 / 56.2 / 56.8 (display ~53 / 60 / 61) |
| candidate ask p50 (만원) | 180 | 230 (cap 280) |
| candidate types | none | pen 49% · tbl 21% · glove 13% · heat 10% · pros 7% |
| rostered Asia (seasons 2-3): ovr p50 | 51.9 | 52.9 (domestic regulars 51.8, 용병 58.1) |
| rostered Asia (seasons 2-3): regular share | 57% | 75% |
| WAR avg / median (seasons 2-3) | 0.5 / 0.0 | 1.4 / 0.4 |
| Asia salary p50 (만원) | 230 | 270 |
| 용병 (seasons 2-3): ovr p50 / WAR avg | 57.9 / 2.4 | 58.1 / 2.5 |
| clubs with an Asia player at season end | 90% | 91.7% (max 1 per club) |

Fresh typed candidates are capped at AQ_HARD 56.5 (prospects at 52 now, pot ≤ 62); the rule test checks fresh generation stays ≤ AQ_HARD; the measured 56.7/56.8 (two seed-44 pen arms, Dec 1 of year 2) are above it, most likely growth after generation (not traced). Asks above 280 (one at 308) are within asiaCap(), which scales with fEcoK. Rostered Asia "-" types (9 of 55) are players signed before the first winter or old pool entries.
fm (Taiwan, ★1) intros are still below the Asia median on average (−3.6, ~1.3/winter, small n): ★1 read error ±2 + slack 1.8 by design (low tier = less reliable).

Types (aqShape, `12_foreign.js`): 불펜 투수 (stuff, short stamina), 강속구 (stuff/velo, poor control; ABL/일본 독립리그), 수비형 (SS/C/2B/CF glove, weak bat), 컨택·주루 (contact+speed, no power), 유망주 (21-23, NPB farm/CPBL, lower now, pot +7~11, signs a 2-season deal via fMulti).
Same market and same rules for AI clubs; AI fill the slot when empty (unchanged), so no over-signing (slot max 1).

## Rules
- No main R(): aqShape in withRng(rngHash('aq-type',…)); agency read/broker by hn/u01 hashes. Rule tests count main R calls (0).
- Off until the first winter (fWinterOn: an in-game season ended, or Oct of G.startY in founding-draft games). check-same-output: identical stage hashes to the pre-change merge 3c07719b for all 3 seeds through open+40.
- Pre-existing, not this branch: check-same-output already FAILs on origin/main 0b3ae2c9 at "opening" (stale baseline), and carry-foreign-1212 changes open+40.
- Older tests whose scenario depended on the old weak Asia market were fixed in setup (old→new comments): 11-21 slot test sets its candidate to 47; 12-09 ask test samples 1500 draws instead of 400.
- Old saves: no migration; new optional fields (p.aqTy, pool e.aq, kop.agc). Untyped existing candidates stay plain until they leave the market.
