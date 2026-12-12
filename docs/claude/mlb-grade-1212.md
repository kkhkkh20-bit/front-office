# MLB grade / one evaluation scale (12-12)

Branch `mlb-grade-1212-ready`. Original brief: rescale the MLB 20-80 grade. Scope widened mid-task by the delegating session (owner): every player evaluation on the one absolute 100-point scale, no per-league relative grade, a shared band table, and a patch note.

## Bug
`mlbGradeOf = 50 + ovr - LEAGUE_LV.MLB.st (73)`, 1:1 on the internal scale, so internal 80 (display 96, MVP by the 11-29 notice) read `메이저 기준 56/80`.

## Callers (step 1): all display-only
| Function | Callers | Effect on outcomes |
|---|---|---|
| `mlbGradeOf` | `mlbScoutTxt`, `mlbScoutMail` (Nov 1 mail) | none |
| `mlbRoleTxt` | `mlbScoutTxt`, `mlbScoutMail` | none |
| `mlbScoutTxt` | posting result mails in `ovsDaily` (refused/no offer, signed) | none (mail text only) |

Posting decisions (`postPm`, `postAmt0`, `postYrs`, `postEst`, `mlbOf`, offer/accept logic in `ovsDaily`) read `ovr(p)` directly and never read the grade. So no old-value internal function was needed (step 3); the decision paths are unchanged. A rule test swaps the text functions and checks that `postEst/postPm/postAmt0/postYrs/mlbOf` give the same output and that no main `R()` call is used.

## Change
- New shared `absEvalTxt(c)` in `src/engine/players/65_cur_eval.js`: `${dv20()?'20-80':'100점'} ${dv(c)} · ${curBand(c)}`. Number from `dv` (the one display function; with the 20-80 setting it is `dvKbo`, still one scale for every league). Band from the existing `CUR_TIERS`/`curBand` (owner 11-28 table: 95 MLB MVP, 90 all-star, 85 regular, 70 domestic top, 66.5 특급, 60 상급, 50 주전, 46 rotation, 41 1군 후보, 35 and below 2군/육성), which already matches the 11-29 notice. No table edit.
- `src/engine/market/35_abroad.js`: removed `mlbGradeOf`, `mlbRoleTxt` and the `국내 기준 n/80` text. `mlbScoutTxt` and the Nov 1 scout mail show `absEvalTxt(ovr + same public noise as postEst)` plus the band anchors (MLB regular 85, all-star 90, MVP 95+).
- `src/engine/players/94_tryout.js`: tryout estimate label `cw` (a tryout-only 4-step table: 1군 백업감/1.5군/2군 주전급/2군 하위) now `curBand(cur)`. Display-only (tryout table, scout card note, result mail); `tryVal` ranking does not read it.
- Patch note `2026-12-12-one-scale` on top.

## Audit of other evaluation displays (no change needed)
Scout reports (`dvRep`/`dvG`), the player profile current ability (`curBand`) and the editor already go through `dv`/`dvG`, i.e. the same absolute scale. Not checked screen by screen: draft/amateur, foreign candidate and staff opinion screens; the grep for `기준 ${..}/80` and for ability-band ternary tables found only the MLB grade and the tryout label. `TOOL_LV` (per-tool words) is a per-tool scale, not an overall evaluation, and was left as is. Value labels in trade/FA (money/value, not skill) were not changed.

## Before / after (no scout noise)
| Display (100점) | Internal | Before `메이저 기준` | After |
|---|---|---|---|
| 54 | 52 | 29/80 | 100점 54 · 주전 |
| 63 | 58 | 35/80 | 100점 63 · 상급 주전 |
| 70 | 62 | 39/80 | 100점 70 · 국내 최정상급 |
| 76 | 66 | 43/80 | 100점 76 · 국내 최정상급 |
| 80 | 70 | 47/80 | 100점 80 · 국내 최정상급 |
| 85 | 73 | 50/80 | 100점 85 · 메이저 주전급 |
| 90 | 76 | 53/80 | 100점 90 · 메이저 올스타급 |
| 95 | 79 | 56/80 | 100점 95 · 메이저 MVP급 |
| 96 | 80 | 57/80 (cafe report: 56 with noise) | 100점 96 · 메이저 MVP급 |

## Editor cap (step 4)
Editor max is internal 80 = display 96 (`edrUnDv` and `22f_editor` clamp 20-80). MVP band starts at internal 79 (display 95), so an all-80 player (ovr 80) is MVP level. The cap is not a blocker. Display 97-100 (internal 81-85) cannot be built. Raising the cap would mean changing the editor clamps plus about 188 `Math.min(80`/`,80)` style clamps across engine/UI (growth, lifts, migrations). It was not raised.
