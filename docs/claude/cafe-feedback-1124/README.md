# Café407–410 review, 2026-11-24

These are actual browser captures of prepared test games, not the reporters' saves. Before: main38841a28. After: the fixes integrated with PR417's compact controls and public-roster screens. The original FA screenshots and save were unavailable; the reported50억 losing offer has not been independently reproduced.

## Verified behavior

- Closed last-look offers return a specific reason without changing the offer, promise, money, relationship or shared RNG. Valid offers still sign; external-FA quotas, expiry, prior-club ownership and market membership remain enforced. The offer comparison names the home-club preference.
- Eligible injured foreign players can open the real selector even from the Asia category, clear stale position filters and register an actual replacement. Short injuries keep a visible disclosure with the real engine's eligibility reason. The diagnosis threshold is42days, including an active original diagnosis after remaining rehab drops below42days.
- Vacant coach jobs come first in the roster and native role selector. Selecting the vacancy opens matching real candidates. Personality navigation uses the existing mgmt route and observed prose, with the source and uncertainty visible.
- Spring training includes eligible healthy Futures players. Camp help distinguishes training attendance from manager-selected practice-game appearances. There is no new manual camp roster or growth-balance change.

## Validation

- Engine and actual PC1706px/phone390px controls:10/10. These include an actual injury-replacement signing and the last-look rejection reason with explanations hidden.
- Existing11-06c rules:6/6, including the prior no-success-on-closed-negotiations case.
- Static:9,349 declarations pass.
- Seeded initial-world equality against main38841a28:183,693 RNG calls each; only amBootMs, a boot-performance measurement, is excluded from the JSON comparison. SHA256: 17034a0e5d8a4b3ba9bab80c3a69d98d0ac03aec24ac8daba8699f8954677f07.
- Full GitHub CI must finish before normal merge. Café replies are drafts for use after deployment verification.

## Actual before and after

| Screen | Before | After |
|---|---|---|
| FA closed last look, PC | ![](before/fa-lastlook-1366.webp) | ![](after/fa-lastlook-1366.webp) |
| Coach vacancy, phone | ![](before/coach-vacancy-390.webp) | ![](after/coach-vacancy-390.webp) |
| Personality, phone | ![](before/personality-390.webp) | ![](after/personality-390.webp) |
| Short foreign injury, phone | ![](before/foreign-conditions-390.webp) | ![](after/foreign-conditions-390.webp) |

[Copyable café reply drafts](cafe-replies.html)
