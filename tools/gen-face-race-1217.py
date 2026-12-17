#!/usr/bin/env python3
"""Race tags for the foreign photo catalogue (FACE17), cafe 12-17.

Run once after `node tools/dump-face-crops-1217.cjs <dir>`:
    python3 tools/gen-face-race-1217.py <dir>
Writes src/ui/assets/00y_face_race_data.js and tools/data/face-race-1217-report.json.

Sources, in priority order (never a guess from nationality alone):
  1. authored descriptors: v17 manifest `e` (slots 0-59) and the v27 catalogue
     prompt of each cell (slots 360-479);
  2. JP/TW slots are the Asian-quota sets (all authored Japanese/Taiwanese);
  3. AU/PH slots (Australian and Filipino sets mix white, East Asian,
     Pacific and Aboriginal people; the tone measure cannot tell East Asian
     from white) were reviewed by eye once: AU_PH_REVIEWED below;
  4. everything else is measured: cheek skin lightness relative to the white
     jersey plus Lab a/b, 9-nearest neighbours against every authored label
     (FACE17 above plus the FACE6 descriptor/preset tags). Those nations
     choose white/brown/black only.
A measured tag whose top class has fewer than 6 of 9 votes is listed as
uncertain in the report. Deterministic: no randomness, fixed sample order.
"""
import json, math, os, re, sys
from collections import Counter
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
CROPS = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else 'face-crops')
CODE = {'asian': 'a', 'white': 'w', 'brown': 'b', 'black': 'k'}
K, SURE = 9, 6
# Reviewed by eye on 12-17 from the game's own crops (slot: tag). Uncertain
# ones are listed in AU_PH_UNSURE and reported with the measured slots.
AU_PH_REVIEWED = {
    96: 'w', 97: 'w', 98: 'b', 99: 'a', 100: 'w', 101: 'b', 105: 'w', 106: 'k', 107: 'b',
    342: 'w', 343: 'w', 344: 'a', 345: 'b', 346: 'w', 347: 'b', 348: 'w', 349: 'b', 350: 'w',
    520: 'b', 521: 'w', 522: 'b', 523: 'w', 524: 'a', 525: 'a', 526: 'a', 527: 'a',
    1072: 'w', 1073: 'w', 1074: 'w', 1075: 'w', 1076: 'w', 1077: 'w', 1078: 'w', 1079: 'w',
    1080: 'w', 1081: 'w', 1082: 'w', 1083: 'w',
}
AU_PH_UNSURE = {107, 343, 347, 520, 522}


def lab(rgb):
    c = rgb / 255.0
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    xyz = c @ np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]]).T
    xyz /= np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return 116 * f[:, 1] - 16, 500 * (f[:, 0] - f[:, 1]), 200 * (f[:, 1] - f[:, 2])


def crop_path(family, i):
    for ext in ('png', 'jpg'):
        p = os.path.join(CROPS, family, '%04d.%s' % (i, ext))
        if os.path.exists(p):
            return p
    raise FileNotFoundError(family + str(i))


def features(family, i):
    im = np.asarray(Image.open(crop_path(family, i)).convert('RGB').resize((128, 128), Image.BILINEAR)).astype(float)
    # Upper cheeks and the nose bridge: below the eyes, above beards and moustaches.
    reg = np.concatenate([im[53:63, 38:56].reshape(-1, 3), im[53:63, 72:90].reshape(-1, 3), im[50:62, 58:70].reshape(-1, 3)])
    mx, mn = reg.max(1), reg.min(1)
    sat = (mx - mn) / np.maximum(mx, 1)
    keep = (reg[:, 0] >= reg[:, 1] - 4) & (reg[:, 0] > reg[:, 2]) & (sat > 0.10) & (mx < 250)
    L, a, b = lab(reg[keep] if keep.sum() > 40 else reg)
    shirt, _, _ = lab(im[112:128, 4:124].reshape(-1, 3))
    ref = max(float(np.percentile(shirt, 90)), 1.0) / 100
    return [float(np.percentile(L, 75)) / ref, float(np.median(L)) / ref, float(np.percentile(L, 90)) / ref,
            float(np.median(a)), float(np.median(b))]


# ---- authored labels ----
PORTRAIT_TAN = {192, 193, 194, 200, 203, 205, 206, 207, 213, 215}  # same table as 78e_portrait_people.js


def face6_authored(x, i):
    if x.get('preset'):
        return x['preset']
    t = x.get('e') or ''
    if re.search(' White$', t):
        return 'white'
    if re.search(' Black$', t):
        return 'black'
    if i in PORTRAIT_TAN:
        return 'brown'
    if re.match('^(Korean|Japanese|Taiwanese|Australian Asian)$', t):
        return 'asian'
    return ''


def v17_authored():
    d = json.load(open(os.path.join(ROOT, 'assets/v17/foreign_free/manifest.json')))
    out = {}
    for x in d['identities']:
        e = x['e']
        r = ('white' if re.search('White$', e) else 'black' if re.search('Black$', e) else
             'asian' if re.search('Asian$|^Japanese$|^Taiwanese$|^Filipino$', e) else
             'brown' if re.search('Latino$|Native American|Mixed', e) else '')
        out[x['index']] = (r, e)
    return out


def v27_cell(text, batch):
    t = text.lower()
    if re.search(r'japanese|taiwanese|east asian|filipino', t):
        return 'asian'
    dark = re.search(r'black american|afro-|very dark skin|dark-skinned|dark skin\b|dark brown skin', t)
    if dark and not batch.startswith('mx'):
        return 'black'
    if re.search(r'white american|pale|light-skinned white|freckled light|light freckled|light skin', t):
        return 'white'
    if re.search(r'tan|caramel|olive|brown|copper|latino|native american|mixed|medium skin', t):
        return 'brown'
    return ''


def v27_authored(meta):
    d = json.load(open(os.path.join(ROOT, 'assets/v27/portraits/source/catalog.json')))
    first = next(i for i, x in enumerate(meta) if x.get('v') == '27')
    out, k = {}, first
    for e in d:
        if e['family'] != 'foreign':
            continue
        parts = re.split(r'(?i)(?=\b(?:top|bottom)[ -](?:left|middle|right)\b)', e['description'])
        cells = [p for p in parts if re.match(r'(?i)(top|bottom)[ -](left|middle|right)', p)][:6]
        assert len(cells) == 6, e['batch']
        for c in cells:
            seg = re.split(r'(?i)all six|all real', c)[0].strip()
            out[k] = (v27_cell(seg, e['batch']), seg[:100])
            k += 1
    return out


def main():
    meta = json.load(open(os.path.join(CROPS, 'meta.json')))
    P, F17 = meta['p'], meta['f17']
    feat = {('p', i): features('p', i) for i in range(len(P))}
    feat.update({('f17', i): features('f17', i) for i in range(len(F17))})

    authored = {}
    for i, x in enumerate(P):
        r = face6_authored(x, i)
        if r:
            authored[('p', i)] = (r, 'FACE6 ' + (x.get('preset') or x.get('e') or ''))
    for i, (r, why) in v17_authored().items():
        if r:
            authored[('f17', i)] = (r, 'v17 ' + why)
    for i, (r, why) in v27_authored(F17).items():
        if r:
            authored[('f17', i)] = (r, 'v27 ' + why)

    # Training set: every authored label; keep the Asian class small and spread
    # (the Korean domestic sets would otherwise outvote every other class).
    train = sorted(k for k, (r, _) in authored.items() if r != 'asian' or k[0] == 'f17' or k[1] % 9 == 0)
    X = np.array([feat[k] for k in train])
    Y = np.array([authored[k][0] for k in train])
    mu, sd = X.mean(0), X.std(0)
    Z = (X - mu) / sd

    def knn(key, classes):
        z = (np.array(feat[key]) - mu) / sd
        d = ((Z - z) ** 2).sum(1)
        d[~np.isin(Y, classes)] = np.inf
        d[[j for j, k in enumerate(train) if k == key]] = np.inf
        idx = sorted(range(len(d)), key=lambda j: (d[j], j))[:K]
        votes = Counter(Y[idx]).most_common()
        top = max(n for _, n in votes)
        best = min(c for c, n in votes if n == top)  # alphabetical tie-break
        return best, top

    # Leave-one-out accuracy on the authored foreign labels (reported).
    # FACE17 slots only (the photographs being tagged), with the classes the
    # measurement may choose for a non-AU/PH set.
    loo = Counter()
    for key, (r, _) in sorted(authored.items()):
        if key[0] == 'f17' and r != 'asian':
            p, _ = knn(key, ['white', 'brown', 'black'])
            loo[(r, p)] += 1

    tags, rows = [], []
    for i, x in enumerate(F17):
        key = ('f17', i)
        if key in authored:
            r, src, votes = authored[key][0], 'authored', None
        elif x['n'] in ('JP', 'TW'):
            r, src, votes = 'asian', 'asia-quota JP/TW set', None
        elif x['n'] in ('AU', 'PH'):
            r = {v: k for k, v in CODE.items()}[AU_PH_REVIEWED[i]]
            src, votes = 'reviewed AU/PH', (0 if i in AU_PH_UNSURE else None)
        else:
            r, votes = knn(key, ['white', 'brown', 'black'])
            src = 'measured'
        tags.append(CODE[r])
        rows.append({'c': i, 'n': x['n'], 'v': x.get('v', '17'), 'race': r, 'src': src, 'votes': votes,
                     'f': [round(v, 1) for v in feat[key]]})
    assert set(AU_PH_REVIEWED) == {i for i, x in enumerate(F17) if x['n'] in ('AU', 'PH') and ('f17', i) not in authored}
    unsure = [row['c'] for row in rows if row['votes'] is not None and row['votes'] < SURE]

    for c in unsure:  # upper case marks a weak tag
        tags[c] = tags[c].upper()
    data = {'v': 1, 'f17': ''.join(tags)}
    out = os.path.join(ROOT, 'src/ui/assets/00y_face_race_data.js')
    with open(out, 'w', newline='\n') as fh:
        fh.write('/* Generated by tools/gen-face-race-1217.py (cafe 12-17). One letter per FACE17 slot: '
                 'a asian, w white, b brown, k black; upper case = uncertain (weak measured vote or unsure review). */\n')
        fh.write('const FACE_RACE=' + json.dumps(data, separators=(',', ':')) + ';\n')
    rep = {'loo': {'%s->%s' % k: n for k, n in sorted(loo.items())},
           'counts': dict(Counter(r['race'] for r in rows)),
           'sources': dict(Counter(r['src'] for r in rows)),
           'unsure': [r for r in rows if r['c'] in set(unsure)]}
    os.makedirs(os.path.join(ROOT, 'tools/data'), exist_ok=True)
    with open(os.path.join(ROOT, 'tools/data/face-race-1217-report.json'), 'w', newline='\n') as fh:
        json.dump(rep, fh, ensure_ascii=False, indent=1)
    ok = sum(n for (a, b), n in loo.items() if a == b)
    print('FACE17', len(tags), dict(Counter(r['race'] for r in rows)), dict(Counter(r['src'] for r in rows)))
    print('leave-one-out on authored labels: %d/%d' % (ok, sum(loo.values())), 'unsure', len(unsure))


if __name__ == '__main__':
    main()
