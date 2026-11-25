#!/usr/bin/env python3
"""Extract reviewed individual photographic cap mattes; no portrait pixels are edited. Requires numpy, scipy, scikit-learn and Pillow."""
from pathlib import Path
import numpy as np,json,io,hashlib,time
from PIL import Image
from scipy import sparse,ndimage
from scipy.sparse.csgraph import maximum_flow,breadth_first_order
from sklearn.mixture import GaussianMixture
R=Path(__file__).resolve().parents[1];s=(R/'src/ui/assets/00n_foreign24_data.js').read_text();D=json.JSONDecoder().raw_decode(s.split('const FOREIGN24=',1)[1])[0];size=192;overrides=json.loads((R/'tools/data/foreign-cap-colour-seeds-1125.json').read_text())

def cut(n):
 im=Image.open(R/(D['base']+str(n).zfill(3)+'.webp')).convert('RGB').resize((size,size),Image.Resampling.LANCZOS);a=np.asarray(im).astype(float);anchor=np.asarray(D['anchors'][n],float)*size/384;cx,cy,cw,ch,ax,ay,aw=anchor
 x0=max(0,int(cx)-3);y0=max(0,int(cy)-3);x1=min(size,int(np.ceil(cx+cw))+3);y1=min(size,int(np.ceil(cy+ch))+3);crop=a[y0:y1,x0:x1];h,w=crop.shape[:2];N=h*w;C=crop.reshape(-1,3);Y,X=np.mgrid[y0:y1,x0:x1]
 hardbg=np.zeros((h,w),bool);hardbg[:,[0,-1]]=True;hardbg[-2:]=True
 if y0>0:hardbg[:2]=True
 skin=(crop[:,:,0]>crop[:,:,1]*1.045+4)&(crop[:,:,0]>crop[:,:,2]*1.06+4);skin=(ndimage.uniform_filter(skin.astype(float),3,mode='nearest')>=.7)&(Y>=cy+ch*.5);hardbg|=skin
 left=a[y0:y1,0:1];right=a[y0:y1,-1:];mix=X[:,:,None]/(size-1);back=left[:,None,0,:]+(right-left)[:,None,0,:]*mix;delta=np.max(np.abs(crop-back),axis=2);chroma=np.maximum(0,crop[:,:,2]-(crop[:,:,0]+crop[:,:,1])*.5-3);score=ndimage.uniform_filter(delta*chroma,5);score[hardbg]=0;score[(X<size*.28)|(X>size*.72)]=0;score[skin]=0;sy,sx=np.unravel_index(score.argmax(),score.shape);assert score[sy,sx]>15,('No cloth seed',n);seed=np.zeros((h,w),bool);seed[max(0,sy-2):sy+3,max(0,sx-2):sx+3]=True;hardbg[seed]=False
 if str(n) in overrides:
  fx,fy,fw,fh=np.array(overrides[str(n)]['foreground384'])*size/384;seed=(X>=fx)&(X<fx+fw)&(Y>=fy)&(Y<fy+fh);hardbg[seed]=False
 fg=C[seed.ravel()];bg=C[hardbg.ravel()];labels=seed.ravel().copy();pairs=[];dist=[]
 ids=np.arange(N).reshape(h,w)
 for dy,dx in ((0,1),(1,0),(1,1),(1,-1)):
  ya=slice(max(0,-dy),h-max(0,dy));yb=slice(max(0,dy),h-max(0,-dy));xa=slice(max(0,-dx),w-max(0,dx));xb=slice(max(0,dx),w-max(0,-dx));u=ids[ya,xa].ravel();v=ids[yb,xb].ravel();d=((C[u]-C[v])**2).sum(1);pairs.append((u,v,np.sqrt(dx*dx+dy*dy)));dist.append(d)
 beta=1/(2*np.mean(np.concatenate(dist))+1e-8);rr=[];cc=[];vv=[]
 for (u,v,d),delta in zip(pairs,dist):
  cap=np.maximum(1,np.round(18*np.exp(-beta*delta)/d*50)).astype(np.int32);rr.extend((u,v));cc.extend((v,u));vv.extend((cap,cap))
 for step in range(4):
  gmfg=GaussianMixture(n_components=min(3,len(fg)),reg_covar=9,random_state=1125,max_iter=80).fit(fg);gmbg=GaussianMixture(n_components=min(4,len(bg)),reg_covar=9,random_state=1125,max_iter=80).fit(bg)
  df=-gmfg.score_samples(C);db=-gmbg.score_samples(C);low=np.minimum(df,db);df=np.clip(df-low,0,80);db=np.clip(db-low,0,80);df[hardbg.ravel()]=1e6;db[hardbg.ravel()]=0;db[seed.ravel()]=1e6;df[seed.ravel()]=0
  rows=np.concatenate(rr+[np.full(N,N),np.arange(N)]);cols=np.concatenate(cc+[np.arange(N),np.full(N,N+1)]);vals=np.concatenate(vv+[np.round(db*50).astype(np.int64),np.round(df*50).astype(np.int64)]);graph=sparse.csr_matrix((vals,(rows,cols)),shape=(N+2,N+2),dtype=np.int64)
  flow=maximum_flow(graph,N,N+1,method='dinic');res=(graph-flow.flow).tocsr();res.data=(res.data>0).astype(np.int8);res.eliminate_zeros();reach=breadth_first_order(res,N,directed=True,return_predecessors=False);labels=np.zeros(N,bool);labels[reach[reach<N]]=True;labels[hardbg.ravel()]=False;labels[seed.ravel()]=True
  fg=C[labels];bg=C[~labels]
 mask=labels.reshape(h,w);lab,num=ndimage.label(mask);keep=np.unique(lab[seed]);keep=keep[keep>0];mask=np.isin(lab,keep);mask=ndimage.binary_fill_holes(mask);mask[skin]=False
 full=np.zeros((size,size),np.uint8);full[y0:y1,x0:x1]=mask*255
 return full


records=[];anchors=[];bad=[];reviews=Image.new('RGB',(1536,1920));started=time.time()
for n in range(180):
 mask=cut(n);ys,xs=np.where(mask>0);bad.extend([(n,int(len(xs)))] if not 500<len(xs)<6000 else []);x0,x1=int(xs.min()),int(xs.max())+1;y0,y1=int(ys.min()),int(ys.max())+1;rows=[]
 for y in range(y0,y1):
  row=(mask[y,x0:x1]>0).astype(np.int8);edges=np.diff(np.pad(row,(1,1)));runs=np.flatnonzero(edges).tolist();rows.append(runs)
 records.append([x0,y0,x1-x0,rows]);dist=ndimage.distance_transform_edt(mask>0);yy,xx=np.mgrid[:size,:size];distance=dist-.08*np.abs(xx-(x0+x1)/2)-.05*np.abs(yy-(y0+(y1-y0)*.35));ay,ax=np.unravel_index(distance.argmax(),distance.shape);aw=min(16,max(11,int(dist[ay,ax]*1.1)));anchors.append([x0*2,y0*2,(x1-x0)*2,(y1-y0)*2,int(ax*2-aw),int(ay*2-aw),aw*2]);im=Image.open(R/(D['base']+str(n).zfill(3)+'.webp')).resize((size,size)).convert('RGB');a=np.asarray(im).astype(float);m=mask>0;L=a@np.array([.2126,.7152,.0722]);base=np.median(L[m]);shade=1+.6*np.tanh(np.log(np.maximum(L,1)/base));a[m]=np.array([105,33,48])*shade[m,None];reviews.paste(Image.fromarray(np.uint8(np.clip(a,0,255))).resize((128,128)),(n%12*128,n//12*128))
 if n%30==29:print('Cap mattes',n+1,'/180',flush=True)
reviews.save(R/'evidence/cap-180-segmented-review.webp',quality=90)
if bad:print('MASK REVIEW REQUIRED',bad,flush=True);raise SystemExit(1)
data={'v':1,'size':size,'h':D['h'],'m':records,'a':anchors};out=R/'src/ui/assets/00o_foreign_cap_mask_data.js';tmp=out.with_name(out.name+'.fresh');tmp.write_text('/* Source-derived cloth mattes for stable foreign identities; generated by tools/gen-foreign-cap-masks-1125.py. */\nconst FOREIGN_CAP_MASK_DATA='+json.dumps(data,separators=(',',':'))+';\n');tmp.replace(out)
reviews.save(R/'evidence/cap-180-segmented-review.webp',quality=90)
print(json.dumps({'masks':len(records),'size':size,'bytes':out.stat().st_size,'seconds':round(time.time()-started,2)}),flush=True)
