"""Source artwork for the expansion badges. Render with Inkscape and Pillow."""
import io
import json
import math
import subprocess
from functools import partial
from pathlib import Path

from PIL import Image

ART = Path(__file__).resolve().parents[1] / 'assets/v23b/crests/expansion'
GLYPHS = json.loads((ART / 'wordmark-glyphs.json').read_text(encoding='utf-8'))

# Each mascot has a deliberate silhouette for the cap and scoreboard. The facing,
# outer silhouette and focal points differ even before the kit colors are applied.
MOTIFS = {
    '다이노스': '''
      <path class="body" d="M8 76 16 55 29 47 25 27 43 36 46 12 59 29 71 20 73 35
        92 43 93 55 81 64 62 61 67 72 54 86 21 87Z"/>
      <path class="shade" d="m11 76 22-17 24 1 10 12-13 14-33 1Z"/>
      <path class="accent" d="m24 73 12-10 14 2-5 7-11 3-8 9h-9Z"/>
      <path class="white" d="m49 38 18 2-11 7-8-2Zm13 17 21 2-5 5-12-3Z"/>
      <path class="ink" d="m52 39 7 1-4 4Zm29 8 8 1-6 3Z"/>
      <path class="rim" d="m27 45 12 6 8 5m15 5-8 5"/>
    ''',
    '위즈': '''
      <path class="body" d="M10 65 10 40 Q30 36 50 51 Q70 36 90 40L90 65
        Q71 60 52 78H48Q27 60 10 65Z"/>
      <path class="white" d="M16 44Q32 44 46 54V69Q31 56 16 59Z"/>
      <path class="accent" d="M84 44Q68 44 54 54V69Q69 56 84 59Z"/>
      <path class="body" d="m50 10 7 15 15 7-15 6-7 14-6-14-15-6 15-7Z"/>
      <path class="white" d="m50 17 4 11 11 4-11 4-4 9-4-9-11-4 11-4Z"/>
      <path class="speed" d="m25 26-6-4m57 4 6-4"/>
    ''',
    '히어로즈': '''
      <path class="body" d="M15 15H41V36H57V15H85V25L77 32V69L85 75V85H57V61H41V85H15V75L23 69V31L15 25Z"/>
      <path class="accent" d="M23 20h12v53H24l5-5V31l-6-7Zm41 0h12v5l-5 6v36l6 6H64Z"/>
      <path class="white" d="M42 47c-1-8 6-12 6-18 4 4 5 7 5 11 4-3 6-6 7-9 5 11 2 19-6 23H47Z"/>
      <path class="accent" d="M40 54h20l-4 6h-4l-2 18-3-18h-4Z"/>
    ''',
    '레인저스': '''
      <path class="body" d="M7 76 32 25 44 47 61 17 93 76 85 83H14Z"/>
      <path class="white" d="m22 47 10-17 9 16-6-2-5 4-2-5Zm28-1 12-23 12 22-10-5-7 6-2-5Z"/>
      <path class="shade" d="m13 75 14-23 8 9 10-9 4 8 15-12 18 18 6 11Z"/>
      <path class="accent" d="M52 50h10l-11 12 14 5-13 14H39l15-12-15-4Z"/>
    ''',
    '썬더스': '''
      <path class="body" d="M53 9h32L60 40h18L41 86l8-28H26Z"/>
      <path class="accent" d="M56 15h18L49 46h16L50 67l5-16H37Z"/>
      <path class="white" d="M62 16h9L48 46h-7Z"/>
      <path class="speed" d="M21 37h16M16 49h12M17 66h19"/>
    ''',
    '팰컨스': '''
      <path class="body" d="M5 83 20 57 31 29 55 14 82 16 74 23 87 28 96 39 91 52 85 45
        70 45 66 56 50 61 39 76 21 89Z"/>
      <path class="accent" d="m54 21 29 10 7 9-23-3-11 8-15-7Z"/>
      <path class="white" d="m32 34 12-8-7 19-12 19 22-5-14 16-17 7 7-21Z"/>
      <path class="shade" d="m35 58 17-17 14-1-4 11-12 5-13 17-15 8Z"/>
      <path class="ink" d="m63 30 13 4-10 4-7-4Z"/>
      <path class="white" d="m66 32 6 2-6 2-3-2Z"/>
    ''',
    '마린스': '''
      <path class="body" d="M7 69 23 59 41 64 60 58 76 60 93 52
        85 72 70 84 27 84Z"/>
      <path class="body" d="M47 12v19l-15-5 5-10ZM53 20l26 35H53ZM46 34v20H23Z"/>
      <path class="white" d="M57 32 73 52H57ZM42 41v11H30Z"/>
      <path class="accent" d="M17 70 24 65 41 69 59 64 76 65 85 60 80 71 67 78H29Z"/>
      <path class="rim" d="M26 73h42"/>
      <path class="speed" d="M14 89c11-4 18-4 28 0s18 4 28 0"/>
    ''',
    '블루윙스': '''
      <path class="body" d="M7 33 43 37 65 20 95 12 89 28 77 33 82 36 72 47 60 53
        54 64 28 80 15 85 22 69 9 72 23 54 12 53Z"/>
      <path class="white" d="m14 38 29 4 25-17 21-7-3 8-20 8-22 16-28-1Z"/>
      <path class="accent" d="m28 55 17-3 28-17-4 9-22 15-12 3Z"/>
      <path class="shade" d="m24 63 15-3 19-10-8 12-20 13-8 3 6-10-12 2Z"/>
      <path class="speed" d="m34 84 19-7m-13 13 28-10"/>
    ''',
    '스타즈': '''
      <path class="body" d="M8 71c13-18 35-31 60-41l-2 13c-26 9-38 18-50 36Z"/>
      <path class="shade" d="M13 72C31 57 47 48 61 44L25 73l-8 4Z"/>
      <path class="body" d="m57 12 10 20 23 0-16 17 4 23-21-11-20 11 4-23-16-17 22 0Z"/>
      <path class="accent" d="m57 18 7 18 18 0-13 12 3 17-15-9-15 9 4-17-14-12 19 0Z"/>
      <path class="white" d="m57 20 0 24-20-7 14 0Z"/>
      <path class="body" d="m86 61 4 8 8 4-8 3-4 8-4-8-8-3 8-4ZM21 18l3 5 6 3-6 2-3 6-3-6-6-2 6-3Z"/>
      <path class="white" d="m86 66 2 5 5 2-5 1-2 5-1-5-6-1 6-2ZM21 22l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/>
    ''',
    '유니콘스': '''
      <path class="body" d="M16 84 12 70 23 54 21 42 35 29 37 15 49 23 78 7
        66 31 82 46 85 59 75 67 58 57 49 57 54 73 61 84 42 91Z"/>
      <path class="white" d="m26 45 14-15 19-1 16-16-9 21 13 15 2 8-7 5-15-10-17 0 2 17-10 10-15-4 10-20Z"/>
      <path class="accent" d="m20 71 13-15-3-13 11-10-3-8 6 5 6-1-8 15 3 18 12 19-16 5-19-5Z"/>
      <path class="ink" d="m55 39 12 1-4 5h-6Zm19 14 6 2-4 3Z"/>
      <path class="rim" d="m21 76 9-4 6-10m3 20 6-7"/>
    ''',
}


MOTIFS.update({
    '맘모스': '''
      <path class="body" d="M6 71 12 48 29 29 49 20 65 23 78 34 83 46 80 64 88 70
        94 65 96 73 91 84 81 87 72 84 65 74 63 61 52 66 43 78 25 83 13 79Z"/>
      <path class="accent" d="M12 67 19 49 36 31 48 28l-8 12-9 4 3 5-10 5 2 4-9 9Z"/>
      <path class="shade" d="M37 42 49 32 62 34 71 46 65 55 55 54 47 65 37 59 32 51Z"/>
      <path class="rim" d="M47 40q10-6 16 3m-48 26 8-7m1 10 9-7"/>
      <path class="white" d="M49 59Q68 70 85 47 82 71 64 75L54 72Z"/>
      <path class="ink" d="m63 43 10 1-7 4Z"/>
    ''',
    '토치스': '''
      <path class="body" d="M9 21h82v25H77L68 38h-7v31l9 7v10H30V76l9-7V38h-7l-9 8H9Z"/>
      <path class="accent" d="M15 26h17l-10 14h-7Zm53 0h17v14h-7Zm-23 24h10v21l8 8H37l8-8Z"/>
      <path class="white" d="M41 45c-7-10 3-16 4-24 3 3 4 7 4 10 6-4 9-10 10-17
        9 9 10 23 0 31Z"/>
      <path class="accent" d="M46 39c1-5 8-7 11-14 3 5 1 11-2 14Z"/>
    ''',
    '크레인스': '''
      <path class="body" d="M7 64 22 42 40 52 31 25 44 12 58 19 70 31 90 34 94 42
        72 44 61 37 52 46 66 54 61 69 43 72 26 78Z"/>
      <path class="white" d="m17 63 9-12 22 12-10 4-14 5Zm23-34 6-10 11 7 12 8-9 1-10-8-5 8 8 16-10 1Z"/>
      <path class="accent" d="m30 61 6 5 13-1 10-7-3 9-19 6-14-2Zm43-24 17 2-17 3Z"/>
      <path class="speed" d="m44 73 11 11 20 3m-20-15 16 8 16 1"/>
      <circle class="ink" cx="62" cy="32" r="2"/>
    ''',
    '카이츠': '''
      <path class="body" d="M6 80 22 52 35 30 58 18 79 20 73 28 88 31 96 43 93 53 83 47
        67 46 60 54 49 56 44 71 27 86 28 74 13 87Z"/>
      <path class="accent" d="m57 24 27 10 7 9-23-5-13 7-10-7Z"/>
      <path class="white" d="m34 35 13-9-9 20-11 18 17-7-5 11-9 1-13 10 8-21Z"/>
      <path class="shade" d="m34 60 19-18 14 1-8 8-13 5-6 10-14 9Z"/>
      <path class="ink" d="m64 32 13 4-12 3-5-5Z"/>
    ''',
    '페넌츠': '''
      <path class="body" d="M17 14h10v10l63 15-63 30v17H17Z"/>
      <path class="accent" d="m27 31 48 10-48 22Z"/>
      <path class="white" d="m42 35 9 8-9 9-9-9Z"/>
      <path class="rim" d="M22 20v60"/>
    ''',
})
for new_nick, legacy_nick in {
    '볼츠': '썬더스', '하이커스': '레인저스', '타이즈': '마린스',
    '스위프츠': '블루윙스', '오비츠': '스타즈',
}.items():
    MOTIFS[new_nick] = MOTIFS[legacy_nick]

CREAM = '#FFF7E5'


def word(label, family, x, y, width, height, *, fill, border=None, weight=0, spacing=0, angle=0):
    font = GLYPHS[family]
    glyphs = font['glyphs']
    span = sum(glyphs[c][0] for c in label) + (len(label)-1)*spacing
    pos = -span/2
    paths = []
    for char in label:
        advance, path = glyphs[char]
        if path:
            paths.append(f'<path transform="translate({pos} 0)" d="{path}"/>')
        pos += advance+spacing
    stroke = border or 'none'
    return (f'<g transform="translate({x} {y}) rotate({angle}) scale({width/span} {-height/font["height"]})" '
            f'fill="{fill}" stroke="{stroke}" stroke-width="{weight}" '
            'paint-order="stroke fill" stroke-linejoin="round">' + ''.join(paths) + '</g>')


def seal_text(label, radius, spread, height, *, upper, fill):
    """Lay upright, equally spaced condensed letters on the club seal."""
    degrees = [0] if len(label)==1 else [
        spread*(i/(len(label)-1)-.5) for i in range(len(label))
    ]
    parts = []
    for char, tilt in zip(label, degrees):
        theta = math.radians(tilt)
        x = 50+radius*math.sin(theta)
        y = 50+radius*math.cos(theta)*(-1 if upper else 1)
        width = height*(.38 if char=='I' else .65)
        parts.append(word(char, 'block', round(x,3), round(y,3), width, height,
                          fill=fill, angle=tilt if upper else -tilt))
    return ''.join(parts)


def place(drawing, x, y, scale):
    return f'<g transform="translate({x} {y}) scale({scale})">{drawing}</g>'


def keyline(drawing):
    outline = (drawing.replace('class="body"', '').replace('class="bolt"', '')
                      .replace('class="coin"', ''))
    return (f'<g fill="{CREAM}" stroke="{CREAM}" stroke-width="7.3" stroke-linejoin="round" '
            f'stroke-linecap="round">{outline}</g>{drawing}')


def dinos(drawing, colors):
    base, trim, dark, ink = colors
    return (f'<path d="M14 29 46 9 85 23 91 57 54 80 14 62Z" fill="{dark}" stroke="{trim}" stroke-width="3"/>'
            + place(keyline(drawing), 11, 5, .79)
            + word('DINOS','block',51,88,64,18,fill=trim,border=ink,weight=85,spacing=35,angle=-4))


def wiz(drawing, colors):
    base, trim, dark, ink = colors
    return (word('WIZ','roman',50,77,80,42,fill=trim,border=ink,weight=75)
            + place(drawing, 30, 2, .40)
            + f'<path d="M13 83H37L50 88 63 83H87L76 87H63L50 93 37 87H24Z" fill="{trim}"/>')


def heroes(drawing, _colors):
    # The sculpted initial and the torch share one silhouette.
    return place(keyline(drawing), -7, -5, 1.14)


def rangers(drawing, colors, label='RANGERS'):
    base, trim, dark, ink = colors
    return (f'<circle cx="50" cy="50" r="46" fill="{dark}" stroke="{CREAM}" stroke-width="3"/>'
            f'<circle cx="50" cy="50" r="43" fill="none" stroke="{trim}" stroke-width="1.4"/>'
            f'<circle cx="50" cy="50" r="28" fill="{base}" stroke="{trim}" stroke-width="1.2"/>'
            + place(drawing, 24, 25, .52)
            + seal_text(label,34,123,8,upper=True,fill=CREAM)
            + seal_text('BASEBALL CLUB',39,134,4.8,upper=False,fill=trim)
            + f'<path d="m10 50 4-3 4 3-4 3Zm72 0 4-3 4 3-4 3Z" fill="{trim}"/>')


def thunders(_drawing, colors, label='THUNDERS'):
    base, trim, dark, ink = colors
    # A sideways electrical streak is the backing for a condensed type lockup.
    return (f'<path d="M6 64 32 57 55 20 45 45 92 32 66 55 54 83 59 62 5 75Z" fill="{base}" stroke="{ink}" stroke-width="2.4"/>'
            f'<path d="m6 70 38-10-5 8-30 9Zm57-32 20-10-5 7-17 6ZM63 63l-9 21 2-13Z" fill="{trim}"/>'
            + word(label,'italic',50,65,90,25,fill=ink,border=ink,weight=135,angle=-11)
            + word(label,'italic',50,62.5,90,25,fill=trim,border=ink,weight=110,angle=-11)
            + f'<path d="M9 45 24 40M76 66l15-5" stroke="{trim}" stroke-width="2.2"/>')


def falcons(drawing, _colors):
    return place(keyline(drawing), 1.5, -2, .97)


def marines(drawing, colors, label='Marines'):
    base, trim, dark, ink = colors
    return (f'<path d="M8 72C33 67 61 77 94 60 81 73 64 79 47 80 29 81 22 75 8 80Z" fill="{base}" stroke="{ink}" stroke-width="2.4"/>'
            f'<path d="M11 81C30 76 42 85 62 80 51 88 33 90 22 85Z" fill="{trim}"/>'
            + place(drawing, 56, 9, .31)
            + word(label,'script',50,66,84,29,fill=CREAM,border=ink,weight=97,spacing=-12,angle=-7)
            + word(label,'script',50,65,84,29,fill=trim,border=None,spacing=-12,angle=-7))


def bluewings(_drawing, colors, monogram='BW', label='BLUEWINGS'):
    base, trim, dark, ink = colors
    # Aviation-inspired initials on a plate with three swept ends.
    plate = 'M9 32 40 32 50 20 94 11 89 22 68 32 86 30 83 40 65 51 55 71H13L17 60H8L21 50H13Z'
    return (f'<path d="{plate}" fill="{ink}" stroke="{CREAM}" stroke-width="2.4" stroke-linejoin="round"/>'
            f'<path d="m50 25 39-10-3 5-21 12 14-1-5 6-20 7Z" fill="{trim}"/>'
            f'<path d="M21 57h24l9-9 9-3-13 20H15Z" fill="{base}"/>'
            + word(monogram,'italic',42,59,46,22,fill=CREAM,border=ink,weight=39,spacing=-38)
            + word(label,'block',48,85,69,8,fill=trim,border=ink,weight=60,spacing=120))


def stars(drawing, colors, label='STARS'):
    base, trim, dark, ink = colors
    return (f'<path d="M11 56C23 43 56 39 85 51 98 56 94 68 78 74 63 80 39 81 23 76" fill="none" '
            f'stroke="{ink}" stroke-width="3.5" stroke-linecap="round"/>'
            f'<path d="M13 51C25 43 39 43 54 43M70 81l12-4m-64-3 11 5" '
            f'fill="none" stroke="{trim}" stroke-width="2" stroke-linecap="round"/>'
            + place(keyline(drawing), 14, 24, .71)
            + word(label,'roman',50,28,68,17,fill=ink,border=CREAM,weight=55,spacing=42)
            + f'<path d="m48 89 2-3 2 3-2 3Z" fill="{trim}"/>')


def unicorns(drawing, colors, initial='U', label='UNICORNS'):
    base, trim, dark, ink = colors
    return (f'<path d="M12 24 95 47 13 79Z" fill="{ink}" stroke="{CREAM}" stroke-width="3.3" stroke-linejoin="round"/>'
            f'<path d="m17 30 65 17-65 25Z" fill="{base}" stroke="{trim}" stroke-width="1.6"/>'
            f'<path d="M12 18v71" stroke="{ink}" stroke-width="5" stroke-linecap="round"/>'
            f'<path d="M12 19v68" stroke="{trim}" stroke-width="1.9" stroke-linecap="round"/>'
            + place(drawing, 18, 32, .32)
            + word(initial,'roman',57,55,18,13,fill=trim,border=ink,weight=58)
            + word(label,'block',53,86,70,10,fill=trim,border=ink,weight=100,spacing=84))


def mammoths(drawing, colors):
    base, trim, dark, ink = colors
    # Wide ice facets support the bulky mark without enclosing the tusks.
    return (f'<path d="M6 61 24 66 39 55 52 65 71 59 94 69 85 79 69 82 58 77 26 84 12 76Z" fill="{base}"/>'
            f'<path d="M15 70 30 74 42 67 58 73 80 70 75 76 59 80 43 76 27 80Z" fill="{trim}"/>'
            + place(keyline(drawing), 8, 1, .85)
            + word('MAMMOTHS','block',50,87,87,14,fill=CREAM,border=ink,weight=80,spacing=49))


def cranes(drawing, colors):
    base, trim, dark, ink = colors
    return (f'<path d="M17 59C-2 47 10 20 37 11M47 10C67 8 88 21 92 40" fill="none" '
            f'stroke="{trim}" stroke-width="2.5" stroke-linecap="round"/>'
            + place(keyline(drawing), 7, 5, .86)
            + word('CRANES','roman',52,90,72,16,fill=ink,border=CREAM,weight=60,spacing=56))


def pennants(_drawing, colors):
    diamond = '<path class="white" d="m52 24 25 24-25 24-25-24Z"/>'
    return unicorns(diamond, colors, initial='P', label='PENNANTS')


CRESTS = {
    '다이노스': dinos, '위즈': wiz, '히어로즈': heroes, '레인저스': rangers,
    '썬더스': thunders, '팰컨스': falcons, '마린스': marines, '블루윙스': bluewings,
    '스타즈': stars, '유니콘스': unicorns,
    '맘모스': mammoths, '볼츠': partial(thunders, label='BOLTS'), '토치스': heroes,
    '하이커스': partial(rangers, label='HIKERS'), '크레인스': cranes, '카이츠': falcons,
    '타이즈': partial(marines, label='Tides'),
    '스위프츠': partial(bluewings, monogram='SW', label='SWIFTS'),
    '오비츠': partial(stars, label='ORBITS'), '페넌츠': pennants,
}


def svg_badge(nick, palette, crest):
    primary, secondary, dark, light = palette
    gold = primary == '#AD771C'
    ink = secondary if gold else dark
    trim = light if gold else secondary
    drawing = MOTIFS[nick]
    styles = f"""
      .body{{fill:{primary};stroke:{ink};stroke-width:4;stroke-linejoin:round}}
      .shade{{fill:{dark}}}.accent{{fill:{trim}}}.white{{fill:{CREAM}}}.ink{{fill:{ink}}}
      .rim{{fill:none;stroke:{light};stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}}
      .speed{{fill:none;stroke:{ink};stroke-width:4.2;stroke-linecap:round}}
      .coin{{fill:{primary};stroke:{ink};stroke-width:2.4}}
      .bolt{{fill:{trim};stroke:{ink};stroke-width:3.4;stroke-linejoin:round}}
    """
    if crest:
        design = CRESTS[nick](drawing, (primary, trim, dark, ink))
    else:
        design = place(keyline(drawing), 6, 7, .88)
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
            f'<style>{styles}</style>{design}</svg>')


def badge_pair(nick, palette):
    """Render the 128px mark once, so the 64px mark is an exact downsample."""
    outputs = []
    for crest, size in ((False, 128), (True, 256)):
        result = subprocess.run(
            ['inkscape', '--pipe', '--export-type=png', '--export-filename=-',
             f'--export-width={size*2}', f'--export-height={size*2}'],
            input=svg_badge(nick, palette, crest).encode(), capture_output=True, check=True,
        )
        with Image.open(io.BytesIO(result.stdout)) as image:
            outputs.append(image.convert('RGBA').resize((size, size), Image.Resampling.LANCZOS))
    return tuple(outputs)
