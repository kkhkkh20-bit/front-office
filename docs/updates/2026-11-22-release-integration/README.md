# Combined release candidate, 2026-11-22

This is a reviewable integration branch, not an operational release. Production is still87a5c2ab. Source checkpoint fa87e8b5 combines18 open-PR sources; original rejected #328 remains a separate limited preview. Optional Google code remains disabled without a Client ID.

## Included work

- Settings/cosmetic drafts, CSV faces, protection roles, persistent difficulty/profile/chart choices and PNG output (#350/#351/#367).
- Contracts, posting rights/deadlines, 100-pitch and real-run starter management, roster projections, contact identity, career/recent records and related UI (#277/#354/#356/#357/#360/#361).
- Regular-title congratulations/fan/owner messages, preparation interviews, postseason main presentation and streaks (#353/#355/#359). No new cash reward for regular-season first place.
- Stadium appearance/backstop advertising, broadcast cards/ball visibility/sound, existing swing preserved (#326/#336/#337).
- Overseas menu/cards/deep information and compact roster/staff screens, remaining bulk name search removal (#347/#348).
- Optional Google/account-bound cloud storage with guest continuity (#349). Actual enabled login requires configuration and real verification.

Original ancestry was preserved where possible. Stadium changes and remaining density changes were extracted/reconciled; superseded PR cleanup must wait until the verified integration release. Generated HTML is rebuilt from combined source; old branch HTML never replaces the final build.

## Merge reconciliation

Source conflicts preserve all test groups and targeted protections. The rules file keeps both contact/recent-record tests and media streak tests. Offer-review keeps the stronger explicit player-ID assertions. Site packaging includes both the postseason city photo and lazy event photos. Shell rendering retains both overseas routing and optional GIS mounting. Current FA photos, compact grades, search removal, profile/save fixes, delegated undo and medical recovery remain part of the source.

## Verification checkpoint

Root build2/static9161 pass; root195 units have one missing sound-helper fixture failure(194 pass), under repair. Component gameplay arm12, rules34, UI/offer10 and strict3season pass; zero illegal new PA above100 across432 managed starts. Media title22/streak21/package53/single-file51/spoiler17 and current PC/mobile checks pass; its stopped duplicate strict runs are not counted. Stadium geometry/audio/PC+phone real GPU/site/migration checks pass; its interrupted strict is not counted. Management density/bulk/FA/settings/PNG/review/overseas checks pass. Account88/storage16/modules6 plus guest/queue/IDB/import/orphan checks pass; enabled Google E2E remains blocked. Refer to each component report for exact local limits.

Full combined CI, full/QUICK local tools/check.sh, final combined long simulation and operational deployment are not yet complete. Historical face-fixture correction is undergoing independent review. No known failure is waived; no statistical threshold is lowered.
