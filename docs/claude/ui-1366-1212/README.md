# ui-1366-fix-1212

Real game (seed 112724, team 6) played day by day: home at 5/12, draft board at 8/20. Game results differ between runs, so before/after shots show different records; the layout is what changed.

- Home "다음 경기": before, the centered duel was taller than the card (1280: 37px over), pushing the date/venue line under the header. After: on PC heights <= 900px each side is face | stats (opponent mirrored), box uses `align-content:safe center`. 1920x1080 and 390 keep the stacked side.
- Draft candidate list: before, the table was 929px in a 785px box at 1366 (남을 확률·관찰 under the pinned 행동). After: 770/785 at 1366, 705/720 at 1280, 338/338 at 390. 스카 (title: 스카우트 순위), two-line headers, 구분 under 학교, 투타 breaks 좌투/좌타, name tags wrap; phone estimate cell wraps so 관심 fits.
- Check: `node tools/check-ui-1366-1212.cjs [index.html]` (SHOTS=dir TAG=before|after).
