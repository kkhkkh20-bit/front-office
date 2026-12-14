# Portraits and uniforms

A face belongs to a person. The current job supplies the cap, badge and clothing each time a card is drawn. Transfers, promotions, school graduation and league changes use the normal roster operations. No job needs to copy image data between clubs.

## Showing a person

Pass a real player to `avImg(p, big)`. Use `{persona:'mgr', pid:m.id, team:tid, age:m.age}` or the corresponding `coach` object for a field job. Use `schCoachAvO` for school coaches and `portraitForeignStaff` for overseas staff. For a compact overseas record use `ovPortrait` or attach its `portraitRecord` to the public player card. Keep the player or staff ID when constructing a smaller card.

- `src/ui/assets/78e_portrait_people.js` resolves employment and identity. A live team wins over an old club in a career record. Domestic FA cards retain their previous uniform while in the FA pool. A listed overseas player needs a current club. Past stints, training visits and sister-club ties do not change their outfit.
- A photo address uses `s` for its collection, `c` for its slot and `t` for the source sheet. Optional `u` names the destination kit when the source is shared. Always call `kitForPhoto` for the outfit. Team and slot zero are valid.
- `faceSVG`, `faceCut` and `faceBust` share the address. The key covers the palette, crest revision and home/road state. `portraitReadOnly` avoids reserving slots on public cards. Reserve domestic slots from existing actions such as `chFaces`. Browsing an international roster must leave the save and simulation RNG untouched.
- `G.obFace` and the original player ID allow retired players to keep their face. The staff editor can choose a different photo. Ordinary office staff retain civilian portraits. Former players with an office role use neutral clothing without a club badge.
- Preserve custom images as complete photographs. Never paint over them. In-game templates remain dressable. A manually chosen template takes precedence over the appearance preset. Explicit `p.race` uses the four existing `CAST_RACES` keys and authored template metadata. Never classify an uploaded face. Clearing the preset reveals the stored assignment. Keep optional appearance fields through school records, archives and the compact international market.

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
- Keep user-edited crest positions away from the face. The staff editor reuses 40 civilian cells with fitted caps and jackets only when shown in a field job.

## Checks

Build both targets as in `AGENTS.md`. Run the following checks individually. Set `CHROMIUM_EXECUTABLE_PATH` to the local browser path where necessary.

```sh
node tools/check-static.js
ONLY="유니폼 12-14" node tools/check-logic.js
node tools/check-portrait-uniforms-1214.cjs --all
SITE_DIR=site node tools/check-portrait-uniforms-1214.cjs --all
node tools/check-face-pipeline.cjs
node tools/check-sheet-face-1118.cjs
```

The `SITE_DIR` run needs a freshly built split site. It checks the same public pages, saved four-preset editor, expansion draft, school and overseas careers, staff transitions, image regions and uploaded caps as the standalone run. The optional `--all` pass decodes every wearable template at both sizes, renders two contrasting uniforms on each source and checks cap, shirt, face and wall regions.

The pipeline fixture records exact identity slots, source addresses, encoding and eight allocation maps. Before refreshing that fixture, compare the same people against the preceding build and confirm a repeat run is identical.
