# sponsor-1213 (players: sponsors felt repetitive)

Engine `src/engine/finance/49b_sponsor_v2.js`; hooks in `49_sponsors.js`, settlement (`08_season_events.js` → `sponV2Season`), migration (`10_draft.js` → `sponV2Migrate`). UI `43_sponsor.js`, person card, menu, offseason prep.

## Rules
- Off for the new game and first season (world identical to main: same-output vs a fresh main baseline PASS, 3 seeds × 5 stages). `G.sponV2 = y+1` is set at the first real settlement (never in buildWorld). Old saves switch at their next settlement; running contracts stay.
- 33 slots, 5 groups (메인 / 유니폼·장비 / 구장 / 공식 파트너 16 industries / 디지털). Bases sum to the old 4700 × economy × club value.
- 24 fictional industries × 8 companies (size, HQ region, image sensitivity 1-3, preferred club). Local firms ×4 weight at the home club, ×0.1 elsewhere. Industry cycle ±15% over 4-7 seasons. Recent companies ×0.3 weight (variety).
- Partners are industry-exclusive. A rival offer (15% per window per partner) or any offer in a partner's industry is a clash: never auto-signed; accepting cancels the partner. A partner offer is refused while another company of that industry holds a slot.
- Clauses: ps/champ bonus, attendance bonus (last season ×1.00-1.06), star retention (-20% next year if the star leaves), image (warning, then hashed termination after 20+ days: press<35, 6+ losing streak, scandal in 40 days), local duty (fan + min(1, 0.15/event) at settlement).
- Renewal talks mail/news on Aug 20 for contracts ending that season.
- AI clubs: stored books `G.sponAI[tid]`, rolled at settlement with `withRng(rngHash('spon','ai',…))`; pay = fx × economy (old ×0.85 rule) with the same clause effects. Reading never mutates (projection on a copy). Taking over a club inherits its v2-only slot contracts.
- RNG: legacy slot keys keep their main R() draws (v2 terms overlaid on a hashed stream); v2-only slots never touch main R() (offers, counter, pitch, monthly checks).

## Measurement (tools/measure-longrun-1212.cjs + tools/lib/spon-1213-measure.js, seeds 11/22/33 × 5 seasons; report: tools/report-sponsor-1213.cjs)
| season | before | after | diff |
|---|---|---|---|
| 1 | 637.5억 | 637.5억 | 0.0% |
| 2 | 689.7억 | 719.7억 | +4.3% |
| 3 | 733.6억 | 743.0억 | +1.3% |
| 4 | 742.5억 | 763.6억 | +2.8% |
| 5 | 741.2억 | 771.4억 | +4.1% |

Seasons 2-5 total +3.1%. Per club per season min/avg/max: before 41.5/72.7/150.4억, after 42.9/74.9/159.8억 (max = independent club with its main sponsor).
Variety: user club 59 contracts / 42 companies (repeat 29%) → 293 / 233 (20%); AI clubs (per club) 2298 / 1697 (26%), before none.

## Checks
build, static, ONLY="스폰서" 45/45 (7 new), ONLY="12-11" 133/133, ONLY="11-09b" 39/39. Screenshots: `node tools/capture-sponsor-1213.cjs <index.html> <dir> <tag>` (1366, 390: no page overflow).

## Known
- First-season legacy company names (SPON_CO) are kept to keep the new-game world identical; some resemble real names. The v2 catalog does not reuse them.
- Rival offers and image warnings are user-facing; AI clubs get the same money effects without the choice.
