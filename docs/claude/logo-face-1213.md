# logo-face-1213 (cafe 12-13 김응삼)

## Bug: portrait face painted club colour after a colour/logo edit
- Cause: `capSelfMask` (v18 sheets, cells 160-359; club cap found in the photo itself). Busan's photographed cap is navy [37,42,61];
  its chroma is within the 0.22 threshold of a grey backdrop, so the crown flood fill ran into the backdrop, and the per-row
  "logo hole" fill then spanned the whole row (face included). capPaint's own skin protection was relative to that grey median, so skin was painted.
- Repro (seed 1213, all clubs, c1 #1b2a6b): 6 portraits with >15% of the face changed, all busan v18. After: 0 (also #ffffff, #f4c430; max 4% = brim edge).
- Fix: fill reaching the cell sides -> retry with the row backdrop rejected (>=22 from the edge-interpolated colour); still touching, empty,
  >30% of the cell or >85% wide -> null (photo left as photographed). capPaint never repaints skin-toned pixels under a non-red cap.
- Coverage (v18, 2,000 cells per size): busan 81 cells now via the retry; 2-4 cells per size (busan 245/332/336, incheon 183) keep the photographed cap.
- Old saves: same `logo.c1`; nothing stored changes.

## Feature: uploaded club logo
- `clubLogoSrc(tid)` = patch image `club:tid` or `logo.img` (data URL only). Token (length+FNV, memo) goes into portrait addresses as `a.l` and `faceKeyOf`.
- Kits: `uniRow` uses the drawn kit when a logo exists; `clubVectorArt` home/away put the logo where the wordmark was (cached per svg+token).
- Caps: club sheets (v6c/v13/v18) -> `capCrestBox` finds the crest blob inside the cap mask (contrast >55 luminance or chroma > ct+.12,
  strokes joined within n/96 px, skin band rejected); crest healed with cap cloth, logo drawn contain-fit. Found on ~99% of cells (3,600 per size);
  when not found and no colour change the photo is unchanged. Foreign/amateur/v27/school/expansion photos use their frozen crest anchors with the logo as mark.
- Not covered: coach/manager photos (f7c sheets; no cap recolour either).
