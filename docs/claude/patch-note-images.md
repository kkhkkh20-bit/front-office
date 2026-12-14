# Patch-note pictures

How to add pictures to a patch note (owner 12-12).

## Format

- An item in `PATCH[i].items` can be a picture object instead of a string:
  `{img:'assets/pn/<patch id>/1-name.webp',t:'짧은 설명(합니다체)',w:720,h:410}`.
- Keep the keys in that order. `w`/`h` are the real pixel size and reserve the space while the picture loads.
- Put a picture right after the sentence it shows. Old string-only notes render unchanged.
- Picture objects do not count toward "N건" in the note header.

## Size rules

- WebP only, width <= 720px, <= 80KB per file, 3–4 pictures per note.
- Files live in `assets/pn/<patch id>/`. `tools/build-site.cjs` (`guideFiles`) publishes them as site files. They are never inlined in `index.html`.
- The `<img>` exists only while a notice is open (in-game popup, board, or title popup) and uses `loading="lazy"`. Pictures therefore add nothing to the first load or to the save.
- The single-file `index.html` build has no picture files: `onerror` removes the `<img>` and keeps the caption.

## Capturing

1. Build the site: `bash build.sh && node -e "require('./tools/build-site.cjs').buildSite({root:process.cwd()})"`.
2. Write a capture script on the built site. Copy `tools/capture-pn-traits-1212.cjs`:
   - `startSiteServer('site')`, then `fronttimeOpen()`, then wait for `buildWorld`.
   - Play a real lite season (the loop in that script) when the feature needs in-season state. Do not fake game records.
   - Take element screenshots (`locator.screenshot()`) of the part the note talks about, at deviceScaleFactor 2.
   - `saveWebp(browser, png, file)` from `tools/lib/pn-image.cjs` resizes to <= 720px and lowers quality until the file is <= 80KB. It returns `{w,h,kb,q}`; use `w`/`h` in the patch item.
3. Run it: `node tools/capture-pn-traits-1212.cjs shots site <out>`, then copy the chosen `.webp` files to `assets/pn/<patch id>/`.
4. Rebuild the site and check the popups: `node tools/capture-pn-traits-1212.cjs popup site <out>`. This shoots the title popup and the in-game popup at 1366x768 and 390x844 and reports image load, page scroll and horizontal overflow.

## Cafe notice

- Same content in `docs/claude/pn-<topic>-cafe.md`.
- Use `[ ]` subheadings and 입니다체, with the reason first.
- Reference the same WebP files so the owner can upload them in order.
