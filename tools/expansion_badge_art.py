"""Original wordless expansion motifs. Points use a 64-unit square."""
from PIL import Image, ImageDraw


def badge_art(nick, palette, size, crest=False):
    primary, accent, dark, light = palette
    # Gold's dark navy accent reads better over a gold field.
    field, rim = (light, accent) if nick and primary == '#AD771C' else (dark, primary)
    image = Image.new('RGBA', (512, 512))
    draw = ImageDraw.Draw(image)
    scale, offset_x, offset_y = (5.15, 91, 77) if crest else (8, 0, 0)

    def points(coords):
        return [(round(offset_x+x*scale), round(offset_y+y*scale)) for x, y in coords]

    def poly(coords, color=accent):
        draw.polygon(points(coords), fill=color)

    def oval(box, color=accent):
        draw.ellipse(points(box), fill=color)

    def line(coords, width, color=accent):
        draw.line(points(coords), width=round(width*scale), fill=color, joint='curve')

    if crest:
        draw.ellipse((14, 14, 498, 498), fill=dark, outline=accent, width=10)
        draw.ellipse((35, 35, 477, 477), fill=primary)
        draw.ellipse((56, 56, 456, 456), fill=field, outline=rim, width=5)
        # Meridians and seam details are omitted from the 16–24px mark.
        for x in (212, 256, 300):
            draw.rounded_rectangle((x-8, 421, x+8, 445), radius=6, fill=accent)
        for x in (60, 452):
            draw.ellipse((x-9, 248, x+9, 266), fill=accent)
    else:
        poly([(20,3),(44,3),(61,20),(61,44),(44,61),(20,61),(3,44),(3,20)], rim)
        poly([(22,7),(42,7),(57,22),(57,42),(42,57),(22,57),(7,42),(7,22)], field)

    if nick == '다이노스':
        # Three-toed fossil track.
        poly([(31,52),(18,40),(13,25),(19,25),(28,32),(30,12),(36,12),(41,31),(49,22),(54,25),(47,41),(40,48)])
        oval([(30,37),(39,46)], field)
    elif nick == '위즈':
        # Open spellbook with a four-point spark.
        poly([(12,30),(27,33),(32,38),(37,33),(52,30),(52,46),(39,48),(32,52),(25,48),(12,46)])
        line([(32,40),(32,49)], 2.5, field)
        poly([(32,11),(35,19),(44,22),(35,25),(32,32),(29,25),(20,22),(29,19)])
    elif nick == '히어로즈':
        # Three flares frame a rising torch.
        poly([(28,52),(25,40),(39,40),(36,52)])
        poly([(22,33),(21,25),(27,18),(30,25),(38,11),(43,22),(42,32),(37,37),(27,37)])
        poly([(16,33),(12,27),(16,24),(19,30)])
        poly([(45,30),(49,23),(53,26),(49,33)])
    elif nick == '레인저스':
        # Orienteering needle, with a cutout across its midpoint.
        oval([(13,13),(51,51)])
        oval([(17,17),(47,47)], field)
        poly([(47,17),(38,38),(17,47),(26,26)])
        poly([(26,26),(38,38),(31,35),(29,35)], field)
        oval([(29,29),(35,35)], field)
    elif nick == '썬더스':
        # Split thundercloud with two broad rain strokes.
        poly([(11,32),(15,24),(22,22),(24,17),(33,13),(42,17),(45,23),(51,25),(54,32),(49,37),(15,37)])
        poly([(24,40),(31,40),(24,51),(17,51)])
        poly([(38,40),(45,40),(38,51),(31,51)])
    elif nick == '팰컨스':
        # Bird seen from above in a dive, wings swept back.
        poly([(12,15),(25,23),(32,32),(39,23),(52,15),(49,31),(42,36),(40,44),(32,51),(24,44),(22,36),(15,31)])
        poly([(27,37),(32,42),(37,37),(35,44),(32,47),(29,44)], field)
    elif nick == '마린스':
        # Nested nautilus shell with a wide open curl.
        oval([(13,13),(51,51)])
        draw.arc(points([(20,20),(44,44)]), 205, 510, fill=field, width=round(4*scale))
        line([(43,40),(48,47),(54,53)], 5, field)
        oval([(27,27),(37,37)], field)
        oval([(30,30),(34,34)], accent)
    elif nick == '블루윙스':
        # Two off-centre wing vanes, distinctly lateral.
        poly([(11,23),(54,15),(45,27),(37,29),(32,36),(18,38),(24,30)])
        poly([(21,44),(36,40),(43,32),(52,30),(46,42),(39,46),(14,51)])
    elif nick in ('스타즈','뉴스타즈'):
        # Three orbital stars around an eclipsed centre.
        poly([(29,14),(33,25),(44,30),(33,35),(29,46),(25,35),(14,30),(25,25)])
        poly([(46,12),(48,17),(53,19),(48,21),(46,26),(44,21),(39,19),(44,17)])
        poly([(44,37),(46,42),(51,44),(46,46),(44,51),(42,46),(37,44),(42,42)])
    elif nick == '유니콘스':
        # A horn and swept mane in profile, without a wordmark.
        poly([(18,49),(20,34),(29,25),(28,16),(36,20),(51,12),(43,26),(51,36),(45,40),(36,35),(29,42),(27,52)])
        poly([(35,28),(41,27),(39,31)], field)
        poly([(16,36),(22,27),(25,26),(19,40),(13,45)])
    else:
        raise ValueError(nick)

    return image.resize((size, size), Image.Resampling.LANCZOS)
