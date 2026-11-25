#!/usr/bin/env python3
"""Compile photographic caps without changing any existing portrait identity slots."""
import argparse,base64,hashlib,io,json
from pathlib import Path
import numpy as np
from PIL import Image

def digest(b): return hashlib.sha256(b).hexdigest()
def webp(im,size,quality):
    out=io.BytesIO();im.resize((size,size),Image.Resampling.LANCZOS).save(out,format='WEBP',quality=quality,method=6);return out.getvalue()
def anchor(im):
    a=np.asarray(im.resize((384,384))).astype(float);r,g,b=a[:,:,0],a[:,:,1],a[:,:,2];Y=.2126*r+.7152*g+.0722*b
    f=np.linspace(0,1,384)[None,:,None];bg=a[:,0:1,:]+(a[:,-1:,:]-a[:,0:1,:])*f;delta=np.max(np.abs(a-bg),axis=2)
    mask=(b>1.35*r+3)&(b>1.10*g+3)&(delta>16)&(Y<125);mask[150:]=False;mask[:,:35]=False;mask[:,349:]=False
    yy,xx=np.where(mask);assert len(xx)>350,'Photographic cap cloth missing'
    x0=max(0,int(np.percentile(xx,1))-7);x1=min(384,int(np.percentile(xx,99))+8);y0=max(0,int(np.percentile(yy,1))-6);y1=min(165,int(np.percentile(yy,99))+7)
    assert x1-x0>=90 and y1-y0>=35,'Cap bounds are too small'
    w=min(32,max(22,round((x1-x0)*.145)));cx=float(np.median(xx[(yy>=y0+(y1-y0)*.15)&(yy<=y0+(y1-y0)*.45)]));ax=round(cx-w/2);ay=round(y0+(y1-y0)*.21)
    return [x0,y0,x1-x0,y1-y0,ax,ay,w]
def main():
    ap=argparse.ArgumentParser();ap.add_argument('--sources',required=True);ap.add_argument('--root',default=str(Path(__file__).resolve().parents[1]));a=ap.parse_args()
    root=Path(a.root);source_manifest=Path(a.sources).resolve();sources=json.loads(source_manifest.read_text());assert len(sources)==30
    base='assets/v24/foreign120/';out=root/base;out.mkdir(parents=True,exist_ok=True)
    ids=[];small=[];files=[];anchors=[];srcs=[]
    for row in sorted(sources,key=lambda r:r['batch']):
        p=Path(row['path']);p=p if p.is_absolute() else source_manifest.parent/p;raw=p.read_bytes();assert digest(raw)==row['sha256'];im=Image.open(io.BytesIO(raw)).convert('RGB');assert im.size==(1536,1024)
        assert len(row['nations'])==len(row['ages'])==6
        srcs.append({k:v for k,v in row.items() if k not in ('path','output_hint')})
        for c,(nat,age) in enumerate(zip(row['nations'],row['ages'])):
            k=len(small);x=c%3*512;y=c//3*512;photo=im.crop((x,y,x+512,y+512));lo=webp(photo,128,84);hi=webp(photo,384,88);anchors.append(anchor(photo))
            name=f'{k:03}.webp';target=out/name;temp=out/(name+'.fresh');temp.write_bytes(hi);temp.replace(target)
            if k<120:ids.append({'a':age,'n':nat,'q':int(nat in ('JP','TW','AU','PH')),'v':'24','c':k})
            small.append('data:image/webp;base64,'+base64.b64encode(lo).decode())
            files.append({'path':name,'bytes':len(hi),'sha256':digest(hi),'batch':row['batch'],'cell':c,'sourcePixels':512,'anchor':anchors[-1]})
    assert len(ids)==120 and len(small)==180 and sum(x['q'] for x in ids)==48
    manifest={'version':2,'outfit':'photographic-cap','base':base,'count':180,'newCount':120,'legacyOffset':120,'sourceCell':512,'listSize':128,'detailSize':384,'sources':srcs,'files':files}
    target=out/'manifest.json';temp=out/'manifest.json.fresh';temp.write_text(json.dumps(manifest,ensure_ascii=False,separators=(',',':'))+'\n');temp.replace(target)
    data={'v':25,'base':base,'legacyOffset':120,'ids':ids,'small':small,'anchors':anchors,'h':[f['sha256'][:12] for f in files]}
    js='/* Photographed cap variants; existing FACE17 identity slots never move. */\nconst FOREIGN24='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\nif(FACE17.ids.length===60)FACE17.ids.push(...FOREIGN24.ids);\n'
    target=root/'src/ui/assets/00n_foreign24_data.js';temp=target.with_name(target.name+'.fresh');temp.write_text(js);temp.replace(target)
    print(json.dumps({'newIdentities':len(ids),'cappedPortraits':len(small),'detailBytes':sum(f['bytes'] for f in files),'embeddedListBytes':len(js.encode())}))
if __name__=='__main__':main()
