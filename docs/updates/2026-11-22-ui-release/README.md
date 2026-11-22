# FA/list UI release

Base main: `cabbf1fbaa8bba8875e1a8ece758f3ef7c9af7bd`.
Branch: `codex/fa-ui-release-1122`.

## Player-facing changes

1. Unsigned domestic FA players keep their existing photo and former club uniform. After signing, their current club uniform takes precedence. Custom uploads and photographs-off preferences remain respected. The player's actual affiliation stays null while unsigned.
2. Remove ordinary-game name/keyword search controls from roster, FA/foreign/free-player markets, trade player lists, staff markets and personal contacts. Ignore obsolete stored UI queries; preserve other filters, name editing, admin-only lookup and contact shortcuts.
3. FA compensation grade chips show first/repeat FA or the applicable age/third-FA exception. Click/tap shows saved salary ranks and recorded prior FA year; pre-founding history is identified. Missing old rank evidence is not fabricated. This does not independently validate the screenshot player's grade.

The founding Front Cup fix already merged separately as #362 is retained. No engine, save structure, contract rule, AI decision or main RNG change is included here.

## Integration

Preserves the complete source branches for #363 and #364 plus the former-uniform fix. Conflicts in `06_fa.js` were resolved by retaining both the removed search controls/predicates and the grade helpers/chips; `index.html` was rebuilt. Existing tests that required the intentionally removed name input now assert its absence and preservation of filtering/list access.

## CI change requested by owner

The owner explicitly requested checks relevant to the change and faster delivery. Only this narrow reviewed UI-file allowlist may select the focused route, and only after rebuilding and comparing engine bytes to the PR base. Unknown paths, removals, renames, engine/core/modules/build/dependency changes and every main push keep the previous full route. The full engine tests and thresholds remain unchanged. Rules skipped on the proven UI route are reported as skipped, not passed.

The focused route includes builds, static, migration, all three feature regression scripts, face cooldown, PC/390px UI, actual phone/tablet experience and touch checks. Scope/final-gate unit tests and engine equality guard the route. Superseded checks are cancelled only within the same PR; main checks/deployments are not cancelled by that rule.

## Evidence and limits

- Independent feature checks: search 46, grade 20, FA portrait 22 assertions passed before integration; combined results and GitHub results are reported in the PR body and Checks.
- Main engine SHA256 is unchanged: `2a3f0318a3658add2ba672397d871fe9f74122e133aae55a73dbbc7be00a7bcd`.
- Scope/gate unit tests: 7/7, plus actual integrated-base proof selected `ui`.
- Existing frozen face-assignment fixture check fails on both unmodified main and the photo patch at line49. It is not reported as passing and its expected data was not overwritten. Original PR common failures (including engine SENS and stale search expectations) remain historical failures; only the owner-authorized relevant UI route is eligible for this release.
- No new long-season simulation or full `tools/check.sh` run for this UI-only release. Engine-changing PRs #357/#359/#360/#361 are not included and remain subject to their full checks.
- Browser checks emulate devices in Chromium; actual iOS Safari is not covered.

Main merge requires successful selected CI and no blocking review/conflict. Production completion requires observing the deployed release commit. No completed merge/deployment is asserted by this document.
