"""Package reviewed static player photographs; no inference, GPU or network calls."""
import base64
import hashlib
import io
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]
BASE = 'assets/v26/foreign180/'


def digest(data):
    return hashlib.sha256(data).hexdigest()


def webp(image, size, quality):
    out = io.BytesIO()
    image.resize((size, size), Image.Resampling.LANCZOS).save(out, 'WEBP', quality=quality, method=6)
    return out.getvalue()


def cap_data(photo):
    a = np.asarray(photo.resize((384, 384), Image.Resampling.LANCZOS)).astype(float)
    r, g, b = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    blue = (b-r > 9) & (b-g > 5) & (b > r*1.15) & (b > g*1.05)
    blue[180:] = False
    labels, count = ndimage.label(blue)
    assert count, 'Cap cloth missing'
    areas = np.bincount(labels.ravel()); areas[0] = 0
    mask = labels == areas.argmax()
    mask = ndimage.binary_fill_holes(ndimage.binary_closing(mask, iterations=1))
    yy, xx = np.where(mask)
    assert len(xx) > 2500, 'Cap coverage too small'
    x, y, right, bottom = int(xx.min()), int(yy.min()), int(xx.max())+1, int(yy.max())+1
    w, h = right-x, bottom-y
    assert 90 < w < 340 and 35 < h < 180, 'Unexpected cap bounds'
    crown = xx[yy < y+h*.45]
    cx = int(np.median(crown))
    anchor = [x, y, w, h, cx-14, max(y+5, int(y+h*.18)), 28]
    matte = np.asarray(Image.fromarray(mask).resize((192, 192), Image.Resampling.NEAREST))
    my, mx = np.where(matte); x0, y0, x1, y1 = int(mx.min()), int(my.min()), int(mx.max())+1, int(my.max())+1
    rows = [np.flatnonzero(np.diff(np.r_[False, line, False])).tolist() for line in matte[y0:y1, x0:x1]]
    return [x0, y0, x1-x0, rows], anchor, len(xx)


def main():
    folder = ROOT / BASE
    sources = json.loads((folder/'source/catalog.json').read_text())
    assert len(sources) == 20
    entries, ids, small, masks, anchors, originals = [], [], [], [], [], []
    for row in sources:
        source = folder / 'source' / f"batch-{row['batch']:02}.png"
        raw = source.read_bytes()
        if row.get('sha256'):
            assert digest(raw) == row['sha256'], 'Source hash changed'
        with Image.open(source) as image:
            image = image.convert('RGB'); width, height = image.size
            assert width == height and width % 3 == 0 and width//3 >= 384, 'Invalid 3x3 photo grid'
            side = width//3
            originals.append({'path': 'source/'+source.name, 'sha256': digest(raw), 'width': width, 'height': height})
            assert len(row['nations']) == len(row['ages']) == 9
            for cell, (nation, age) in enumerate(zip(row['nations'], row['ages'])):
                k = len(entries); x, y = cell%3*side, cell//3*side
                photo = image.crop((x, y, x+side, y+side))
                detail, thumb = webp(photo, 384, 91), webp(photo, 128, 85)
                matte, anchor, pixels = cap_data(photo)
                filename = f'{k:03}.webp'; (folder/filename).write_bytes(detail)
                ids.append({'a': age, 'n': nation, 'q': int(nation in ('JP', 'TW', 'AU', 'PH')), 'v': '26', 'c': 180+k})
                small.append('data:image/webp;base64,'+base64.b64encode(thumb).decode())
                masks.append(matte); anchors.append(anchor)
                entries.append({'path': filename, 'identity': f'foreign26-{k+1:03}', 'slot': 180+k,
                                'nation': nation, 'age': age, 'source': 'source/'+source.name,
                                'crop': [x, y, side, side], 'bytes': len(detail), 'sha256': digest(detail),
                                'smallSHA256': digest(thumb), 'capPixels': pixels})
    assert len(entries) == 180 and len(set(e['sha256'] for e in entries)) == 180
    manifest = {'version': 1, 'base': BASE, 'offset': 180, 'count': 180, 'listSize': 128,
                'detailSize': 384, 'maskSize': 192, 'originals': originals, 'files': entries}
    (folder/'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2)+'\n')
    data = {'v': 1, 'base': BASE, 'offset': 180, 'ids': ids, 'h': [e['sha256'][:12] for e in entries],
            'small': small, 'anchors': anchors, 'masks': masks}
    module = ('/* Static overseas-player photos. Original identity slots 0..179 stay intact. */\nconst FOREIGN26='
              +json.dumps(data, separators=(',', ':'))+';\n'
              +'if(FACE17.ids.length===180&&FOREIGN24.small.length===180&&FOREIGN_CAP_MASK_DATA.m.length===180){\n'
              +' FACE17.ids.push(...FOREIGN26.ids);FOREIGN24.small.push(...FOREIGN26.small);FOREIGN24.h.push(...FOREIGN26.h);FOREIGN24.anchors.push(...FOREIGN26.anchors);\n'
              +' FOREIGN_CAP_MASK_DATA.m.push(...FOREIGN26.masks);FOREIGN_CAP_MASK_DATA.a.push(...FOREIGN26.anchors);FOREIGN_CAP_MASK_DATA.h.push(...FOREIGN26.h);\n}\n')
    (ROOT/'src/ui/assets/00q_foreign26_data.js').write_text(module)
    print(json.dumps({'newPeople': len(entries), 'detailBytes': sum(e['bytes'] for e in entries), 'moduleBytes': len(module.encode())}))


if __name__ == '__main__':
    main()
