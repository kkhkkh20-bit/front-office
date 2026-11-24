#!/usr/bin/env python3
"""Compile reviewed 512px source portraits into embedded list images and lazy detail images.
Original atlases stay intact. Reproduce with --sources path/to/sources.json.
"""
import argparse,base64,hashlib,io,json
from pathlib import Path
from PIL import Image

def digest(b): return hashlib.sha256(b).hexdigest()
def webp(im,size,quality):
    out=io.BytesIO();im.resize((size,size),Image.Resampling.LANCZOS).save(out,format='WEBP',quality=quality,method=6);return out.getvalue()
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--sources',required=True);ap.add_argument('--root',default=str(Path(__file__).resolve().parents[1]));a=ap.parse_args()
    root=Path(a.root);source_manifest=Path(a.sources).resolve();sources=json.loads(source_manifest.read_text());assert len(sources)==20
    base='assets/v24/foreign120/';out=root/base;out.mkdir(parents=True,exist_ok=True)
    ids=[];small=[];files=[];srcs=[]
    for row in sorted(sources,key=lambda r:r['batch']):
        p=Path(row['path']);p=p if p.is_absolute() else source_manifest.parent/p;raw=p.read_bytes();assert digest(raw)==row['sha256'];im=Image.open(io.BytesIO(raw)).convert('RGB');assert im.size==(1536,1024)
        assert len(row['nations'])==len(row['ages'])==6
        srcs.append({k:v for k,v in row.items() if k not in ('path','output_hint')})
        for c,(nat,age) in enumerate(zip(row['nations'],row['ages'])):
            k=len(ids);x=c%3*512;y=c//3*512;photo=im.crop((x,y,x+512,y+512))
            lo=webp(photo.crop((40,0,472,432)),128,84);hi=webp(photo,384,88)
            path=f'{k:03}.webp';(out/path).write_bytes(hi)
            ids.append({'a':age,'n':nat,'q':int(nat in ('JP','TW','AU','PH')),'v':'24','c':k})
            small.append('data:image/webp;base64,'+base64.b64encode(lo).decode())
            files.append({'path':path,'bytes':len(hi),'sha256':digest(hi),'batch':row['batch'],'cell':c,'sourcePixels':512})
    assert len(ids)==120 and sum(x['q'] for x in ids)==48
    manifest={'version':1,'base':base,'count':120,'sourceCell':512,'listSize':128,'detailSize':384,'sources':srcs,'files':files}
    (out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,separators=(',',':'))+'\n')
    data={'v':24,'base':base,'ids':ids,'small':small,'h':[f['sha256'][:12] for f in files]}
    js='/* Fictional photographed identities; existing FACE17 slots 0..59 never move. */\nconst FOREIGN24='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\nif(FACE17.ids.length===60)FACE17.ids.push(...FOREIGN24.ids);\n'
    (root/'src/ui/assets/00n_foreign24_data.js').write_text(js)
    print(json.dumps({'added':len(ids),'asianAdded':sum(x['q'] for x in ids),'detailBytes':sum(f['bytes'] for f in files),'embeddedListBytes':len(js.encode())}))
if __name__=='__main__':main()
