# Portraits and uniforms

A face belongs to a person. The current job supplies the cap, badge and clothing each time a card is drawn. Transfers, promotions, school graduation and league changes use the normal roster operations. No job needs to copy image data between clubs.

## Showing a person

Pass a real player to `avImg(p, big)`. Use `{persona:'mgr', pid:m.id, team:tid, age:m.age}` or the corresponding `coach` object for a field job. Use `schCoachAvO` for school coaches and `portraitForeignStaff` for overseas staff. For a compact overseas record use `ovPortrait` or attach its `portraitRecord` to the public player card. Keep the player or staff ID when constructing a smaller card.

- `src/ui/assets/78e_portrait_people.js` resolves employment and identity. A live team wins over an old club in a career record. Domestic FA cards retain their previous uniform while in the FA pool. A listed overseas player needs a current club. Past stints, training visits and sister-club ties do not change their outfit.
- A photo address uses `s` for its collection, `c` for its slot and `t` for the source sheet. Optional `u` names the destination kit when the source is shared. Always call `kitForPhoto` for the outfit. Team and slot zero are valid.
- `faceSVG`, `faceCut` and `faceBust` share the address. The key covers the palette, crest revision and home/road state. `portraitReadOnly` avoids reserving slots on public cards. Reserve domestic slots from existing actions such as `chFaces`. Browsing an international roster must leave the save and simulation RNG untouched.
- `G.obFace` and the original player ID allow retired players to keep their face. The staff editor can choose a different photo. Ordinary office staff retain civilian portraits. Former players with an office role use neutral clothing without a club badge.
- Preserve custom images as complete photographs. Never paint over them. In-game templates remain dressable. A manually chosen template takes precedence over the appearance preset. Explicit `p.race` uses the four existing `CAST_RACES` keys and authored template metadata. Never classify an uploaded face. Clearing the preset reveals the stored assignment. Keep optional appearance fields through school records, archives and the compact international market.

## Race tags (12-17)

`FACE_RACE` (`00y_face_race_data.js`, regenerate with `tools/dump-face-crops-1217.cjs` then `tools/gen-face-race-1217.py`) has one letter per FACE17 slot; upper case marks a weak tag. Sources: v17/v27 authored text, JP/TW sets, an eye review of AU/PH, else a skin-tone kNN (82% agreement with authored labels, no black/white swaps). FACE6 keeps `portraitPreset`. `78k_face_race.js`: `faceRaceNew` is true only for IDs above the counters recorded in `G.raceFace` on the first load (all IDs in a new game, never during `WORLD_BUILD`); `face17CatalogPool` then narrows to the race (nation, quota group, whole catalogue). The progress worker ships the same functions. Saved photos never move; the editor's 인종에 맞게 얼굴 다시 고르기 (single and bulk) is the only re-pick.

## Keeping people recognizable in long careers

An appearance edit reserves a matching slot and variation in `G.f29.profiles` for that player and setting. The editor prefers unused photos at the current club. Switching back restores the saved choice even after a transfer. Resetting to the default reveals the original assignment. Viewing a card never reserves an appearance preset.

`78g_portrait_careers.js` handles reservations. A slot from a prior job travels with the person, even when the destination already uses it. `PORTRAIT_NEIGHBOURS` lists visually similar photos to separate during initial assignment. When a pool runs out, prefer a different combination of the same stock photo and facial proportions. A finite gallery can still produce lookalikes. The assignment rules apply to all clubs.

| Person | Identity and reuse |
| --- | --- |
| Domestic player | Keep `G.f6`. Initial suggestions pair the roster and the available photos in age order. The normal player cooldown is 20 seasons. `G.f29.proLooks` distinguishes repeated automatic slots, including players between jobs or abroad. Visiting tournament decks use isolated photo assignments. |
| High school or college player | Reserve the whole class, keyed by `amDep` or the player ID. Prefer four seasons between uses at the same school. When all 33 appearances of one photo are reserved, prefer another source for a newcomer. Include graduates between jobs and overseas. Keep `schoolFaces`, `schoolLooks` and `fam` through promotion to a numeric draft ID. Expired temporary keys are pruned with the class history. Active overseas players still need their keys. |
| Domestic field staff | Keep the coach ID across promotions. `G.f7` holds the slot and `G.f29.coachLooks` the optional variation. Check every saved manager and coach who has held the selected slot, including people who have spent a winter outside all active rosters and markets. The older female staff collection shares numbers 196–207 with new male field staff. Only `G.fieldPhotoMen` disambiguates these numbers. School appointments use `G.f29.schoolBench`. |
| Department employees | Seat holders get priority, followed by candidates. Prefer a five-season rest after departure. Rebuild this index when the market or the department revision changes. The employee ID in `G.f7` survives birthdays, department changes and new contracts. |
| International players | `G.f17` keeps priority. The optional `G.f29.book` and `looks` cover compact records and direct signings. Reserve at load, import and world rollover. Weekly arrivals check signed players and other offers. A public preview is read-only. The normal and temporary signing paths use `foreignSigningLine` to retain the choice. Prefer a five-season break within a club and reserve separate slots for affiliates. |
| International field staff | `78i_field_staff.js` records only a slot for each locally generated appointment. The club, role and first year identify a tenure. Reserve the incumbent even when a retired player fills in. Use `ovsNative` with its own deterministic seed. |

On the first load of an older career, `foreign26Prepare` also prepares version 29. Keep explicit selections and existing player slots. Distinguish repeated stock portraits without changing those slots. Automatic duplicates in departments and implied overseas assignments can be reassigned once. A reserve player without a previously saved photo receives a permanent assignment. Loading the same result again must preserve all of these decisions.

`78h_portrait_age.js` renders age and facial proportions in both sizes. A young stock photo starts to age at 33 at the earliest, in four-year steps. Manual photos and picks skip these effects. The small and large image caches include age stage and variation. Never use the current year, a destination club or a screen visit as a new identity seed.

The five saved variation bits affect nose width, eye height, eye spacing, lip position and mouth width. Preserve both side contours and the lower fifth of the face. The career check compares all 33 renders of each fixture at both sizes, including the older school photo 169 and the international photo 972.

The older navy school and international sets have a blue-grey backdrop. `portraitNavyMask` measures the backdrop and selects cloth connected to the crown. `amPhotoCrest` filters each mark by pixel coverage and alpha. The uniform check exercises thin strokes, fractional placement, transparent margins and a bright cap against this backdrop.

## Cap embroidery and jerseys

[Compare studio players against finished club photographs](../cafe/2026-12-15-portraits-978.png) or [follow the same player through a club edit](../cafe/2026-12-15-portraits-978-edit.png). The 44 px insets use the list render. The larger images use the profile render.

The default [alphabet caps](../cafe/2026-12-15-cap-initials.png) use one letter in portraits, drawn avatars, kit previews, team selection and the 3D broadcast. In `78j_portrait_fabric.js`, `kitInitialSpec` reads the current nickname via `tnick` (abbreviation, final display-name word, then the saved nickname). Match a known English spelling by name, including the expansion pool. Schools use their own name. Unknown names use a Latin letter or the first sound of a Korean syllable. Add future name exceptions to `KIT_NICK_INITIAL`. Keep the cap-only paths separate from `kit.mark`, which supplies the complete badge for club screens and chest patches.

The v7 staff and v21 graduate home sets have their own poses and finished jerseys. For unchanged fabric, `kitHomeCapPatch` finds just the old symbol on the front panel. Staff HD photos store one cell each, so use the saved slot to look up the guide. The full-size jersey illustrations stay in `uniRow`. A cap letter and its PNG travel together to the match renderer so the first frame can show the correct letter before the texture decodes.

[Custom club logos](../cafe/2026-12-15-cap-uploads.md) remain available under 게임 설정 → 구단·인물 → 모자 로고. Preserve explicit values of `fronttime-cap-logo` (`initial`, `upload`, `auto`) in the browser only. A missing setting selects 알파벳. In 등록 로고 mode, `clubLogoSrc` resolves a patch before the settings upload. Fit the original artwork to the cap. Only 자동 선택 uses `kitSingleThread` to substitute a short mark for a detailed upload. Both older modes use `kitStitchSpec` for stock shapes, edited symbols, short codes and older monograms. Include mode and lettering in the portrait cache key whenever they affect appearance.

The [cap sizing comparison](../cafe/2026-12-15-cap-proportions.png) uses C 421, H 104 and S 699. Keep erasure separate from placement. `KIT_CAP_STAMP` fits the artwork square to 23.5% of the crown width (about 19% visible letter height). `kitPhotoStamp` uses cloth scanlines or measured v7/v21 widths in 128px units. Recheck the two angled and four low-contrast v18 thumbnails in `KIT_SMALL_PANELS` if their sources change. `kitPanelCrest` keeps the horizontal anchor and stops at the first gap above the hair. In `uniforms.mjs` size the mark separately for the 173 mm cap and 202 mm helmet.

For a new neutral sheet, measure the crown and visor with `kitCapProfile`. Keep any reviewed per-player mark anchor. Apply light and texture inside the existing cap matte. The source supplies the face, hair, brim and shadows. This is a static portrait with material shading. Keep the finished home photographs for the native players when only names or cap graphics change. Continue using the checked alternate poses for clipped crowns.

`kitJersey` selects the light cloth. On the dark studio sets, keep the bottom-up connection to the shoulders to protect white beards. `kitNeckline` follows both sides of the opening and `kitTailor` puts the collar and sleeves relative to that opening. College, legacy foreign and expansion photos with sewn trim keep their existing piping. Only the first 180 foreign source indices have that piping. Check both dark sleeves against the background and white shirts at actual list size.

## Yellow fabric

[Compare six portraits before and after the colour change](../cafe/2026-12-15-cap-colors.png). Both renders use the same face, team colours and badge. The first pair uses a sample crest.

Keep the stored palette and crest unchanged. `kitGold` converts a saturated yellow swatch to its cloth midtone. For example, `#efb734` gives `#f5ab20`. The photographer's exposure still determines the shade at each pixel. The old college set needs exposure relative to the cap because its original fabric is almost black. The older navy set also needs a light smoothing pass before embroidery.

Pass the original kit to the photo renderer. Use `kitClothView` once for the team preview, drawn portraits and matching uniform panels. It leaves a separately chosen shirt colour alone. In the native player sheets, keep the dye above the eye guides and check the underbrim on players with glasses. The uniform test checks raw pixels at both sizes and runs the whole catalogue in blue, red and gold with `--all`.

## Adding a kit

Use `kitForKey` in `src/ui/assets/78c_uniform_kits.js`. A kit provides `cap`, `accent`, `home`, `away`, an optional `jacket`, a pattern number from 0 through 7, and a mark. `kitRow(kit)` renders the two shirts and cap on a team page.

| Example key | Source |
| --- | --- |
| `0` through `19` | Domestic IDs. The club palette, expansion identity, logo editor, patch colours and uploaded crest are resolved at display time. |
| `'sch:덕수고'` | Full registered school name. Add a program to `AREA` through the existing school rules. An authored `BADGE_SCH` and optional `SCHOOL_PORTRAIT_KITS` colours take priority. A new program automatically receives stable colours and a school monogram shared with the ballpark. |
| `'MLB:0'`, `'NPB:0'` | Index within the canonical league. Keep the same key in `OVL_C` and `BADGE_OV`. MLB, AAA, NPB, CPBL and LMB have rosters. |
| `'ABL:0'` | Australian market clubs use the order in `NTN.AU.cl` and colours and initials in `KIT_AU`. They have no domestic-style standings simulation. |
| `'free'` | Neutral clothing without a mark. |

## Adding photographic sources

Keep existing slots and source coordinates stable. Register new modules in `src/modules.json`. Add the source selection to `kitPhotoSheets` and the garment mask to `kitPhotoCanvas` in `78d_uniform_photos.js`. Reuse an existing mask only with the corresponding sheet and resolution. Check both the list crop and the large portrait.

- The v23 expansion A artwork supplies the shared player and staff base. Run `python3 tools/gen-exp-portrait-patches.py` only when its embroidery changes. This rebuilds the reviewed rectangles in `00l2_exp_portrait_data.js`.
- The ten entries in `KIT_CENTRED_CAPS` select another crop of the same player for an edited crest. Preserve the native mask rejection guard.
- The two 4×4 original synthetic sheets in `00v_world_staff_data.js` contain managers and coaches in that order. The neutral blue caps and white shirts take club colours at render time. Linked former players use their existing photo first.
- The 50 original 6×6 sheets in `00w_portraits29_data.js` add 1,800 fictional portraits. They include 252 office employees, 324 domestic players, 144 players with additional appearance settings, 180 field staff, 108 college players, 540 foreign players and 252 overseas field staff. `78f_portrait_catalog.js` appends them after the fixed offsets. The split site extracts the WebP images and loads them on demand.
- Office sheet `staff-g` supplies 36 extra civilian portraits when the normal pool would reuse a photo too soon. The career test checks active offices and hiring lists monthly for 100 years in both 10- and 20-club leagues. It reloads the save every ten years.
- `00w2_portrait_guides.js` stores 12 coordinates per stock photo, including alternate shoots for some clubs. Each coordinate is in thousandths of a source cell after removing its gutter. Keep these aligned with the source slot. There is no on-device face detection and no analysis of uploaded images.
- Keep user-edited crest positions away from the face. The staff editor reuses 40 civilian cells with fitted caps and jackets only when shown in a field job.

## Checks

Build both targets as in `AGENTS.md`. Run the following checks individually. Set `CHROMIUM_EXECUTABLE_PATH` to the local browser path where necessary.

```sh
node tools/check-static.js
ONLY="유니폼 12-14" node tools/check-logic.js
ONLY="장기 얼굴 12-14" node tools/check-logic.js
node tools/check-portrait-careers-1214.cjs
SITE_DIR=site node tools/check-portrait-careers-1214.cjs
node tools/check-portrait-uniforms-1214.cjs --all
SITE_DIR=site node tools/check-portrait-uniforms-1214.cjs --all
node tools/check-settings-tabs-1214.cjs
node tools/check-logo-crop-1212.cjs
node tools/check-face-pipeline.cjs
node tools/check-sheet-face-1118.cjs
```

The `SITE_DIR` run needs a freshly built split site. It checks the same public pages, saved four-preset editor, expansion draft, school and overseas careers, staff transitions, image regions and uploaded caps as the standalone run. The optional `--all` pass decodes every wearable template at both sizes, renders blue, red and yellow uniforms on each source and checks cap, shirt, face and wall regions. It also checks the original poses and unchanged lower pixels on 5,440 v7, v21 and v23 home cells. The face assignment fixture stays in registered-logo mode. The second comparison allows only the expected change from WebP to composited PNG on native player and coach busts.

The career check uses real rosters and focused simulation of department turnover, class advancement and international seasons. It also checks the front office and coaching pages on desktop and mobile. Counts of unique combinations refer to the source collection, slot and variation. They do not measure visual resemblance.

The pipeline fixture records exact identity slots, source addresses, encoding and eight allocation maps. Before refreshing that fixture, compare the same people against the preceding build and confirm a repeat run is identical.
