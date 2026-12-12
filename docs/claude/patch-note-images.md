# Patch-note images (12-12)

## Item format
`src/ui/media/75_patch_notes.js` PATCH items: a string, or one object per picture:
```js
{s:'Item text (합니다체).', img:'assets/guide/<dir>/<slug>.<sha8>.webp', t:'Caption', w:720, h:409}
```
- `s` optional (12-07 picture-only items `{img,t}` still work; they don't count toward "N건").
- `w`/`h` = the file's pixel size (from `shots.json`); reserves space, no layout jump.
- Rendered by `pnItem` (game popup, list, post view) and `titlePatchNew` in `tools/lib/site-title.cjs` (title popup; items come from evaluating the PATCH literal). `<img loading=lazy>` exists only after the notes open: no image request on load when the popup does not show (checked 12-12).
- Standalone HTML has no guide files: `onerror` removes the img, text + caption stay.

## Size rules (enforced)
WebP, width ≤720px, ≤80KB, file name `<slug>.<first 8 hex of sha256>.webp` under `assets/guide/<dir>/`.
`tools/lib/pn-images.cjs checkPnImage` runs in `build-site.cjs guideFiles()` (build fails on a bad file) and in rule test `[패치 12-12 그림]` (also checks `w/h` match the file and each picture item has text and caption).

## Capture
1. `bash build.sh && node -e "require('./tools/build-site.cjs').buildSite({root:process.cwd()})"`
2. `node tools/capture-pn-images.cjs tools/pn-scenes/traits-1212.cjs` (optional 2nd arg = out dir; default `assets/guide/<scene.dir>`). Set `CHROMIUM_EXECUTABLE_PATH` as in CLAUDE.md.
   - Serves `site/`, opens the game, removes the title popup, runs `scene.setup`, then per shot `prepare` → crop (union of `target` elements, or `box()` rect) at deviceScaleFactor 2 → WebP encoded in Chromium (quality .9 down to .4 until ≤80KB, width ≤720). No native image tools needed.
   - Writes `<name>.<sha8>.webp` (deletes the older hash of the same name) and `shots.json`; raw PNGs in `$PN_RAW` (default OS temp).
3. New scene: copy `tools/pn-scenes/traits-1212.cjs`. Build state with game functions inside `withRng(...)` on a fresh `buildWorld`; set `UI.open` keys instead of clicking (clicks re-render and detach). Use a tall viewport for sheets so the scroll panel does not cut the box. Look at the raw PNGs before committing.
4. Paste `file`, `w`, `h` from `shots.json` into the item. Run `ONLY="패치" node tools/check-logic.js`.

## Cafe copy
Copy the same files to `docs/claude/<name>-cafe/` numbered in post order; add PNG copies (`convert x.webp x.png`) for the cafe editor.
