/* Static per-person photos: old sheet coordinates and saved assignments stay intact. */
const SCHOOL_PORTRAIT_KITS={
 "덕수고":["#232325","#efeee9"],
 "장충고":["#22242a","#292b30"],
 "충암고":["#a52a39","#d3d2cd"],
 "서울고":["#202d49","#f0efec"],
 "배재고":["#212f4e","#f3f1ec"],
 "휘문고":["#1e2945","#a8c9e7"],
 "선린인터넷고":["#222429","#282a2e"],
 "신일고":["#1f2f50","#eeefef"],
 "성남고":["#222d4b","#263550"],
 "배명고":[null,"#2b5599"],
 "경동고":[null,"#f0efec"],
 "서울디자인고":[null,"#f1eeeb"],
 "경기고":[null,"#f0efeb"],
 "인천고":["#252629","#efeeeb"],
 "동산고":["#20232a","#f0efec"],
 "제물포고":["#243655","#eeeded"],
 "유신고":["#203456","#f1f0ed"],
 "야탑고":["#232527","#d0d1d3"],
 "장안고":["#a92b39","#f0efeb"],
 "소래고":[null,"#f2efeb"],
 "부천고":["#ad2638","#f1efeb"],
 "안산공고":["#f0efeb","#28292c"],
 "율곡고":[null,"#263858"],
 "원주고":["#254879","#c9cbce"],
 "강릉고":[null,"#315d9f"],
 "설악고":["#24416f","#253650"],
 "대전고":["#222529","#aa293b"],
 "세광고":["#a12d3e","#f0eeeb"],
 "청주고":["#bd293f","#b42b3f"],
 "북일고":[null,"#db6e25"],
 "공주고":["#f2f0ea","#f2f0eb"],
 "충주성심학교":["#232428","#eeedeb"],
 "군산상일고":[null,"#f0eeec"],
 "전주고":[null,"#ad293e"],
 "인상고":["#25272a","#eeede8"],
 "광주제일고":["#212326","#f0eeec"],
 "동성고":["#232426","#f0efeb"],
 "진흥고":["#25262a","#efeeec"],
 "효천고":[null,"#4077b7"],
 "경북고":["#25272b","#f3f1ed"],
 "중앙고":[null,"#cccdcf"],
 "대구고":["#233451","#efeeeb"],
 "상원고":["#202226","#f0efeb"],
 "포항제철고":[null,"#edf0f4"],
 "경주고":[null,"#edeef1"],
 "부산고":["#204c7b","#a1c2dc"],
 "경남고":[null,"#f1f0eb"],
 "개성고":["#222428","#efeeeb"],
 "부경고":[null,"#ab2a39"],
 "마산고":[null,"#f1efeb"],
 "김해고":["#25262a","#f0efed"],
 "울산공고":["#203354",null],
 "제주고":["#24262a","#eeefec"],
 "마산용마고":["#282729","#f2efec"]
};
function schoolPortraitKey(p){return p.amDep||p.id;}
// Age review: exclude mature-looking pro photos only from the school family; retain all source indexes.
const SCHOOL_PORTRAIT_AGE_EXCLUDED=new Set([9,10,11,13,14,16,17,22,23,24,25,28,29,33,34,35,40,41,45,46,47,50,51,52,53,57,58,59,62,63,64,65]);
let schoolPortraitCatalog;
function schoolPortraitConfig(){
 if(!schoolPortraitCatalog){
  const offset=SCHOOL_ADULT_PHOTOS.length+PORTRAITS27.pro.small.length;
  // Near-identical images identified side by side. Retain the source slot numbers in saves.
  const excluded=new Set([...SCHOOL_PORTRAIT_AGE_EXCLUDED,...[23,32,35,45,65,74,101,149,172,174,177,180,181,183,185,186,190,200,207,208,213,217,220,222,248,261,290].map(n=>offset+n)]);
  schoolPortraitCatalog={offset,excluded};
 }
 return schoolPortraitCatalog;
}
function schoolPortraitSlotOK(slot,size){
 return Number.isInteger(slot)&&slot>=0&&slot<size&&!schoolPortraitConfig().excluded.has(slot);
}
function schoolPortraitAssignments(rosters,size){
 const slots=G.schoolFaces||(G.schoolFaces={}),{excluded}=schoolPortraitConfig();
 // Revalidate saved slots even when the roster object survives a save reload.
 const totals=new Uint16Array(size),groups=[],year=G.year||0;
 const history=G.schoolPhotoYears??={};
 const looks=typeof schoolPhotoVariants==='function'?schoolPhotoVariants(rosters,slots,size):null;
 for(const [school,{lvl,B,P}] of Object.entries(rosters)){
  if(lvl!=='hs')continue;
  const held=history[school]??={};
  for(const slot of Object.keys(held))if(year-held[slot]>=4)delete held[slot];
  const ids=[...new Set([...B,...P].map(u=>schoolPortraitKey(u.src)))].sort();
  const used=new Uint16Array(size);
  for(const id of ids){
   const slot=slots[id];
   if(schoolPortraitSlotOK(slot,size)){used[slot]++;totals[slot]++;held[slot]=year;}
  }
  groups.push({ids,used,held});
 }
 for(const {ids,used,held} of groups)for(const id of ids){
  if(schoolPortraitSlotOK(slots[id],size))continue;
  const start=rngHash('school-portrait-roster',id)%size;
  let choice=null,best=Infinity;
  for(let step=0;step<size;step++){
   const slot=(start+step)%size;
   if(excluded.has(slot))continue;
   const rest=held[slot]==null?0:4+held[slot]-year;
   // A full source would repeat a graduate's exact appearance even if
   // every current pupil at this school has a different photo.
   const score=(looks?.full[slot]?1000000:0)+used[slot]*100000+rest*1000+totals[slot];
   if(score<best){best=score;choice=slot;}
  }
  slots[id]=choice;
  if(looks)looks.assign(id,choice);
  held[choice]=year;
  used[choice]++;
  totals[choice]++;
 }
 return slots;
}
function schoolPortraitAddress(p){
 if(!p||p.id==null||p.college||!p.school||(!p.prospect&&!p.amSim&&!p.amDep)||!G||G.f6off)return null;
 if(!AREA.some(area=>area.hs.includes(p.school)))return null;
 const {offset,excluded}=schoolPortraitConfig(),size=offset+AM_FACES.length;
 const id=schoolPortraitKey(p);
 let c=G.schoolFaces?.[id];
 if(!schoolPortraitSlotOK(c,size)){
  const slots=schoolPortraitAssignments(amRosters(G.year),size);
  c=slots[id];
  if(!schoolPortraitSlotOK(c,size)){
   c=rngHash('school-portrait-roster',id)%size;
   while(excluded.has(c))c=(c+1)%size;
  }
  slots[id]=c;
 }
 const team=p.team!=null&&G.teams[p.team];
 if(team){
  const [cap,,,accent]=tpal(team);
  const l=clubLogoTag(p.team);
  return {s:'hsPortrait',c,t:p.team,v:JSON.stringify([cap,accent,true,'cap24'+expPhotoVersion(p.team)]),...(l?{l}:{})};
 }
 const [cap,jersey]=SCHOOL_PORTRAIT_KITS[p.school]||[];
 const lt=typeof schLogoTok==='function'&&schLogoTok(p.school); /* edited school logo (cafe 12-17): new crop for the cap crest */
 return {s:'hsPortrait',c,t:p.school,v:JSON.stringify(lt?[cap||'#242b36',jersey||'#efeeeb',false,'sl'+lt]:[cap||'#242b36',jersey||'#efeeeb'])};
}
function schoolPortraitSheets(a,b,add,L){
 const n=a.c-SCHOOL_ADULT_PHOTOS.length;
 const original=SCHOOL_ADULT_PHOTOS[a.c],added=AM_FACES[n-PORTRAITS27.pro.small.length];
 const generated=!!(original||added);
 const source=original||added||PORTRAITS27.pro.small[n];
 const photo={school:a,generated,n,mark:schoolPortraitMark(a)};
 if(b&&!generated){
  const url=PORTRAITS27.base+'pro/'+String(n).padStart(3,'0')+'.webp?v='+PORTRAITS27.pro.h[n];
  add(faceImg('portrait27-large:pro:'+n,url,{big:1}),384,0,0,0,384,384,0);
 }
 const size=generated?256:128;
 add(faceImg('school-photo:'+a.c,source),size,0,0,0,size,b?256:128,0);
 for(const item of L)item.photo=photo;
 return L;
}
function foreignAddedPortraitSheets(a,b,add,L){
 const id=a.c-FOREIGN_ADDED_PORTRAITS.offset;
 const source=FOREIGN_ADDED_PORTRAITS.photos[id];
 const im=faceImg('foreign-added:'+id,source),kit=a.t&&foreignPhotoKit(a.t);
 add(im,256,0,0,0,256,b?256:128,0);
 if(!L.length)return L;
 // Both variants use the same lossless output, so only the uniform pixels can differ.
 L[0].photo={school:a,generated:true,unchanged:!kit};
 if(kit){
  const cap='#'+kit.rgb.map(channel=>channel.toString(16).padStart(2,'0')).join('');
  const shirt=kit.tid==null?ovColMix(a.t,BADGE_OV[a.t].col)[2]:tpal(kit.tid)[3];
  L[0].photo.mark=foreignPhotoMark(a.t);
  L[0].photo.school={v:JSON.stringify([cap,shirt,true])};
 }
 return L;
}
// The old school and international photos have a blue-grey backdrop.
// Measure its cast on both sides of each row. A separable box filter
// smooths block compression in the matte, not the fabric or the crest.
function portraitNavyMask(d,cs){
 const rows=Math.ceil(.39*cs),x0=Math.floor(.18*cs),x1=cs-x0;
 const radius=Math.round(cs*.012),area=(2*radius+1)**2;
 const band=new Float32Array(cs*(rows+radius)),mask=new Float32Array(cs*cs);
 const blue=i=>d[i*4+2]-Math.max(d[i*4],d[i*4+1]);
 for(let y=0;y<rows+radius;y++){
  const row=y*cs,bg=4+Math.max(0,(blue(row)+blue(row+cs-1))/2);
  const cloth=i=>{
   const b=d[4*i+2];
   return clamp((blue(i)-(b<29?3.5:bg))/4,0,1)*clamp((b-11)/10,0,1);
  };
  let sum=0;
  for(let i=row+x0-radius;i<row+x0+radius;i++)sum+=cloth(i);
  for(let i=row+x0;i<row+x1;i++){
   sum+=cloth(i+radius);band[i]=sum;sum-=cloth(i-radius);
  }
 }
 for(let x=x0;x<x1;x++){
  let sum=radius*band[x];
  for(let y=0;y<radius;y++)sum+=band[y*cs+x];
  for(let y=0;y<rows;y++){
   sum+=band[(y+radius)*cs+x];
   mask[y*cs+x]=clamp((sum/area-.32)/.33,0,1)*clamp((.32-Math.abs(x/cs-.5))/.02,0,1);
   sum-=band[Math.max(0,y-radius)*cs+x];
  }
 }
 // Keep only cloth connected to the crown. Measure its lighting before
 // applying the kit so a bright cap retains shadows and seams.
 const queue=new Int32Array(cs*rows),seen=new Uint8Array(cs*rows);
 let head=0,tail=0,total=0,count=0;
 function visit(i){
  if(mask[i]>.12&&!seen[i]){seen[i]=1;queue[tail++]=i;}
 }
 for(let y=Math.round(cs*.04);y<cs*.17;y++)for(let x=Math.round(cs*.35);x<cs*.65;x++){
  const i=y*cs+x,j=4*i;
  visit(i);
  if(mask[i]>.9){total+=.2126*d[j]+.7152*d[j+1]+.0722*d[j+2];count++;}
 }
 while(head<tail){
  const i=queue[head++];
  visit(i-1);visit(i+1);visit(i-cs);visit(i+cs);
 }
 for(let i=0;i<seen.length;i++)if(!seen[i])mask[i]=0;
 return {mask,light:Math.max(21,total/Math.max(1,count))};
}
function paintSchoolPortrait(im,cs,photo){
 if(photo.unchanged)return null;
 const a=photo.school,[cap,shirt,club]=JSON.parse(a.v);
 const rgb=value=>/^#[0-9a-f]{6}$/i.test(value)?[1,3,5].map(i=>parseInt(value.slice(i,i+2),16)):[235,236,238];
 const capRGB=rgb(cap),shirtRGB=rgb(shirt).map(c=>club?Math.round(178+c*.26):c),canvas=document.createElement('canvas');canvas.width=canvas.height=cs;
 const ctx=canvas.getContext('2d');ctx.drawImage(im,0,0,cs,cs);
 const pixels=ctx.getImageData(0,0,cs,cs),d=pixels.data;
 const {mask:capMask,light:capLight}=photo.generated?portraitNavyMask(d,cs):{mask:portrait27CapMask('pro',photo.n,cs),light:49};
 const gold=capGoldRamp(kitGold(capRGB),capLight);
 // Lifting a dark navy photo to gold amplifies its compression speckles.
 // Soften only the lighting inside the crown before adding embroidery.
 const levels=gold&&photo.generated?new Uint8Array(cs*(Math.ceil(cs*.39)+1)):null;
 if(levels)for(let i=0;i<levels.length;i++){
  const j=i*4;
  levels[i]=Math.round(.2126*d[j]+.7152*d[j+1]+.0722*d[j+2]);
 }
 for(let y=0;y<cs;y++)for(let x=0;x<cs;x++){
  const i=y*cs+x,j=i*4,r=d[j],g=d[j+1],b=d[j+2];
  const light=.2126*r+.7152*g+.0722*b;
  const hat=capMask[i];
  const cloth=clamp((y/cs-.65)/.08,0,1)*clamp((light-125)/55,0,1)
   *clamp((40-(Math.max(r,g,b)-Math.min(r,g,b)))/28,0,1);
  // Transfer dye colors through the source luminance so fabric folds and seams keep their contrast.
  if(hat>0&&gold){
   const smooth=levels&&hat>.8&&y>0&&Math.min(capMask[i-1],capMask[i+1],capMask[i-cs],capMask[i+cs])>.5;
   const level=smooth ? .4*light+.15*(levels[i-1]+levels[i+1]+levels[i-cs]+levels[i+cs]) : light;
   capDyeGold(d,j,level,hat,gold);
  }else if(hat>0){
   const ratio=(light+4)/(capLight+4);
   const shade=photo.generated?1+.75*Math.tanh(Math.log(ratio)):Math.pow(ratio,1.18);
   const highlight=clamp((shade-1)*.36,0,.42);
   for(let k=0;k<3;k++){
    const dyed=capRGB[k]*Math.min(1,shade)+(255-capRGB[k])*highlight;
    d[j+k]=d[j+k]*(1-hat)+dyed*hat;
   }
  }
  if(cloth>0&&!photo.uniform){
   const shade=Math.pow(light/222,1.3);
   const strength=cloth*.94;
   for(let k=0;k<3;k++)d[j+k]=d[j+k]*(1-strength)+clamp(shirtRGB[k]*shade,0,255)*strength;
  }
 }
 schoolCapCrest(d,cs,photo,capMask);
 ctx.putImageData(pixels,0,0);
 return canvas;
}

const PORTRAIT27_MASK_CACHE=new Map();
function portrait27Entry(a){
 if(!a||!Number.isInteger(a.c)||typeof PORTRAITS27==='undefined')return null;
 const family=({p:'pro',am:'amateur',f7c:'coach'})[a.s],P=family&&PORTRAITS27[family],n=P&&a.c-P.offset;
 return P&&n>=0&&n<P.ids.length?{family,P,n}:null;
}
function portrait27Sheets(a,b,e,add,L){
 const {family,P,n}=e,lo=faceImg('portrait27-small:'+family+':'+n,P.small[n]),path=PORTRAITS27.base+family+'/'+String(n).padStart(3,'0')+'.webp?v='+P.h[n];
 if(b)add(faceImg('portrait27-large:'+family+':'+n,path,{big:1}),384,0,0,0,384,464,0);
 add(lo,128,0,0,0,128,b?232:128,0);
 const key=a.s==='p'?photoTeamKey(a.t):a.s==='am'?a.t:null;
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
 markPixels(mark);
 foreignPhotoPaint(d.data,cs,kit.rgb,anchor,mark.amPixels,128,128,180,portrait27CapMask(photo.p27,photo.id,cs));
 const expansion=expPhotoKit(kit.tid);
 if(expansion)expNeutralJersey(d.data,cs,photoRGB(expansion.pal[1]));
 ctx.putImageData(d,0,0);return c;
}
/* Freeze the 360-person ID-derived defaults before an older save sees the larger catalog.
   This runs once at new-game/load/import boundaries, never in a roster/card read. */
function portrait27Prepare(g,fresh=false){
 if(!g||g.f27?.v===2||typeof PORTRAITS27==='undefined')return;
 const previousCatalogSize=g.f27?.v===1?FOREIGN_ADDED_PORTRAITS.offset:360;
 const portraits={...(g.f17||{})};
 if(!fresh){const add=(id,nat,orig,foreign)=>{if(id==null||portraits[id]!=null||g.f6?.[id]!=null||g.fam?.[id])return;const p=g.players?.[id];if(p?.team!=null&&p.fjD==null&&!p.ovRecruit)return;
  const asia=['jp','tw','kr','au','ph'].includes(orig)||/^(일본|대만|대한민국|한국|호주|필리핀)$/.test(nat||''),c=face17CatalogChoice({id,nat,orig,foreign:foreign||(asia?'아시아':'용병')},previousCatalogSize);if(c!=null)portraits[id]=c;};
  for(const p of Object.values(g.players||{}))if(p?.foreign)add(p.id,p.nat,p.orig,p.foreign);
  for(const L of [g.ovp?.L,g.wps?.L,g.ovr?.L,g.ovr?.A])for(const e of Array.isArray(L)?L:[])add(e.i,e.na,e.o,e.k?'아시아':null);
  for(const a of g.abroad||[]){let p=a.fr||g.players?.[a.id];if(!p&&a.pj)try{p=JSON.parse(a.pj);}catch(e){}add(a.id,p?.nat||a.nat,p?.orig||(!a.foreign?'kr':null),p?.foreign);}
 }
 g.f17=portraits;g.f27={v:2};
}
