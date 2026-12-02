# In-season roster and recovery review — 2026-12-02

Branch: `codex/engine-rules`. Reviewed revision: `7ca9c1b`. Review only; no game-source changes, fixes or deployment. Three additional confirmed findings, twenty-eight open across these review batches.

## Actual play coverage

Continued the existing authorized local Gwangju test save through ordinary UI controls from March 28 to May 1, 2027. The club progressed from 1-1 to 13-17 (30 games, seventh). This is one continuing save, not a multi-seed test. No hidden browser state was accessed.

- Inspected medical risks, current injuries and post-injury recovery before and after date progression. May 1 showed five injured players and seven recovering. Yun Sinu returned in April (medical history records April 9); his profile showed four first-team starts / 19 innings and 97% recovery. The March 28 forecast was April 10; a one-day difference alone is not counted as a defect because the weekly recovery-first training path can shorten rehabilitation.
- The Kim Junghyeon extension request reached its deadline during progression; the later UI no longer showed it among outstanding decisions. Did not negotiate a new extension or verify every consequence of the default decision.
- Inspected entry management: 29/29 first-team, 62 current / 62 next-opening formal players, one development player. On May 1, used roster cleanup's **formal registration** for Seo Wonhui. Formal counts became 63/63, development 0/15; first-team remained 29/29. This was registration, not a first-team call-up or release.
- Reloaded and used Continue. May 1 and both formal counts (63) survived. Final captured browser warning/error list was empty. One browser automation click failed during the initial resume transition, then succeeded after reading the fresh page; not treated as a game defect.
- Actual UI evidence: uncommitted `artifacts/review-season-medical-may1.txt`, `review-season-entry-may1.txt`, `review-season-registered.txt`, `review-season-reloaded.txt`.

## 26 — P2: Incomplete injury recovery disappears from medical reporting at the growth cap

Sources: `src/engine/players/45_injuries.js:106-123`; `src/ui/shell/02_work_tabs.js:146-149`; related valuation use `src/engine/players/46_workload.js:68`.

`injRecover` deliberately retains `fx.hold=1` when the exposure target has been met but annual growth limits prevent restoring the remaining ability. It leaves the effect unfinished so recovery can continue next year. However, `injFxNow`, `injFxText` and `injNowList` all use only `got < need` to identify ongoing recovery, ignoring that retained balance.

Production-engine reproduction: a synthetic batter at the annual +5 ceiling has recoverable losses of two contact and two power points. Before recovery he appears in the medical list. Calling `injRecover(p,120)` fills all 60 required exposure units, but ability remains unchanged and both applied amounts stay zero; `hold=1`, no completion year. The recovery list is now empty, the medical list omits him and the profile recovery text is empty. Advancing the fixture's year and calling recovery again restores the ability, demonstrating that the original state was unfinished rather than permanent loss. `medTradeF` also stops applying its ongoing-recovery discount through this same selector.

Scope: reproduced with the complete production engine and the actual UI list selector, without helper stubs. The player and growth ceiling are controlled fixture data; this was not observed in the live save.

Suggested fix: derive unfinished recovery from both exposure and remaining unapplied recoverable loss/hold; share it across medical lists, profiles and valuation. Explain that the annual growth cap delays the remaining recovery. Regression: exposure met + held balance must stay visible until the balance is restored; genuinely completed effects should disappear.

## 27 — P2: AI development promotion ignores committed next-opening roster places

Sources: `src/engine/players/03_depth.js:216-224`; `src/engine/draft/11_founding_draft.js:204-205`.

Manual `fromYS` reserves places for future joining/discharge using `milRosterAt` and `rosterProj`. `aiYsUp` checks only current `rosterN`, so the same registration is allowed for AI when it is rejected for the user.

Production-engine reproduction: one club has 67 current formal players, one formal player joining next year, and a development candidate well above its bottom roster. Current count is 67; next opening is already at 68. Temporarily treating that exact club as the user, `fromYS` rejects with the 68-player future-capacity message and leaves the candidate developmental. Restoring AI control and calling `aiYsUp` promotes him: 68 current / **69 next opening** against limit 68. No helper stubs are used.

Scope: synthetic roster in a fresh full engine, not a live AI violation observed during the continuing UI game. It proves the immediate next-opening commitment overflow and parity mismatch; it does not claim that next year's automatic roster cleanup leaves 69 registered forever.

Suggested fix: share the manual current/future/discharge capacity check with AI promotion, including any planned downgrade, before mutating either player. Regression: equivalent user/AI clubs with an incoming player or a military return must make the same eligibility decision.

## 28 — P2: Third-squad classification mixes lifetime-in-season appearances with a shorter demotion window

Sources: `src/engine/players/03c_third_squad.js:14-24,30-32`; growth consumers `src/engine/staff/24_coaches.js:119` and `src/engine/staff/52_staff_profiles.js:65`.

`sq3FutShare` counts club games only since the player's latest demotion, but reads the player's entire current-season futures game total. Appearances before an intervening call-up are incorrectly credited as appearances after the latest demotion. This can suppress both the development-squad tag and the retained-squad coach share.

Production-engine reproduction: ten futures appearances before a call-up; after a later demotion the club plays ten games and the player appears in none. The full-season line still has ten appearances. The function returns `n=10`, `u=1` (100%), and `sq3Tag` returns null instead of the low-participation development tag. The denominator's start date equals the latest demotion date. No helper stubs are used; the fixture supplies that explicit chronology and corresponding season/game records.

Suggested fix: use matching intervals for numerator and denominator. If per-game player records are unavailable, preserve a futures-appearance baseline at each demotion or track the current stint; handle same-day games and transfers consistently. Regression: prior appearances followed by promotion and re-demotion must not inflate the new stint, for batters and pitchers.

Existing `[3군 11-25]` tests all pass, including tags, coach attribution and RNG stability. They do not cover this prior-futures-appearances plus re-demotion case.

## Verification and limitations

- `node artifacts/review-season-repro.cjs`: all three existing defects reproduced using the full `dist/engine.js`, fixed seed 20261202, and the extracted current `injNowList` selector. These assertions confirm defects, not fixed regression passes. Fixtures never read or alter the browser save. Script and JSON remain uncommitted under artifacts.
- Fresh `node tools/check-static.js`: problem-free, 10797 declarations.
- Fresh `node tools/check-foreign-market-baseline-1124.cjs`: `PASS full newGame state and main RNG match main16c369cd`, 1511372 calls.
- `ONLY="[3군 11-25]" node tools/check-logic.js`: `규칙 점검: 4개 모두 통과`.
- Node localStorage experimental warning only. No new unexpected test failure.
- No source changes, builds, full rule suite, new mobile layout coverage or multi-seed season run. All three new defects are production-engine fixture reproductions, not claims of observing those exact edge cases in the live UI save. No fixes/deployment performed.
