/* Static per-person photos: old sheet coordinates and saved assignments stay intact. */
const SCHOOL_PORTRAIT_CAPS=['#162d54','#8e293a','#216052','#382c61','#3e4448','#663f2d','#255b84','#5e263e'];
const SCHOOL_PORTRAIT_JERSEYS=['#f1f1ec','#d4e3ed','#e7dac2','#c7d8cb','#e8d4dd','#d7d5eb','#d6d7dc','#ecdfc2'];
function schoolPortraitAddress(p){
 if(!p||p.id==null||p.college||!p.school||(!p.prospect&&!p.amSim&&!p.amDep)||!G||G.f6off)return null;
 const schools=[...new Set(AREA.flatMap(area=>area.hs))],index=schools.indexOf(p.school);
 if(index<0)return null;
 const sourceCount=SCHOOL_ADULT_PHOTOS.length+PORTRAITS27.pro.small.length;
 const c=rngHash('school-portrait-1',p.amDep||p.id)%sourceCount;
 const team=p.team!=null&&G.teams[p.team];
 if(team){
  const [cap,,,accent]=tpal(team);
  return {s:'hsPortrait',c,t:p.team,v:JSON.stringify([cap,accent,tshort(p.team),true])};
 }
 return {s:'hsPortrait',c,t:p.school,v:JSON.stringify([SCHOOL_PORTRAIT_CAPS[index%8],SCHOOL_PORTRAIT_JERSEYS[Math.floor(index/8)%8],p.school.replace(/고등학교$|고$/,'')])};
}
function schoolPortraitSheets(a,b,add,L){
 const generated=a.c<SCHOOL_ADULT_PHOTOS.length,n=a.c-SCHOOL_ADULT_PHOTOS.length;
 const source=generated?SCHOOL_ADULT_PHOTOS[a.c]:PORTRAITS27.pro.small[n];
 const photo={school:a,generated,n};
 if(b&&!generated){
  const url=PORTRAITS27.base+'pro/'+String(n).padStart(3,'0')+'.webp?v='+PORTRAITS27.pro.h[n];
  add(faceImg('portrait27-large:pro:'+n,url,{big:1}),384,0,0,0,384,384,0);
 }
 const size=generated?256:128;
 add(faceImg('school-photo:'+a.c,source),size,0,0,0,size,b?256:128,0);
 for(const item of L)item.photo=photo;
 return L;
}
function paintSchoolPortrait(im,cs,photo){
 const a=photo.school,[cap,shirt,mark,club]=JSON.parse(a.v);
 const rgb=value=>/^#[0-9a-f]{6}$/i.test(value)?[1,3,5].map(i=>parseInt(value.slice(i,i+2),16)):[235,236,238];
 const capRGB=rgb(cap),shirtRGB=rgb(shirt).map(c=>club?Math.round(178+c*.26):c),canvas=document.createElement('canvas');canvas.width=canvas.height=cs;
 const ctx=canvas.getContext('2d');ctx.drawImage(im,0,0,cs,cs);
 const pixels=ctx.getImageData(0,0,cs,cs),d=pixels.data;
 const mask=photo.generated?null:portrait27CapMask('pro',photo.n,cs);
 for(let y=0;y<cs;y++)for(let x=0;x<cs;x++){
  const i=y*cs+x,j=i*4,r=d[j],g=d[j+1],b=d[j+2];
  const hat=mask?mask[i]:y<.34*cs&&x>.24*cs&&x<.76*cs?clamp((b-r-5)/12,0,1):0;
  const cloth=y>.67*cs?clamp((Math.min(r,g,b)-115)/65,0,1)*clamp((32-Math.abs(b-r))/15,0,1):0;
  if(hat>0){
   const shade=.57+Math.min(1,b/160)*.6;
   for(let k=0;k<3;k++)d[j+k]=d[j+k]*(1-hat)+capRGB[k]*shade*hat;
  }
  if(cloth>0)for(let k=0;k<3;k++)d[j+k]=d[j+k]*(1-cloth)+d[j+k]*shirtRGB[k]/255*cloth;
 }
 ctx.putImageData(pixels,0,0);
 const anchor=photo.generated?[.5,.137]:PORTRAITS27.pro.anchors[photo.n];
 if(anchor){
  const x=photo.generated?anchor[0]:(anchor[4]+anchor[6]/2)/384;
  const y=photo.generated?anchor[1]:(anchor[5]+anchor[6]/2)/384;
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f2f2ea';
  ctx.font='bold '+Math.round(cs*.055)+'px sans-serif';
  ctx.fillText((club?mark.trim().split(/\s+/).at(-1):mark).slice(0,3),x*cs,y*cs,cs*.24);
 }
 ctx.fillStyle=cap;ctx.font='bold '+Math.round(cs*.059)+'px sans-serif';
 ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.fillText(mark,cs*.5,cs*.966,cs*.62);
 return canvas;
}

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
