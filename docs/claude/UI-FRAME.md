# Front Office UI standard · 2026-12-14

Use this guide when adding a feature, including screens contributed by a different session. The current owner review supersedes the early screenshots and the 22px roster target in the original handoff. The [visual review](ui-review-1213/index.html) opens on the roster. Move to the injury page to compare positions.

## Preserve familiar views (owner, 12-14)

When changing the UI, always keep the previous presentation selectable alongside the new one. Keep earlier options stable across updates. Place the choice where people use it and make switching back obvious. Persist the user's choice across reloads, independently of unrelated settings. Share one set of actions, data, bug fixes and game rules across views. Check both presentations with the same players, switch in both directions and verify the stored choice after a reload. Give the menu path and a comparison in the release notes.

The roster offers 목록 and 클래식 on PC and phones. The ability colour control offers 현재 색 and 이전 색 in the display settings. The independent 이전 차트 checkbox restores the blue fill and exact-grade markers. The default chart shows the five bands, a solid white outline and no markers. The dashed league reference appears only outside that outline. Keep all three preferences intact when selecting a skin.

Player 분석 opens 기존 분석 by default. Keep the 서번트 리포트 switch inside that tab on both screen sizes. Only the view preference (`fronttime-savant-report`) persists. Check both views, player and season comparisons, and missing samples with `node tools/check-savant-report-1214.cjs`.

Game settings open on 화면·표시 (표시 on phones). The main categories share a pinned toolbar with 탭별 보기 and 기존 보기. Keep both layouts bound to the same controls. Only the active category is mounted. Use the settings shortcut for the intended group and verify both modes with `node tools/check-settings-tabs-1214.cjs` and `node tools/check-rating-colors-1214.cjs`.

## Start with the page

1. Register each destination once in the shell. Reuse the section definitions in `src/ui/shell/01b_fm_shell.js`. Keep existing route keys and old links working. Open 경기 운영 from the sidebar on PC and from 메뉴 on phones. Keep it out of the squad tab row.
2. The shell controls the space between the tab strip and the first panel. The first panel begins **8px below the shell** and **12px inside each content edge**. Measure from the bottom of `.fmtop` including its divider, and from the right of the live sidebar. Below 1100px measure from the top of the active workspace or detail scrollport. Inset the first tab row or navigation by 8px. Leave another 8px before its content. Reserve space for the budget on tablets. Exclude system scrollbars from the available width. Both edges must stay fixed when opening a player, changing a profile tab, or switching to a coach. Never position panels using a screenshot's absolute coordinates.
3. Keep a single filter or navigation row. Group related choices at the left, then filters, with secondary actions on the right. Use a 32px toolbar when it contains one line. Let it wrap when the labels require it. Keep **8px** between separate panels and under a profile toolbar. The toolbar and its own table share an edge.
4. Place bodies in the existing workspace layout. A long list has one vertical scroll owner. All flex or grid ancestors must be able to shrink. Use `min-height:0`, `min-width:0` and `minmax(0,1fr)` where appropriate. The viewport stays fixed on PC. Use content height for short panels and cards. A short roster does not need filler rows.
5. On phones keep the back action, the main content, and bottom navigation reachable. Stack sections or open a selected detail in place with its own back action. Save the reading position. Allow horizontal movement inside wide tables, charts and tab strips. Call `tabRowHints()` on the standard strips so clipped edges show the direction of travel. Short phone labels must preserve the destination and the full menu wording in search. Never hide conditions, units or results via a generic small-text class.
6. Keep game-world data read-only in renderers. Use existing actions, visibility checks, units and estimates. Changes to layout must leave RNG, simulation, saves and access to actions unchanged.

### Navigation and header content

- Use an actual `nav` for links that jump between groups in a workspace, including the analyst assignments. Compact panels may fold a `.seg` of filters into 검색·필터 설정. Never send role navigation into that drawer.
- In short landscape view the bottom bar hides its icons. Keep unread counts and alert dots in the label flow. Check both 1 and 99+ against the button and label bounds. Portrait counts stay beside the icon.

- Give a destination one visible way in per navigation level. On PC the sidebar owns 소식함 and its unread count. Keep F4 and the broadcast shortcut when the sidebar is absent. The bottom bar serves phones.
- Use `headerBudgetAlert` for the compact warning. Keep the full balance in the accessible name and the link to finance, even when label and amount stack on small phones. Test a late October date and a negative balance, both on the home page and in trade. The title, date, search, calendar and advance controls must still fit at 320px.
- `showHeaderBudget()` governs the header in both shells. Show the full budget on the phone home page, during negotiation and on trade, recruitment, staff hiring, scouting, camp and financial or facility screens. A negative balance or exceeded budget retains a link to 재정 even when the normal figures are hidden. Never change spending limits or the underlying financial summary to simplify a header.
- 특성 도감 is in 설정 at `cfg:traits`. Preserve both routes through `A.go('roster:traits')` and `A.itab('roster:traits')`. Reuse the privacy checks for other clubs.
- When a picker has many people, keep the selection in view and give the choices their own pager, as in `plContacts`. Paging, sorting or closing a list must never perform an action on someone else.

- For a fixed-height mobile workspace, keep the safe area and visible viewport offset inside the shell. Its title starts at the first usable pixel. The content follows it and ends at the bottom navigation. Check the open keyboard, a collapsed browser toolbar and a full-screen display.
- When a group heading spans the whole table, pin its inner label and count within the cell. Test both scroll edges while a touch is down.
- A single-player fan post can resolve a duplicate name from its player reference. Keep explicit player identity markers and staff roles first. Avoid resolving multiple-player posts from a single reference.

### A new list

```html
<section class="card">
  <header class="ui-bar">
    <h2>영입 후보</h2>
    <div class="ui-tools"><button type="button" class="btn">필터</button></div>
  </header>
  <div class="ui-scroll" role="region" aria-label="영입 후보 목록" tabindex="0">
    <table class="tbl">…</table>
  </div>
</section>
```

Use the matching real action and existing table renderer. If the workspace already provides `.ws-scroll` or `.tw`, it owns scrolling. Omit the additional wrapper in that case. A fixed workspace can opt into `data-ws-fixed` when it already manages tabs and one native scroll area. Check the first and last rows by touch. Setting `scrollTop` alone can mask an input trap.

## Components and tokens

The source of truth is `src/css/zz_features/90_ui_frame_1213.css`. Files 91 through 97 contain scoped profile, roster, market, inbox, game plan, analyst and staff rules. File 89 contains the mobile reading and domestic map fixes. File 98 owns photo and gradient backgrounds, and file 99 the facilities workspace. Load new files through `src/modules.json`. Use the existing selectors or introduce a reusable class in the correct component. Avoid local height overrides and global changes to every button or table. Static lint rejects raw heights, font sizes and radii in new stylesheets. Leave the legacy allowlist alone.

| Use | Token or component | Standard |
|---|---|---|
| Page inset | `--page-x`, `--page-y` | 12px sides, 8px top in both shells |
| Button, select, compact tab, pager | `--h-ctl` | 24px, 28px at widths below 700px |
| Primary tab strip and panel titles | `--h-bar` | 30px |
| One-line action strip | `--h-toolbar` | 32px on PC, 44px for mobile person navigation |
| Roster and public roster | `--h-person-row`, `--face-sm` | 32px minimum, 24px portrait, 4px clearance above and below. The default phone overview uses `--h-touch` (44px minimum). |
| Tags, icons, phone touch targets | `--h-tag`, `--h-icon`, `--h-touch` | 18px, 16px, 44px |
| Controls and metadata, body, titles | `--fs-ctl`, `--fs-body`, `--fs-title` | 12px, 13px (14px on phones), 15px bold |
| Person attribute name and score | `--fs-attribute`, `--fs-rating` | 14px and 16px in the detail pane |
| Spacing and corners | `--space-1` through `--space-4`, `--r-sm`, `--r` | 4, 8, 12, 16px and 2 or 3px |
| Primary navigation | `nav.subtabs` | One continuous dark strip, selected cell visibly lighter |
| Local navigation | `.seg.itabs`, `.stx-tabs`, `.ibx-tabs` | Only for a different set of child views |
| Choice in the same view | `.seg`, `filterBar()` | One neutral track, selected cell lighter |
| Small actions | `.btn`, `.btn.primary`, `.tc-i`, `.ui-ctl` | Borderless, text and icons centered, keyboard focus visible |

Use the full 44px touch height for isolated actions, stacked itinerary choices and the bottom roster tools. In compact rows use 28px controls with clear gaps. An invisible extension is only safe if its parent reserves the whole height, as the 44px person navigator does. Do not expand every control, inline name or help target over its neighbours. Check the centre and four edges with `elementFromPoint`. Cards with several lines, form fields, and the continue action must fit their content. The phone bottom bar uses 52px plus safe area, with a shorter landscape layout. Phone menu rows use 44px. Preserve menu ordering and keyboard navigation.

## Colour and identity

- Neutral slate surfaces use `--bg`, `--panel`, `--panel2`, `--head`, `--sf0`, `--sf1` and `--sf2`. Use `--ink`, `--muted` and `--dim` for text. Keep dividers neutral. Use `--fr-open` and `--fr-hover` for selected and hovered elements. Use a tinted surface on the active tab. Use the navigation colours supplied by the active skin. Keep the entire tab row on one surface, including empty space. Avoid accent stripes, coloured outlines and saturated fills on reading surfaces.
- Pair `--go` with `--go-ink` on progression and primary actions. Gold needs dark text. It comes from the selected skin. Reserve `--good`, `--warn`, `--bad` and `--info` for meaning. Keep a text label or icon next to status colour. Use a visible focus ring on keyboard focus. Keep neutral toasts and monochrome navigation icons.
- Use `staffIdentity(staff, options)` for a compact face, name and role. The surrounding button or link owns the action. Use `personHero`, `personAttrs`, `personGrid` and `profileMetric` for full cards. Use an edge-to-edge portrait, a small team crest and the existing edit control. Preserve words when the game reports a qualitative trait.
- In scrolling lists, use `avImg` or an equivalent registered `faceViewAttrs` portrait. When a batch of photos arrives, update the registered images with `faceViewRefresh`. A full redraw detaches the row held by the pointer, drops ongoing touch input and cancels an action that still needs the original button. Preserve the full redraw on screens with custom, unregistered portraits. Exercise both a late image and an interrupted swipe.
- An uploaded club mark belongs on the original embroidery. Check the entire replacement box against the crown before ranking candidates and clip erasure and drawing to the same mask. Keep the source when uncertain. Preserve aspect ratio and the separate calibrated portrait paths. Verify the list crop and profile after upload, replacement and removal.
- Keep season, record label and value together in `.pm-stat`. A role, service record or injury alert may push the whole statistic onto a new line. Use the same profile target and alignment in search, offers and history. Keep the club crest and name next to the player where space permits.
- Use `uiCountry(name)` for a known nationality and `uiClubSeason(teamId, year)` for an identified domestic season. Both retain readable text. The game supplies the current crest and the correct season name. A region, an unknown origin or edited text must never receive an invented flag. The offline sprite covers 32 flags. See `tools/build-country-flags-1213.cjs` and [the licence](../licenses/flag-icons.txt).
- Use existing navigation icons and `reportMark` to identify the source of reports. Give icon-only actions an accessible name. Escape names and other untrusted text before interpolation into HTML.

### Skin choice

Choose a skin in the title screen’s 설정 or under 설정 → 게임 설정 → 표시 on a phone. On PC open 화면·표시. The same setting is available between jobs. All seven options share dimensions, markup, tab order, status thresholds, ability colours and scroll behavior.

| Skin | Navigation and panels | Player state |
|---|---|---|
| 구단 색 · 기본 | Use the employer’s colours on the title bar, main action and selection. Keep neutral tabs (`#1a232c`), sidebar (`#0b1116`) and phone bar (`#0a0f13`). Between jobs the fallback is blue. | Same as blue. |
| 직접 설정 | Use the saved primary and background colours, including the title, tabs, sidebar and phone bar. Dim bright reading surfaces and choose a contrasting label for the primary action. | Same as blue. |
| 블루 | Dark navy, blue selection and blue primary actions. Keep green for performance and positive status. | Thin expressions and arrows. Only the fatigue bar carries a colour. |
| 차콜 | Charcoal with green primary actions. The utility buttons pick up a surface on hover, focus or selection. | Thin expressions and directional arrows. The fatigue bar carries its warning colour. |
| 클래식 | Blue slate. Each utility has a filled surface. | Filled expressions and arrows. The fatigue number also carries the bar colour. |
| 버건디 | Oxblood navigation, warm dark panels and a brick-red primary button. Preserve separate warning marks and labels. | Outlined expressions and arrows. |
| 골드 | Warm graphite, gold selection and bright gold primary actions with dark text. Keep the star rating independent. | Outlined expressions and arrows. |

- Reuse `foSkinCard()` in `src/ui/shell/01_skin.js`. The browser stores `fronttime-ui-skin` and `fronttime-ui-skin-colors` separately from saves. Missing, invalid or incomplete preferences use `team`. Respect all explicit presets, including `base`. Only `team` follows a club change. In `custom`, 구단 색 가져오기 copies the current pair once. Accept only two six-digit hex colours. A blocked write keeps the current choice in this window. Update the document and pressed states in place so neither the selected tab nor the scroll offset changes.
- Put appearance tokens in `src/css/zz_features/90_ui_frame_1213.css`. The sample and live views share variables. Preserve target size and contrast on all seven skins. Use `foSkinTeam` for `tpal` changes and `foSkinPalette` to keep bright backgrounds, white photos and primary actions readable. Never branch on skin in game rules, page content or feature availability.
- Use native checkboxes and radio buttons with the shared `--control-mark` accent and visible labels. For new toolbar icons, use `--utility-bg` and `--utility-ink`. Keep player status art in `conditionArt` and `moraleArt`. Health or contract alerts need a text cue. Use `--go-hi` for the main action on hover. Let the active skin provide control colours. Avoid references to an individual club in a component.
- Open a populated table and a long player name on all seven skins. At the same scroll position check identical geometry, visible focus and the same grades. Check keyboard activation, phone taps and persistence after a reload.

### Background choice

The same display card includes **화면 배경**. Skin and background are independent. A new installation uses the skin's normal surface. The player can start with black for 단색, grey for 그라데이션, or pick both colours. Photos include 야구장, 경기 전, 단장실, 더그아웃 and 글러브. 내 사진 opens the local file picker.

- Keep a single `#fo-bg` behind the application. It ignores pointer input. Apply blur to the image, never to text, and keep sticky rows, menus and dialogs opaque. A new screen must let the main background show in open space. Do not set a page-wide solid fill for a new feature.
- Make the thumbnail a button labelled 배경 크게 보기. The native preview opens with the same crop, brightness and blur as the real background. 원본 보기 temporarily shows the whole source. Return to the filtered view with 적용 모습. Keep edits while closing with 닫기, Escape or the app back action. Restore focus to the thumbnail.
- Keep controls in `src/ui/shell/01a_background.js` and styles in `src/css/zz_features/98_ui_background_1213.css`. A skin switch changes only palette and icon treatment. It must leave the background source, colour fields, brightness, blur, aspect ratio, focus and current game alone.
- `fronttime-ui-background` in local storage holds the display preference. The local photo is a downscaled JPEG in a separate IndexedDB database (`fronttime-display`, store `photos`, key `background`). Keep it out of backups, game state, analytics, requests and patch data. Release old blob URLs when replacing a photo. A blocked store keeps a first selection in this window only. If replacing a saved picture, abort the image transaction when the preference write fails. A failed replacement or decode preserves the previous picture.
- Presets live in `assets/backgrounds/`. Register a full and a `-sm` WebP in `tools/build.cjs`. The site extracts hashed images for on-demand loading. The downloadable HTML contains both sizes. Test both versions, including a portrait photo, colour changes, a cancelled removal, confirmed removal and a reload.
- Every caption, filter label and status message needs a surface behind it. Check the lightest allowed photo and a solid white fill, including stand-alone text outside cards. `WALL_AUDIT=1` in the capture and gallery steps flags visible text directly over wallpaper. Inspect images and gradients manually as well.
- Contrast is measured against each skin's normal, alternating, hover and selected surfaces for the five ability colours and against both main button states for the label. Keep at least 4.5 to 1 for normal-size text. Check the result over both dark and bright user images. The surface and alternating stripe use `--fo-surface-alpha` and `--fo-stripe-alpha`. Test both over solid white at full brightness.

## Person profiles on phones and tablets

Use `personMasthead({portrait,identity,facts,actions,staff})` in `src/ui/components/53_person_card.js`. `staffProfilePanels` carries the same information to a side panel in a wide profile or to the masthead on a small screen. Use the same layout for players, managers, coaches, analysts and scouts.

1. Keep the back action and person selector together. Use the same sticky inset on every tab.
2. Show a square photo and its edit control. Use the real team crest, name and nationality when known. Show the role alongside the club for staff. Put descriptive tags outside the name used by the phone title.
3. Use three equal summary cells. For players show current ability, potential and salary. For coaches show basic coaching, development and salary. Use public managerial or role-specific attributes on other cards. Respect salary visibility. Keep the extension link next to pay when eligible.
4. Put the action strip, local tab strip, status row and tab content in this order. Keep the portrait and actions available on relationship and study tabs. Talk confirmations and cooldown dates go in the normal flow outside the row of buttons. Long names or numbers should increase height if needed.
5. Use `--face-profile` for the portrait. Phones under 360px use 72px. At 360–379px and on tablets use 96px. At 380–699px use 112px. A phone uses `--h-identity` and `--h-person-key` as minimums of 112px and 70px. Use the [annotated comparison](ui-review-1213/phone-profiles.png) or open the [player](ui-review-1213/player-390.png) and [coach](ui-review-1213/coach-390.png) separately. The seeded test at 390px checks all nine shared positions. Apply spacing with tokens instead of copying screenshot coordinates.

## Ability values

Use `FO_GRADES`, `ratingChip(displayedValue)`, `ratingDelta(difference)` and `ratingGuide()` in the shared runtime and person components. Use `profileMetric(label, shown)` for attributes. **Only the number carries the ability colour.** Overall and individual values never have a coloured box, glow or background. Use tabular figures. A signed difference has a small muted blue or amber background on the same baseline. The sign remains visible without colour.

| Band | 100-point display | 20–80 display | Token | Ink |
|---|---:|---:|---|---|
| 낮음 | 0–39 | 20–40 | `--grade-low` | #97A8B9 |
| 보통 | 40–54 | 41–49 | `--grade-40` | #EEF2F5 |
| 양호 | 55–69 | 50–59 | `--grade-55` | #F7E762 |
| 우수 | 70–79 | 60–67 | `--grade-70` | #FFC348 |
| 최상 | 80–100 | 68–80 | `--grade-80` | #FF805D |

The table above describes the optional 현재 색 and the unchanged assessment labels. The default is 이전 색. Preserve an explicit 현재 색 selection across reloads and skin changes. For colours use `ratingInk`, `ratingTextInk` and `ratingRanges`, which respect the separate device preference `fronttime-rating-colors`. 이전 색 uses the eight historical hues adjusted for text contrast. The colour boundaries use only displayed values. See `FO_PREVIOUS_INKS` and run `node tools/check-rating-colors-1214.cjs` for both scales, previews, independent settings and reloads.

Use the display scale once. Pass `absolute:true` for an explicitly fixed 100-point value and `text:true` for qualitative labels. Use the public midpoint of an estimated range for the band and chart. Preserve the range on screen. Never reveal a hidden value through colour, shape, a tooltip or a data attribute.

### Player state

- Reuse `condChip(p)` on a compact card and `playerStateIcon(p,'cond')` for the signed number and icon on our own roster. The field uses `conditionArt(condLv(p))` for the same drawing. A null result means unknown. A retired player in a past transaction has no current form.
- Keep the game’s `condOf(p)` and its sort value intact. Never substitute a color, an overall rating or a development delta. Use the five directions below in every view. Show the number in the tooltip and the accessible name. Reserve private fatigue and mood details for the user’s own players.
- Morale uses five expressions with the existing thresholds of 30, 45, 65 and 80. The number remains legible beside the expression. Keep fatigue on its five-part bar. Use the `--state-*` tokens for these marks. Ability numbers keep the grade colors above.
- The header’s global help toggle uses `ICO.help` with `aria-pressed`. Section tips use `ICO.info` and the existing localized tooltip. Keep the actual control centered. A larger hit area must leave its neighbor usable on a 320px phone and a 568px landscape phone. Back or Escape should close an open hint before its parent. Dismiss a hint when its anchor scrolls away, and allow long hints to scroll internally.

| Form | Direction | Description |
|---|---|---|
| +2 to +5 | ↑ | 최상 |
| +1 | ↗ | 좋음 |
| −1 to 0 | → | 보통 |
| −2 | ↘ | 나쁨 |
| −5 to −3 | ↓ | 최악 |

## Screen patterns

On a short landscape phone, a pitcher needs a draggable portrait, an independent instruction button and a visible rotation slot above the decision bar. Use the horizontal card at 700–900px wide and up to 500px tall. Check `document.elementFromPoint` at both drag endpoints, plus a real long-press gesture. A card can be partly covered even when the document itself fits.

- **Player profile.** On desktop use identity, skills, chart and position, and status and reports in four columns. The seasonal table shares the space below the skills. Use six labelled chart axes, a solid player outline, a dashed reference, and the five `--chart-*` fills. Keep chart fills independent of the number palette. Staff use the same attribute rows and score system. The radar belongs to players.
- **Attribute density.** Use three groups across the desktop skills pane when space allows. Give the attribute name and the score their own columns. Wrap long labels and expose the last rating by scrolling the skills pane. On narrow screens adapt the number of groups before reducing the text. A selected role highlights the matching row. The overall is still an unboxed number.
- **Position map.** In the desktop player profile keep the eight position labels in HTML over the drawing. Use the displayed defensive assessment and mark the main position with a light outline. Preserve hidden values for unsigned players and prospects in visible text, tooltips and accessible labels. The shared inbox field still uses SVG coordinates.
- **Squad.** Keep the role and name pinned, followed by number, status, selected columns and traits. The face and name share a cell. Always keep position. Fit the widest visible set of status tags, including injury or suspension days. Long phone names may wrap. Keep starters on position fills and reserves on neutral fills. Never overlap chips to save width. Keep number and fatigue gauge apart.
- **Classic desktop roster.** PC 선수단 → 선수 명단 → 목록 → 클래식 uses the existing roster rows, saved column order and rating scale. The optional view uses 40px rows, 28px portraits, 14px names and 13px scores at standard size. Keep the preference in `fronttime-roster-classic` on this device. Global sorting hides the section titles until 기본 배치로. Clearing filters keeps the preferred layout. The default desktop list keeps its existing size.
- **Classic phone roster.** 선수단 → 선수 명단 → 필터 → 보기 → 클래식 uses 48px minimum rows and sticky group labels. Store this separately under `fronttime-roster-classic-mobile`. The standard list keeps its row size and separates groups with rules. In 전체 both views keep the 2군 badge on reserve players when globally sorted.
- **Phone roster.** At `TWP_W` or narrower, place number below role and position and age below the name on the default team list. Preserve sorting on those fields. Keep current rating and potential together, with condition and fatigue visible at 390px even after sorting by rating. Leave the entire help icon clear of the squad selector at 320 × 568. In player comparison mode tapping the potential stars selects the row. Outside comparison it opens the scouting explanation. A user-defined column set keeps its order. Allow two or more lines for long names, suspension and injury duration.
- **Defensive lineup.** In 경기 운영 → 수비, keep 타순, 자리 and 이름 separate. Default to batting order 1–9 with blank order cells for reserves. The 자리 heading switches to field order, starting with the catcher. Keep the role description on the position and the shared condition indicator in its own column. Test both headings on phones as well as desktop.
- **Squad controls.** Lead with 야수 and 투수, scope and filters. The regular summary shows only current numbers and changes affecting opening day. Use 정원 for the full breakdown. Put number assignment, trimming and allowed editing under 관리. Keep saved column sets intact and offer 필터 → 열 구성 → 상세 기록 for the full line. Keep native select padding clear of the system arrow. On mobile constrain help hit targets to their column.
- **Native selects.** Reserve the browser arrow once. Measure the longest option, including 포지션 전체, with the active font. Check it at 1100, 1280 and 1366px, and change the selection both ways. Do not reduce the type size to fit a label.
- **Player decisions.** Use 관리 → 두 선수 비교 to pick two visible rows and open `pcmp2View`. Keep the selected players on the same sides in the cards, bars and chart. Canceling preserves the existing comparison. Retain the filters, table scroll position, keyboard actions and original profile links. Existing custom views are under 필터 → 열 구성. In 세부 능력, 역할 강조 changes the emphasis of displayed labels only. Use `PF_ROLE_FOCUS` and `profileMetric`. Avoid adding grades, changing scouting ranges or writing a new score to the player.
- **Trade.** Use the four existing routes for 선수 찾기, 선수 제안, 받은 제안 and 거래 기록. Keep full descriptions in navigation search. Share `tradePlayerRow`, `tradePersonLine`, `pMiniLayout` and `pMiniBody`. At 390px the avatar starts at 20px, has a 44px edge and the name starts at 72px. Under 360px use 36px portraits with names at 60px. Put the team crest and name on the identity line, with wrap space for long names. In historical records label the receiving club once. Never infer old salary, form or age from today's player.
- **Phone negotiation.** Use `tradePhoneDesk()` for portrait and short touch landscape. One workspace scrolls through controls and the available players. Keep the summary and review action reachable. Assign `data-ws-fixed` to the panel and scope `data-ws-key` to the list or review. Test the initial swipe, reversing at both ends, changing pages, selecting, reviewing and returning to the same list.
- **Phone free agents.** In 전체 FA below 700px, default to `faPhoneTable` with the same public `mkt4FaRows` as the full table. Show name, grade, age, position, rating, potential, asking terms and negotiation together. In both tables use the photo and player name to open the profile. Keep the rest of the row and the negotiation button linked to the negotiation room. Preserve offer state, notices and 상세 표. Use `wsTarget` in the stack and leave clearance for the sticky heading when returning from a negotiation. For short landscape screens use `data-ws-fixed="short"` to keep the secondary controls in the same scrolling region as the players. Test at 568 × 320 and 320 × 568 as well as 390 × 844.
- **Phone menu.** Preserve the destinations and indicators, pair short actions in two columns and let text wrap. Keep targets at least 44px tall. Check the final destination and the return route.
- **Scouting reports.** For one read-only request, use `requestTradeReport`. The temporary roster and league-slot caches end before rendering. Keep the control busy while it starts and discard a pending request if the filter or view changes. Confirm UI results, save contents and RNG with `REPORT_PARITY=1 node tools/check-ui-trade-1213.cjs`.
- **Trade actions.** Use `findTable` on wide screens and `trade-task-tools` for the two equal controls above the results. Keep the identity and action columns visible. Separate profile targets from market value, negotiation and offer buttons. Short mobile action rows use equal width tracks. State why a report is empty directly below its inputs. Use `moreMenu` for short-lived choices. Close on activation and Escape.
- **Loading.** The site title shows progress and the standalone game uses the existing wordmark while loading saved state. Reuse the logo and background in `.fb-loading`. Keep a live status, a distinct stalled message and a retry button on failure. Use real progress and remove the loading layer on completion without a minimum wait.
- **GM profile.** Line up 단장 정보, 내가 꾸린 팀 and 개인 생활·인맥 at the top of three equal tracks when the workspace has room. The page selector lives in the shell. The GM photo fills the inner width of its own row. Keep the name, both figures and details below it. Reserve scrollbar space inside both gutters on classic desktop scrollbars. Check overlay scrollbars separately on touch.
- **First winter.** `guideWinterSteps()` derives one list for home, the next step and action dispatch. Only offer actions available on the destination screen. The full list retains completed, future, delegated and inapplicable rows without active controls. Use `homeTaskMark()` for circles in both checklists. The SVG circle and tick share a centre at (10, 10). Avoid glyphs positioned by line height.
- **Foreign recruitment.** Check occupied slots even before the market opens. Use `fStayOf` and `fMaxYB` for the upcoming season and track the Asia slot separately. An undecided renewal still occupies the slot. A planned release frees it. The renewal decision remains a separate job. Re-evaluate after every change and before navigation or hand-off.
- **Staff and training.** Start person navigation on the left. Group market controls, filters, sort and view together. Show assignments as a list and one clearly titled detail. Separate the lead, assistants and focused players. On a phone, return to the list at its previous position.
- **Renewals.** Use `stRenewCell` and `stRenewAllBar` on wide tables and phone cards. Check a currently blocked contract and an eligible contract. Show both the expiring count and the smaller actionable count when some renewals are blocked. Preserve access to a full staff card from its identity.
- **Front office.** Use the department list beside the selected job and its candidates. On a phone show one at a time and preserve the way back. Show the incumbent, contract term, salary, and difference in the same ability as the candidate. Use the shared grading and difference tokens. Always confirm the named hire, term, salary and any settlement before changing the job. When removing a department head explain who would be promoted. Point at the live department vacancies after 1 November, and explain the opening date beforehand.
- **Analysts.** Use 상대 전력분석, 트래킹, 영상 분석 in that order. Group by actual assignment. Show the assigned skill and identify the strongest match explicitly, including ties. Keep empty groups and all nine people if the distribution is uneven. Never reassign anyone while rendering. Drag a portrait to a different column on PC. Use the role buttons for touch or keyboard access. Keep the monthly and league report reachable from the same toolbar.
- **Scouting.** Reserve independent space for the controls, map, key and table. Constrain the SVG to its own track. Allow the panel to scroll on short screens. Keep region names, investment levels and recruitment controls separate.
- **Tables.** Use sticky headers, the existing sort indicator and one scroll wrapper. Put term explanations on headings via `title` and a shared glossary in the panel header. Keep essential information inline. Write counts directly after labels, such as 주전 9명.
- **Scroll edges.** Keep native horizontal pan, vertical pan and zoom. Apply `overscroll-behavior-x:none` to the actual wide table scroller. Avoid page-level touch cancellation. At each edge check the sticky offset and seam between pinned columns. After returning to the first column the left gutter must be zero. Check touch in both directions and flag when a physical iPhone was unavailable.

### Stadium, training facilities and bus

- `src/gfx/facilities/iso.js` owns the drawings. Keep the same three-quarter angle, 430 × 240 drawing area, light direction and restrained team-colour accents. Load the club mark through `venueMark`. Accept embedded data from the standalone build and content-hashed local images from the web build. Use the geometric fallback for an unavailable, oversized or unsupported mark. Every paint server must be scoped by location and subject. Do not request images from other sites.
- `src/ui/facilities/62_iso_views.js` reads the current levels, bus class, project and construction data. The picture is illustrative. Put the exact values in accessible HTML. `facMax(k)` distinguishes three- and six-level facilities, `STAD_MAX` determines the stadium scale, and `BUS` supplies price, maintenance and travel fatigue.
- On PC keep all 16 choices visible at 1366 × 768, the selected detail in the middle and the home stadium and league comparisons on the right. A new selection starts at the top of its detail and keeps keyboard focus on the selected tile. Arrow keys move within the current group. Home and End select the first or last item. Use the stadium occupancy summary on the right if the centre already shows that park. Label projections separately from measurements.
- The attendance table is its own named panel. Keep short `data-wsl` labels for the picker. A league ranking needs our home record and at least one other home record. Use only clubs with home games for that comparison and the sum of actual game capacities for occupancy. Label projections. Identical bus fleets carry the common class instead of an advantage.
- The training map in `campus.js` and the inspector in `60_campus_panel.js` share `campData()`. Keep the facility scale and names tied to game data. Keep the animated map and its live inspector together, sized against their actual scroll region. When updating equipment, check the maximum level as well as an empty lot. Provide a labelled button for every selectable building so a small drawing is never the only way in.
- The map and inspector share a row at widths of 700px and above, and in landscape as small as 520 × 320. Use the actual height of the scroll panel for the SVG bound. Keep its width proportional to the current viewBox via `campBox`. Test a narrow plot such as the bus. The adjacent field should stay outside the zoomed area and the caption should stay in view. The tracks belong to `.cp-stage`. An unlayered `.cpwrap` grid in an older stylesheet will override this rule.
- In a fixed stack, `wsStackLocation` marks the visible card with `aria-current="location"`. Retain the same vertical scroller for the six destinations. Check the last location, scrolling by hand, returning to the first card, and arrival from the training map. The entire row should fit at 390px. Keep the focused button reachable on narrower phones.
- On the two facility screens keep the navigation fixed through `data-ws-fixed`. A new destination from a map click should override any delayed scroll restoration via `wsTarget`. After the jump check that the target title is visible. Test with the previous card scrolled to the bottom, in portrait and landscape.
- On phones show a compact picture beside the title and level. Expand in place and keep the full drawing, collapse and compare controls together. Every choice must be reachable through normal touch navigation. Funding buttons share the available width.
- Use `venueFigure` with `invPreview` for local changes. The figure may update or take focus without re-rendering the whole screen. Previewing any level or bus class leaves the current level, project, club cash, game day and save unchanged. A pending build previews its actual target. Hide unavailable higher levels. The purchase button names the next eligible class and its price independently of the row being previewed.
- Keep empty states honest. A dotted, dimmed plan is an unbuilt facility. Use `미보유` where no team has built it. Show permit and build status separately, report the completion date, and carry over the same eligibility and funding actions. Reuse `venue-meter` for level comparisons and never infer an effect from equipment visible in a drawing.

## Verification

Build both targets and follow the repository checks. Set `CHROMIUM_EXECUTABLE_PATH` to a local Chromium executable.

```sh
bash build.sh
bash build.sh --engine-out dist/engine.js
node tools/check-static.js
node tools/check-mobile-scroll-1213.cjs
node tools/check-ui-frame-1213.cjs
node tools/check-ui-focus-1213.cjs
node tools/check-ui-player-tools-1213.cjs
node tools/check-ui-staff-1213.cjs
node tools/check-ui-facilities-1213.cjs
node tools/check-stadium-40k-1211.cjs
node tools/check-gameplan-1208.cjs
node tools/check-ui-skins-1213.cjs
node tools/check-mobile-club-1214.cjs
node tools/check-cap-crest-1214.cjs --all
node tools/check-ui-background-1213.cjs
node tools/check-player-status-assets-1123.cjs
node tools/check-ui-trade-1213.cjs
node tools/check-ui-loading-1213.cjs
CHECK_SLOW=1 node tools/check-startup.cjs
node tools/check-onboard-winter-ui-1212.cjs
```

For quick iteration, use `WIDTHS=1366,390 ROUTES='player:bat|roster:status' node tools/check-ui-frame-1213.cjs`. Restore the full matrix before handing off shared styles. See [phone and logo checks](UI-QA-1214.md) for the scenarios and market deadline cases. Run the [capture workflow and targeted checks](UI-QA-1213.md) for systemic changes. Measure edges, verify that long content is reachable by touch and keyboard, inspect screenshots and confirm that user actions still open the intended records.
- **Reserve teams (12-14).** In 선수 명단, the footer opens the filtered 2군 group in 전체 with default ordering. Only clear the current segment's sort. 전력 구성 is a separate link. In the default 전력 구성 view keep 1군, 2군 야수, 2군 투수 and development players in one vertical sequence. Use 병역 for military details. 기존 보기 retains the old cards (fronttime-depth-cards). Run tools/check-mobile-club-1214.cjs depthFlow phoneClassic classic at both widths.
- **Mobile custom columns and scouting (12-14).** In the mobile roster list keep the number under the slot and show selected age/position under the name, even with a saved column set. Trim labels distinguish founding and rookie rounds. On the watch list, names open the available profile and 리포트 selects the in-page report. Position and source filters combine. See customWatch in tools/check-mobile-club-1214.cjs.
- **Preset tone (12-14).** Five built-in presets use neutral surfaces with accent text, menu indicators and primary actions. The 색감 control in 화면 스킨 switches the five presets together between 포인트 (default) and 기존 (the original full palettes). It is stored locally in fronttime-preset-tone. Team, custom, background and rating preferences remain independent.
- **Appointment preview (12-14).** In 단장 취임 use tpSquad for read-only browsing from comparison names or 선수단 보기. Only explicit start/choose buttons advance. Show the preparation notice in weak mode. Founding draft has no assembled team to preview. Check via tools/check-take-squad-1214.cjs.

### New game view (12-14)

New game, scenarios and founding order share the photo / previous switch. Keep fo-start-view local to the device and independent from skins or saves. Use only bundled FO_WALL_ART thumbnails. Filter scenarios on the existing world and draw the live order from G.fd.picks. The old presentation keeps the same actions and omits the new order strip. Run tools/check-start-view-1214.cjs with CHROMIUM_EXECUTABLE_PATH and optional SHOT_DIR outside the repository.
