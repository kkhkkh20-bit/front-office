#!/usr/bin/env python3
"""Export existing 256px staff photographs as small, individually loaded WebPs.
No new identity or generated face. Missing archival sources require --download-sources.
"""
import argparse, hashlib, io, json, os, subprocess, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
BASE = 'assets/staff-photo-hd/v1'
REPO = 'https://raw.githubusercontent.com/kkhkkh20-bit/front-office/'
PINS = {
 'v8/people01': None,
 'v9/gm01': '81d5bbb3d0ce7c58efac1273b638ddb1b51248a2',
 'v10/women01': '84794149064bc4f8d149a60c8ea95d6434eaecf2',
 'v12/cheer01': '4135de826286a85fd155efbefd212c7ef57fda42',
 'v14/cheer/portraits': '5bb5f71b7a598846513b8358f31d49e54ac6c8f7',
 'v14/gm_age': '5bb5f71b7a598846513b8358f31d49e54ac6c8f7',
}
FAMILIES = {'v8/people01': ['v8-0','v8-1'], 'v9/gm01': ['gm'],
 'v10/women01': ['women'], 'v12/cheer01': ['front'],
 'v14/cheer/portraits': ['cheer'], 'v14/gm_age': ['gm-age']}
sha = lambda data: hashlib.sha256(data).hexdigest()
p = argparse.ArgumentParser(description=__doc__)
p.add_argument('--download-sources', action='store_true')
p.add_argument('--source-cache', type=Path, default=ROOT/'artifacts/staff-photo-hd-sources')
a = p.parse_args()
out = ROOT/BASE
out.mkdir(parents=True, exist_ok=True)
a.source_cache.mkdir(parents=True, exist_ok=True)
manifests = {k: json.loads((ROOT/'assets'/k/'manifest.json').read_text()) for k in PINS}

def get_source(item):
 family, sheet = item
 relative = 'assets/'+family+'/'+sheet['path']
 expected = sheet['sha256']
 file = ROOT/relative
 if not file.is_file():
  file = a.source_cache/(expected+'.webp')
  if not file.is_file():
   if not a.download_sources or not PINS[family]:
    raise SystemExit('Missing verified source: '+relative+'; use --download-sources')
   url = REPO+PINS[family]+'/'+relative
   with urllib.request.urlopen(url, timeout=45) as response:
    data = response.read(12*1024*1024)
   if sha(data) != expected: raise ValueError('Archival source hash mismatch: '+relative)
   file.write_bytes(data)
 data = file.read_bytes()
 if sha(data) != expected: raise ValueError('Source hash mismatch: '+relative)
 return relative, file

items = [(k,s) for k,m in manifests.items() for s in m['sheets']['256']]
with ThreadPoolExecutor(max_workers=4) as executor:
 sources = dict(executor.map(get_source, items))
records = []
for family,m in manifests.items():
 sheets = m['sheets']['256']
 pages = sorted(s['path'] for s in sheets)
 images = {s['path']: Image.open(sources['assets/'+family+'/'+s['path']]).convert('RGB') for s in sheets}
 for ident in m['identities']:
  if family == 'v14/gm_age' and ident['age_step'] not in (10,20): continue
  sheet = ident['sheets']['256']; x,y,w,h = sheet['rect']
  if w != 256 or h != 256 or x%256 or y%256: raise ValueError('Invalid cell rectangle')
  cell = y//256*10+x//256
  name = FAMILIES[family][pages.index(sheet['path'])]
  relative = name+'/'+str(cell)+'.webp'
  dest = out/relative; dest.parent.mkdir(parents=True,exist_ok=True)
  bio = io.BytesIO()
  images[sheet['path']].crop((x,y,x+w,y+h)).save(bio,'WEBP',quality=90,method=6)
  data = bio.getvalue(); dest.write_bytes(data)
  records.append({'path': relative,'bytes':len(data),'sha256':sha(data),
   'identity':ident.get('identity_id',ident.get('id')), 'source':'assets/'+family+'/'+sheet['path'], 'cell':cell})
 for image in images.values(): image.close()
# Use exactly the existing coach compositing implementation and original photographs.
env = dict(os.environ, STAFF_PHOTO_HD_EXPORT=str(out/'coach'))
subprocess.run([sys.executable,str(ROOT/'tools/gen-staff-v7.py')],env=env,check=True)
for dest in sorted((out/'coach').glob('*/*.webp')):
 data = dest.read_bytes()
 records.append({'path':dest.relative_to(out).as_posix(),'bytes':len(data),'sha256':sha(data),
  'source':'existing gen-staff-v7.py composition','cell':int(dest.stem)})
assert len(records)==920, len(records)
assert len({x['path'] for x in records})==len(records)
source_records = [{'path':rel,'sha256':sha(file.read_bytes()),'revision':PINS[rel.split('assets/',1)[1].split('/sheets/',1)[0]]} for rel,file in sources.items()]
manifest = {'version':1,'base':BASE+'/','cellSize':256,'quality':90,
 'coachSourceSHA':sha((ROOT/'assets/v7/staff01/sheets/coaches/256/staff01.webp').read_bytes()),
 'sources':sorted(source_records,key=lambda x:x['path']), 'files':sorted(records,key=lambda x:x['path'])}
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'files':len(records),'bytes':sum(x['bytes'] for x in records),'sourceSheets':len(sources),'base':BASE}))
