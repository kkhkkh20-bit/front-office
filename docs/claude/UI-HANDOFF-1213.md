# UI handoff · 2026-12-13

Start with [UI-FRAME.md](UI-FRAME.md) for new screens and [UI-QA-1213.md](UI-QA-1213.md) for measurements, checks and examples. The local branch is `codex-ui-1213`. It combines `gap-1213` (d841b42da) with `ui-p2-1213-ready` (6b4d55aa0) in 6afc1076d. The first follow-up e2b757d68 isolates the urgent mobile scrolling and domestic map changes.

The [original pictures](ui-handoff-1213/) predate the removal of button borders. Use the [current comparisons](ui-review-1213/index.html) when reviewing changes. The owner reviewed the original 22px rows and asked for more vertical space. The roster now uses a 32px minimum. The latest rating palette is in the shared standard.

## Owner decisions for future work

1. Use one neutral tab strip and a lighter active surface. Keep the club colours for actual crests and uniforms.
2. Use the same borderless buttons, small actions and icons on every screen. Keep the keyboard focus ring.
3. Reuse the control heights, type sizes and spacing in the frame. Preserve touch areas and line wrapping.
4. The shell owns the first content edge. Match 8px below the tab band and 12px on both sides. Detail navigation, regular workspaces and mobile profiles use it too.
5. Keep core values, units and results in view. Put secondary help on the appropriate heading or in the shared help control.
6. Keep the position, player name, number and status columns distinct. Show injury days, all visible status tags and full player names. The traits column comes last.
7. Keep the PC page fixed. On a phone check that a real swipe reaches both ends of the only vertical list. Avoid competing scroll owners.
8. Preserve the menu order and the existing routes. A destination offered in two places can share a single visible control in the same context. Never hide a unique action.
9. Multi-line options and summaries grow with content. Align player and staff photos, name, summary cells, actions, tabs and status. Use the shared text-only rating scale. Separate the delta and the chart from this scale.

The original tasks for the four-column profile, roster, scouting network, inbox, game plan and two-size captures are covered in the new review. It also covers staff profiles, coaching assignments and nine analysts. The [cafe notice](UI-NOTICE-1213.md) is a draft. Follow the repository's current release workflow. Publication and deployment require the owner's request.

## Latest review

- This branch is the independent UI pass. The deployment check for `asst-renew-1212-ready` and `mobile-fix-1213-ready` has a separate worktree and test record. Keep it separate when reporting published changes.
- The four trade tabs share the same player block and equal task controls. Compare the [four phone tabs](ui-review-1213/trade-tabs.png) and the [desktop table](ui-review-1213/trade-sell-1366.png). Actual offers and historical players use different data.
- New components must work on 블루, 차콜, 클래식, 버건디 and 골드. Read the skin tokens in [UI-FRAME.md](UI-FRAME.md#skin-choice), test all five choices and leave the grade scale and layout unchanged. The device preference never goes into a game save.
- [Background settings](UI-FRAME.md#background-choice) are independent of the skin. Test both the solid and photo options with the normal player grades. Use the display card and keep all photo data on the device. [Skin viewer](ui-review-1213/skins.html).
- A round arrow denotes condition. Expressions denote morale. Use the role selector to highlight existing skill rows. 관리 → 두 선수 비교 uses the existing scouting comparison. See [role emphasis](ui-review-1213/roles-bat-390.png) and [comparison](ui-review-1213/player-compare-390.png).
- Startup uses the existing logo while scripts or a saved game load. [Review a failed startup and the retry control](ui-review-1213/loading-retry-320.png).


- Find the trait book in 설정 → 특성 도감. Old squad links still open it. Management and detailed stats remain available from 관리 and 필터 → 열 구성.
- The sidebar or bottom bar carries the inbox. The header shows budgets on relevant screens and preserves alerts. Check GM columns and photo bounds on desktop and phone.
- The winter checklist shows currently available decisions. Use 전체 보기 to inspect the other states. Compare [the completed recruitment row](ui-review-1213/winter-all-390.png) with [a vacancy in December](ui-review-1213/winter-open-1366.png).
