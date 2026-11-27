"""Package reviewed static photographs. No inference, API, GPU or network runtime."""
import base64
import hashlib
import importlib.util
import io
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
BASE = 'assets/v27/portraits/'
FAMILIES = {'pro': (360, 60), 'amateur': (200, 60), 'foreign': (360, 120), 'coach': (72, 24)}
spec = importlib.util.spec_from_file_location('foreign_photo_package', ROOT/'tools/package-foreign-photos-1126.py')
legacy = importlib.util.module_from_spec(spec)
spec.loader.exec_module(legacy)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def encode(photo, size, quality):
    out = io.BytesIO()
    photo.resize((size, size), Image.Resampling.LANCZOS).save(out, 'WEBP', quality=quality, method=6)
    return out.getvalue()


def main():
    folder = ROOT/BASE
    sources = json.loads((folder/'source/catalog.json').read_text())
    all_files, originals, data = [], [], {}
    for family, (offset, count) in FAMILIES.items():
        dest = folder/family
        dest.mkdir(parents=True, exist_ok=True)
        files, ids, small, masks, anchors = [], [], [], [], []
        for row in sources:
            if row['family'] != family:
                continue
            source = ROOT/row['path']
            raw = source.read_bytes()
            assert digest(raw) == row['sha256'], 'Changed production original: '+row['path']
            with Image.open(source) as image:
                image = image.convert('RGB')
                assert image.size == (1536, 1024), 'Expected six independent 512px originals'
                originals.append({'path': row['path'], 'sha256': digest(raw), 'width': 1536, 'height': 1024})
                for cell in row.get('selectedCells', range(6)):
                    n = len(files)
                    x, y = cell%3*512, cell//3*512
                    photo = image.crop((x, y, x+512, y+512))
                    detail, thumb = encode(photo, 384, 92), encode(photo, 128, 87)
                    filename = family+f'/{n:03}.webp'
                    (folder/filename).write_bytes(detail)
                    nation = row.get('nations', ['KR']*6)[cell]
                    age, glasses = row['ages'][cell], row['glasses'][cell]
                    identity = f'{family}27-{n:03}'
                    entry = {'path': filename, 'family': family, 'identity': identity, 'slot': offset+n,
                             'age': age, 'nation': nation, 'glasses': glasses, 'source': row['path'],
                             'crop': [x, y, 512, 512], 'bytes': len(detail), 'sha256': digest(detail),
                             'smallSHA256': digest(thumb)}
                    ids.append({'c': offset+n, 'a': age, 'g': glasses, 'n': nation, 'v': '27',
                                **({'q': int(nation in ('JP', 'TW', 'AU', 'PH'))} if family == 'foreign' else {})})
                    small.append('data:image/webp;base64,'+base64.b64encode(thumb).decode())
                    if family != 'coach':
                        matte, anchor, pixels = legacy.cap_data(photo)
                        assert anchor[1] > 1, 'Clipped cap crown: '+identity
                        masks.append(matte)
                        anchors.append(anchor)
                        entry['capPixels'] = pixels
                    files.append(entry)
        assert len(files) == count, (family, len(files), count)
        assert len({e['sha256'] for e in files}) == count
        all_files.extend(files)
        data[family] = {'offset': offset, 'ids': ids, 'small': small,
                        'h': [f['sha256'][:12] for f in files], 'masks': masks, 'anchors': anchors}
    assert len(all_files) == 264
    manifest = {'version': 1, 'base': BASE, 'count': 264, 'listSize': 128, 'detailSize': 384,
                'maskSize': 192, 'families': {k: {'offset': v[0], 'count': v[1]} for k,v in FAMILIES.items()},
                'originals': originals, 'files': all_files}
    (folder/'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2)+'\n')
    payload = {'v': 1, 'base': BASE, 'maskSize': 192, **data}
    module = '/* Reviewed static people: legacy identities remain in their original slots. */\nconst PORTRAITS27='+json.dumps(payload, separators=(',', ':'))+';\n'
    module += "if(FACE6.ids.length===360)FACE6.ids.push(...PORTRAITS27.pro.ids.map(x=>({...x,f:0,e:'Korean'})));\n"
    module += "if(FACE21.ids.length===200)FACE21.ids.push(...PORTRAITS27.amateur.ids);\n"
    module += "if(FACE7.coach.ids.length===72)FACE7.coach.ids.push(...PORTRAITS27.coach.ids);\n"
    module += "if(FACE17.ids.length===360&&FOREIGN24.small.length===360&&FOREIGN_CAP_MASK_DATA.m.length===360){const P=PORTRAITS27.foreign;FACE17.ids.push(...P.ids);FOREIGN24.small.push(...P.small);FOREIGN24.h.push(...P.h);FOREIGN24.anchors.push(...P.anchors);FOREIGN_CAP_MASK_DATA.m.push(...P.masks);FOREIGN_CAP_MASK_DATA.a.push(...P.anchors);FOREIGN_CAP_MASK_DATA.h.push(...P.h);}\n"
    (ROOT/'src/ui/assets/00r_portraits27_data.js').write_text(module)
    print(json.dumps({'people': len(all_files), 'detailBytes': sum(f['bytes'] for f in all_files), 'moduleBytes': len(module.encode())}))


if __name__ == '__main__':
    main()
