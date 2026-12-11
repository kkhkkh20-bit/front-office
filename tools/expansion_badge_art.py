"""Source artwork for the expansion badges. Render with Inkscape and Pillow."""
import io
import json
import subprocess
from pathlib import Path

from PIL import Image

ART = Path(__file__).resolve().parents[1] / 'assets/v23b/crests/expansion'
GLYPHS = json.loads((ART / 'alfa-glyphs.json').read_text(encoding='utf-8'))

# Each mascot has a deliberate silhouette for the cap and scoreboard. The facing,
# outer silhouette and focal points differ even before the kit colors are applied.
MOTIFS = {
    '다이노스': ('DINOS', 'plate', -8, '''
      <path class="body" d="M8 76 16 55 29 47 25 27 43 36 46 12 59 29 71 20 73 35
        92 43 93 55 81 64 62 61 67 72 54 86 21 87Z"/>
      <path class="shade" d="m11 76 22-17 24 1 10 12-13 14-33 1Z"/>
      <path class="accent" d="m24 73 12-10 14 2-5 7-11 3-8 9h-9Z"/>
      <path class="white" d="m49 38 18 2-11 7-8-2Zm13 17 21 2-5 5-12-3Z"/>
      <path class="ink" d="m52 39 7 1-4 4Zm29 8 8 1-6 3Z"/>
      <path class="rim" d="m27 45 12 6 8 5m15 5-8 5"/>
    '''),
    '위즈': ('WIZ', 'diamond', 1, '''
      <path class="body" d="M10 65 10 40 Q30 36 50 51 Q70 36 90 40L90 65
        Q71 60 52 78H48Q27 60 10 65Z"/>
      <path class="white" d="M16 44Q32 44 46 54V69Q31 56 16 59Z"/>
      <path class="accent" d="M84 44Q68 44 54 54V69Q69 56 84 59Z"/>
      <path class="body" d="m50 10 7 15 15 7-15 6-7 14-6-14-15-6 15-7Z"/>
      <path class="white" d="m50 17 4 11 11 4-11 4-4 9-4-9-11-4 11-4Z"/>
      <path class="speed" d="m25 26-6-4m57 4 6-4"/>
    '''),
    '히어로즈': ('HEROES', 'shield', -9, '''
      <path class="body" d="M24 48C19 37 27 30 32 22l5 13C50 29 54 18 59 6
        69 16 76 26 73 37l9-7c7 19-6 28-17 32H39Z"/>
      <path class="accent" d="M29 45c-3-6 0-10 3-14l6 12c10-5 21-15 23-25
        8 11 6 17 5 23l9-2c-1 9-9 14-17 15H40Z"/>
      <path class="white" d="M46 51c8-2 12-7 16-13 2 5-1 12-5 16H46Z"/>
      <path class="body" d="M22 55h56l-8 15H59l-4 23H43l-5-23H29Z"/>
      <path class="white" d="M27 59h44l-4 6H32Zm18 12h9l-3 17h-5Z"/>
      <path class="speed" d="m13 48-6-5m78 7 8-5"/>
    '''),
    '레인저스': ('RANGERS', 'star', -4, '''
      <path class="body" d="M50 7 61 30l17-7-6 17 20 9-20 11 6 17-17-6-11 22-11-22-17 6 6-17L8 49l20-9-6-17 17 7Z"/>
      <path class="accent" d="m50 17 8 21 13-8-6 14 17 5-17 8 6 13-13-7-8 20-8-20-13 7 6-13-17-8 17-5-6-14 13 8Z"/>
      <circle class="coin" cx="50" cy="48" r="19"/>
      <path class="white" d="m63 34-8 19-18 9 8-19Z"/>
      <path class="accent" d="m45 43 10 10-18 9Z"/>
      <circle class="ink" cx="50" cy="48" r="2.4"/>
    '''),
    '썬더스': ('THUNDERS', 'bolt', -11, '''
      <path class="body" d="M12 45c-1-8 5-14 14-15 2-10 13-18 24-17 12 0 20 5 24 13
        10 0 17 8 16 17-1 10-9 14-18 14H28C17 57 11 52 12 45Z"/>
      <path class="white" d="M17 42c2-5 8-8 14-6 1-11 12-17 21-17 10 0 15 5 19 11C51 26 44 39 43 47H22Z"/>
      <path class="shade" d="M21 49c19 1 36-4 48-16 11-3 18 4 16 10-2 7-7 9-15 9H29Z"/>
      <path class="bolt" d="M52 35h24L61 52h12L40 87l9-25H35Z"/>
      <path class="white" d="m55 39 12 0-19 19h-6Z"/>
      <path class="speed" d="m14 64 12 0m49 3h10m-64 7h13"/>
    '''),
    '팰컨스': ('FALCONS', 'wing', -12, '''
      <path class="body" d="M6 15 26 20 40 31 53 28 67 20 94 15 88 35 78 46 70 54
        66 72 50 89 33 73 30 62 17 48Z"/>
      <path class="white" d="m12 20 14 6 19 15-10 6-11-8Zm76 0-13 5-20 16 10 6 12-9Z"/>
      <path class="shade" d="m16 34 16 13 9 3-8 6-12-8Zm68-1-15 14-11 3 9 7 12-8Z"/>
      <path class="accent" d="m34 53 15-12 17 12-2 14-14 17-14-16Z"/>
      <path class="ink" d="m38 56 13 4 12-4-4 7-8 1-8-1Z"/>
      <path class="white" d="m43 64 8 3 8-3-8 12Z"/>
    '''),
    '마린스': ('MARINES', 'keel', -7, '''
      <path class="body" d="M7 69 23 59 41 64 60 58 76 60 93 52
        85 72 70 84 27 84Z"/>
      <path class="body" d="M47 12v19l-15-5 5-10ZM53 20l26 35H53ZM46 34v20H23Z"/>
      <path class="white" d="M57 32 73 52H57ZM42 41v11H30Z"/>
      <path class="accent" d="M17 70 24 65 41 69 59 64 76 65 85 60 80 71 67 78H29Z"/>
      <path class="rim" d="M26 73h42"/>
      <path class="speed" d="M14 89c11-4 18-4 28 0s18 4 28 0"/>
    '''),
    '블루윙스': ('BLUEWINGS', 'wing', -14, '''
      <path class="body" d="M7 33 43 37 65 20 95 12 89 28 77 33 82 36 72 47 60 53
        54 64 28 80 15 85 22 69 9 72 23 54 12 53Z"/>
      <path class="white" d="m14 38 29 4 25-17 21-7-3 8-20 8-22 16-28-1Z"/>
      <path class="accent" d="m28 55 17-3 28-17-4 9-22 15-12 3Z"/>
      <path class="shade" d="m24 63 15-3 19-10-8 12-20 13-8 3 6-10-12 2Z"/>
      <path class="speed" d="m34 84 19-7m-13 13 28-10"/>
    '''),
    '스타즈': ('STARS', 'orbit', -12, '''
      <path class="body" d="M8 71c13-18 35-31 60-41l-2 13c-26 9-38 18-50 36Z"/>
      <path class="shade" d="M13 72C31 57 47 48 61 44L25 73l-8 4Z"/>
      <path class="body" d="m57 12 10 20 23 0-16 17 4 23-21-11-20 11 4-23-16-17 22 0Z"/>
      <path class="accent" d="m57 18 7 18 18 0-13 12 3 17-15-9-15 9 4-17-14-12 19 0Z"/>
      <path class="white" d="m57 20 0 24-20-7 14 0Z"/>
      <path class="body" d="m86 61 4 8 8 4-8 3-4 8-4-8-8-3 8-4ZM21 18l3 5 6 3-6 2-3 6-3-6-6-2 6-3Z"/>
      <path class="white" d="m86 66 2 5 5 2-5 1-2 5-1-5-6-1 6-2ZM21 22l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/>
    '''),
    '유니콘스': ('UNICORNS', 'shield', -3, '''
      <path class="body" d="M16 84 12 70 23 54 21 42 35 29 37 15 49 23 78 7
        66 31 82 46 85 59 75 67 58 57 49 57 54 73 61 84 42 91Z"/>
      <path class="white" d="m26 45 14-15 19-1 16-16-9 21 13 15 2 8-7 5-15-10-17 0 2 17-10 10-15-4 10-20Z"/>
      <path class="accent" d="m20 71 13-15-3-13 11-10-3-8 6 5 6-1-8 15 3 18 12 19-16 5-19-5Z"/>
      <path class="ink" d="m55 39 12 1-4 5h-6Zm19 14 6 2-4 3Z"/>
      <path class="rim" d="m21 76 9-4 6-10m3 20 6-7"/>
    '''),
}

FRAMES = {
    'plate': '<path d="M16 20H84L91 33V65L50 91 9 65V33Z"/>',
    'diamond': '<path d="M50 7 92 45 50 91 8 45Z"/>',
    'shield': '<path d="M50 8 87 20V52Q87 70 50 94 13 70 13 52V20Z"/>',
    'star': '<path d="m50 8 14 18 23 6 4 24-13 25H22L9 56l4-24 23-6Z"/>',
    'bolt': '<path d="M13 23 75 10 88 31 82 67 26 90 10 66Z"/>',
    'wing': '',
    'keel': '<path d="M14 21Q50 6 86 21L83 61 50 93 17 61Z"/>',
    'orbit': '<path d="M10 67 78 13 91 28 86 64 57 89 27 91Z"/>',
}


def wordmark(label, y, width, height, angle, fill, stroke, border, tracking=22):
    advance = sum(GLYPHS[c][0] + tracking for c in label) - tracking
    x = -advance / 2
    glyphs = []
    for char in label:
        span, path = GLYPHS[char]
        if path:
            glyphs.append(f'<path transform="translate({x} 0)" d="{path}"/>')
        x += span + tracking
    return (f'<g transform="translate(50 {y}) rotate({angle})">'
            f'<g transform="scale({width/advance} {-height/700})" fill="{fill}" stroke="{stroke}" '
            f'stroke-width="{border}" stroke-linejoin="round" paint-order="stroke fill">'
            + ''.join(glyphs) + '</g></g>')


def svg_badge(nick, palette, crest):
    primary, accent, dark, light = palette
    cream = '#F7F3E9'
    gold_kit = primary == '#AD771C'
    # Gold uses its nearly black ink for the outer keyline. Its real secondary
    # remains in the art as the primary ink fill instead of pale fabric.
    ink = accent if gold_kit else dark
    highlight = light if gold_kit else accent
    white = cream
    label, layout, angle, drawing = MOTIFS[nick]
    styles = f"""
      .body{{fill:{primary};stroke:{ink};stroke-width:4;stroke-linejoin:round}}
      .shade{{fill:{dark}}}.accent{{fill:{highlight}}}.white{{fill:{white}}}.ink{{fill:{ink}}}
      .rim{{fill:none;stroke:{light};stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}}
      .speed{{fill:none;stroke:{ink};stroke-width:4.2;stroke-linecap:round}}
      .coin{{fill:{primary};stroke:{ink};stroke-width:2.4}}
      .bolt{{fill:{highlight};stroke:{ink};stroke-width:3.4;stroke-linejoin:round}}
    """
    prefix = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'
              f'<style>{styles}</style>')
    # A pale external keyline makes the tight mark work on dark surfaces and
    # on a fabric crown. The inner ink outline stays intact on light surfaces.
    underlay = (f'<g fill="{cream}" stroke="{cream}" stroke-width="8" stroke-linejoin="round" '
                'stroke-linecap="round">' +
                drawing.replace('class="body"', '').replace('class="bolt"', '')
                       .replace('class="coin"', '') + '</g>')
    if not crest:
        return (prefix + '<g transform="translate(7 8) scale(.86)">'
                + underlay + drawing + '</g></svg>')

    frame_path = FRAMES[layout]
    if frame_path:
        frame = (f'<g stroke-linejoin="round" fill="{dark}" stroke="{cream}" stroke-width="4.7">{frame_path}</g>'
                 f'<g stroke-linejoin="round" fill="{dark}" stroke="{highlight}" stroke-width="1.85">{frame_path}</g>'
                 f'<g transform="translate(5.6 5) scale(.887)" fill="{primary}" opacity=".78">{frame_path}</g>')
        ornament = ''
        if layout in ('shield', 'keel'):
            ornament = (f'<path d="M34 79 50 89 66 79" fill="none" stroke="{highlight}" '
                        'stroke-width="1.45" stroke-linecap="round"/>')
        transform = 'translate(15 8) scale(.70)'
    else:
        frame = ''
        ornament = (f'<path d="M16 85 Q42 82 82 74 Q64 90 22 91Z" fill="{ink}"/>'
                    f'<path d="M13 84 Q43 84 79 75 Q62 86 20 88Z" fill="{highlight}" stroke="{ink}" stroke-width="1.2"/>')
        transform = 'translate(7 6) scale(.86)'

    lettering = (wordmark(label, 71.5, 87, 15.3, angle, ink, cream, 220)
                 + wordmark(label, 70, 87, 15.3, angle, ink, ink, 177)
                 + wordmark(label, 70, 87, 15.3, angle, cream, ink, 56)
                 + wordmark(label, 70, 87, 15.3, angle, cream, 'none', 0))
    return prefix + frame + ornament + f'<g transform="{transform}">' + underlay + drawing + '</g>' + lettering + '</svg>'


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
