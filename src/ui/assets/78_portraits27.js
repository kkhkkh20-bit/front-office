/* Static per-person photos: old sheet coordinates and saved assignments stay intact. */
const PORTRAIT27_MASK_CACHE=new Map();
function portrait27Entry(a){
 if(typeof PORTRAITS27==='undefined'||!a||!Number.isInteger(a.c))return null;
 const family=({p:'pro',am:'amateur',f7c:'coach'})[a.s],P=family&&PORTRAITS27[family],n=P&&a.c-P.offset;
 return P&&n>=0&&n<P.ids.length?{family,P,n}:null;
}
function portrait27Sheets(a,b,e,add,L){
 const {family,P,n}=e,lo=faceImg('portrait27-small:'+family+':'+n,P.small[n]),path=PORTRAITS27.base+family+'/'+String(n).padStart(3,'0')+'.webp?v='+P.h[n];
 if(b)add(faceImg('portrait27-large:'+family+':'+n,path,{big:1}),384,0,0,0,384,464,0);
 add(lo,128,0,0,0,128,b?232:128,0);
 const key=a.s==='p'?FACE21.teams[String(a.t)]:a.s==='am'?a.t:null;
 if(family!=='coach'&&key&&foreignPhotoKit(key)){const mark=foreignPhotoMark(key);for(const x of L)x.photo={p27:family,id:n,key,mark};}
 return L;
}
function portrait27CapMask(family,n,cs){
 const key=family+':'+n+':'+cs,cached=PORTRAIT27_MASK_CACHE.get(key);if(cached)return cached;
 const [x,y,w,rows]=PORTRAITS27[family].masks[n],pixels=new Uint8Array(w*rows.length);
 for(let yy=0;yy<rows.length;yy++)for(let k=0;k<rows[yy].length;k+=2)pixels.fill(1,yy*w+rows[yy][k],yy*w+rows[yy][k+1]);
 const out=new Float32Array(cs*cs),scale=PORTRAITS27.maskSize/cs,at=(xx,yy)=>xx>=0&&xx<w&&yy>=0&&yy<rows.length?pixels[yy*w+xx]:0;
 for(let yy=Math.max(0,Math.floor((y-1)/scale));yy<Math.min(cs,Math.ceil((y+rows.length+1)/scale));yy++)for(let xx=Math.max(0,Math.floor((x-1)/scale));xx<Math.min(cs,Math.ceil((x+w+1)/scale));xx++){const sx=(xx+.5)*scale-.5-x,sy=(yy+.5)*scale-.5-y,x0=Math.floor(sx),y0=Math.floor(sy),fx=sx-x0,fy=sy-y0;out[yy*cs+xx]=(at(x0,y0)*(1-fx)+at(x0+1,y0)*fx)*(1-fy)+(at(x0,y0+1)*(1-fx)+at(x0+1,y0+1)*fx)*fy;}
 f6Put(PORTRAIT27_MASK_CACHE,key,out);return out;
}
function portrait27Canvas(im,cs,photo){
 const P=PORTRAITS27[photo.p27],anchor=P.anchors[photo.id],kit=foreignPhotoKit(photo.key),mark=photo.mark;if(!anchor||!kit||!mark?.ok)return null;
 const c=document.createElement('canvas');c.width=c.height=cs;const ctx=c.getContext('2d');ctx.drawImage(im,0,0,cs,cs);const d=ctx.getImageData(0,0,cs,cs);
 if(!mark.amPixels){const m=document.createElement('canvas');m.width=m.height=128;const mg=m.getContext('2d');mg.drawImage(mark,0,0,128,128);mark.amPixels=mg.getImageData(0,0,128,128).data;}
 foreignPhotoPaint(d.data,cs,kit.rgb,anchor,mark.amPixels,128,128,180,portrait27CapMask(photo.p27,photo.id,cs));ctx.putImageData(d,0,0);return c;
}
/* Freeze the 360-person ID-derived defaults before an older save sees the larger catalog.
   This runs once at new-game/load/import boundaries, never in a roster/card read. */
function portrait27Prepare(g,fresh=false){
 if(!g||typeof PORTRAITS27==='undefined'||g.f27?.v===1)return;
 const portraits={...(g.f17||{})};
 if(!fresh){const add=(id,nat,orig,foreign)=>{if(id==null||portraits[id]!=null||g.f6?.[id]!=null||g.fam?.[id])return;const p=g.players?.[id];if(p?.team!=null&&p.fjD==null&&!p.ovRecruit)return;
  const asia=['jp','tw','kr','au','ph'].includes(orig)||/^(일본|대만|대한민국|한국|호주|필리핀)$/.test(nat||''),c=face17CatalogChoice({id,nat,orig,foreign:foreign||(asia?'아시아':'용병')},360);if(c!=null)portraits[id]=c;};
  for(const p of Object.values(g.players||{}))if(p?.foreign)add(p.id,p.nat,p.orig,p.foreign);
  for(const L of [g.ovp?.L,g.wps?.L,g.ovr?.L,g.ovr?.A])for(const e of Array.isArray(L)?L:[])add(e.i,e.na,e.o,e.k?'아시아':null);
  for(const a of g.abroad||[]){let p=a.fr||g.players?.[a.id];if(!p&&a.pj)try{p=JSON.parse(a.pj);}catch(e){}add(a.id,p?.nat||a.nat,p?.orig||(!a.foreign?'kr':null),p?.foreign);}
 }
 g.f17=portraits;g.f27={v:1};
}
