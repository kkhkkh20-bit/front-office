/* Display-only identities. Unknown and retired affiliations retain text fallbacks. */
function ovColors(lg,c){
 if(lg==='ABL'){const kit=kitAustralian(c);return kit?[kit.cap,kit.accent,kit.home]:null;}
 const b=typeof BADGE_OV!=='undefined'&&BADGE_OV[String(lg)+':'+c];return b?ovColMix(String(lg)+':'+c,b.col):null;
}
/* cafe 12-19 (1158 김응삼): colours set in the roster file / editor (G.ovLogo c1·c2·c3) drive caps, uniforms and photos too, not only the logo */
function ovColMix(key,base){ const S=typeof G!=='undefined'&&G&&G.ovLogo, L=S&&typeof S==='object'&&Object.hasOwn(S,key)?S[key]:null; const d=base.slice(); if(!L||typeof L!=='object')return d; const ok=v=>typeof v==='string'&&/^#[0-9a-fA-F]{6}$/.test(v); return [ok(L.c1)?L.c1:d[0],ok(L.c2)?L.c2:d[1],ok(L.c3)?L.c3:d[2]]; }
function ovPortraitKitAddress(e,a){
 const key=portraitOverseasKey(e);
 if(!a||!key)return a;
 return a.s==='f17'?{...a,t:key,v:'overseas-kit24:'+kitForKey(key).cap}:{...a,u:key};
}
function clubBadgeImage(b,sz){if(!b)return '';const n=Math.max(12,Math.min(128,Number(sz)||24)),url=n>64?b.l:b.s;return `<img class="club-identity" src="${url}" width="${n}" height="${n}" alt="" aria-hidden="true" style="object-fit:contain;vertical-align:middle;flex-shrink:0;margin-right:5px">`;}
function ovBadge(lg,c,sz=24){
 if(lg==='ABL'){const src=kitAustralian(c)?.mark;return src?clubBadgeImage({s:src,l:src},sz):'';}
 const cu=ovLogoSrc(lg,c,sz); if(cu)return clubBadgeImage({s:cu,l:cu},sz); /* editor overseas logo (cafe 12-17) */
 return clubBadgeImage(typeof BADGE_OV!=='undefined'&&BADGE_OV[String(lg)+':'+c],sz);
}
/* School logos picked in the editor (G.schLogo by original name, cafe 12-17). Same shield, symbols, colours, letters and image upload as
 a club logo. Untouched schools return '' and keep the built-in badge. A logo object is replaced, never mutated, so the cache keys on it. */
function schLogoOf(n){ const S=typeof G!=='undefined'&&G&&G.schLogo; const L=S&&typeof S==='object'&&Object.hasOwn(S,n)?S[n]:null; return L&&typeof L==='object'?L:null; }
const SCH_LOGO_C=new WeakMap();
function schLogoTok(n){ const L=schLogoOf(n); if(!L)return ''; let c=SCH_LOGO_C.get(L); if(!c){ const v=JSON.stringify(L); let h=2166136261; for(let i=0;i<v.length;i++){ h^=v.charCodeAt(i); h=Math.imul(h,16777619); } c={tok:v.length.toString(36)+(h>>>0).toString(36),src:{}}; SCH_LOGO_C.set(L,c); } return c.tok; }
function schLogoPal(n,L){ const k=kitSchoolBase(n)||{cap:'#14355b',accent:'#efb733'}; L=L||schLogoOf(n)||{}; return [kitColor(L.c1,k.cap),kitColor(L.c2,k.accent),kitColor(L.c3,'#ffffff')]; }
function schLogoCode(n,L){ return (L&&L.code)||schoolMonoLetters(n); }
/* over: preview a symbol without saving it (editor buttons) */
function schLogoSrc(n,sz=24,over){ const L0=schLogoOf(n); if(!L0&&!over)return ''; const big=sz>=34, ck=(sz<=32?'s':'l')+(big?'b':'');
  const c=!over&&L0&&(schLogoTok(n),SCH_LOGO_C.get(L0)); if(c&&c.src[ck])return c.src[ck];
  const L={...(L0||{}),...(over||{})}; let out='';
  const im=L.img&&(sz<=32&&L.imgSmall||L.img); if(im&&/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(im))out=im;
  else { const [c1,c2,c3]=schLogoPal(n,L), ek=L.emb||'글자', g=ek==='글자'||typeof EMB==='undefined'?null:EMB[ek]||null;
   out='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24">${logoShieldBody(c1,c2,c3,g,schLogoCode(n,L),big,1)}</svg>`); }
  if(c)c.src[ck]=out; return out; }
/* Overseas club logos picked in the editor (G.ovLogo by 'league:number', cafe 12-17 김응삼). Same shield, symbols, colours, letters and
 image upload as a school logo. Untouched clubs return '' and keep the built-in badge; a logo object is replaced, never mutated. */
function ovLogoOf(lg,c){ const S=typeof G!=='undefined'&&G&&G.ovLogo, k=String(lg)+':'+c; const L=S&&typeof S==='object'&&Object.hasOwn(S,k)?S[k]:null; return L&&typeof L==='object'?L:null; }
function ovLogoPal(lg,c,L){ const d=ovColors(lg,c)||['#1d3557','#e63946','#ffffff']; L=L||ovLogoOf(lg,c)||{}; return [kitColor(L.c1,d[0]),kitColor(L.c2,d[1]),kitColor(L.c3,d[2]||'#ffffff')]; }
function ovLogoCode(lg,c,L){ if(L&&L.code)return L.code; const nm=typeof ovlNm==='function'?String(ovlNm(lg,c)||''):''; return nm.split(' ').pop().replace(/[^가-힣A-Za-z0-9]/g,'').slice(0,2).toUpperCase()||'OV'; }
/* over: preview a symbol without saving it (editor buttons) */
function ovLogoSrc(lg,c,sz=24,over){ const L0=ovLogoOf(lg,c); if(!L0&&!over)return ''; const big=sz>=34, ck=(sz<=32?'s':'l')+(big?'b':'')+ovLogoCode(lg,c,L0); /* default letters follow a rename */
  let cc=null; if(!over&&L0){ cc=SCH_LOGO_C.get(L0); if(!cc){ cc={src:{}}; SCH_LOGO_C.set(L0,cc); } if(cc.src[ck])return cc.src[ck]; }
  const L={...(L0||{}),...(over||{})}; let out='';
  const im=L.img&&(sz<=32&&L.imgSmall||L.img); if(im&&/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(im))out=im;
  else { const [c1,c2,c3]=ovLogoPal(lg,c,L), ek=L.emb||'글자', g=ek==='글자'||typeof EMB==='undefined'?null:EMB[ek]||null;
   out='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24">${logoShieldBody(c1,c2,c3,g,ovLogoCode(lg,c,L),big,1)}</svg>`); }
  if(cc)cc.src[ck]=out; return out; }
function schBadge(name,sz=24){
 const cu=schLogoSrc(name,sz); if(cu)return clubBadgeImage({s:cu,l:cu},sz);
 const b=typeof BADGE_SCH!=='undefined'&&Object.hasOwn(BADGE_SCH,name)&&BADGE_SCH[name];
 if(b)return clubBadgeImage(b,sz);
 const mark=kitSchool(name)?.mark;
 return mark?clubBadgeImage({l:mark,s:mark},sz):'';
}
/* Match complete club names in stored prose; never alter save or news records. */
function ovNewsBadges(n){
 if(!n||typeof OVL_C==='undefined')return '';
 const text=String(n.t||'')+' '+String(n.b||''),matches=[];
 for(const lg of Object.keys(OVL_C))for(let c=0;c<OVL_C[lg].length;c++){
  if(text.includes(ovlNm(lg,c))){matches.push(ovBadge(lg,c,18));if(matches.length===2)return matches.join('');}
 }
 return matches.join('');
}
function schoolPortraitMark(a){
 const cm=typeof a.t==='number'&&clubLogoMark(a.t); if(cm)return cm; /* uploaded club logo (cafe 12-13) */
 const su=typeof a.t==='string'&&schLogoSrc(a.t,128); if(su){ const im=faceImg('school-logo:'+a.t+':'+schLogoTok(a.t),su); if(im)im.fit=1; return im; } /* editor school logo (cafe 12-17) */
 const b=typeof a.t==='number'?domesticBadgeData(a.t):typeof BADGE_SCH!=='undefined'&&BADGE_SCH[a.t];
 return b?faceImg('school-cap24:'+a.t+expPhotoVersion(a.t),b.l||b.s):null;
}
/* Find the largest safe cloth square on the crown, not the peak or skin.
   Native portraits already have per-person anchors. Generated sources use only
   their existing dye mask; a logo is never allowed to paint outside that mask. */
function schoolCapCrest(data,cs,photo,mask){
 const mark=photo.mark;if(!mark?.ok)return;
 let anchor=!photo.generated&&PORTRAITS27.pro.anchors[photo.n];
 if(photo.uniform){
  const fit=kitCapProfile(mask,cs,Math.ceil(cs*.55));
  if(fit)return kitPanelCrest(data,cs,mask,fit,markPixels(mark),anchor);
 }
 if(!anchor){
  let best=null;const w=Math.max(6,Math.round(cs*.12));
  for(let y=Math.round(cs*.07);y<cs*.23;y+=2)for(let x=Math.round(cs*.32);x<cs*.60;x+=2){
   let covered=0;for(let yy=y;yy<y+w;yy++)for(let xx=x;xx<x+w;xx++)covered+=mask[yy*cs+xx]||0;
   const score=covered/(w*w)-Math.abs((x+w/2)/cs-.5)*.12;
   if(covered/(w*w)>.90&&(!best||score>best.score))best={x,y,w,score};
  }
  if(!best)return;anchor=[0,0,0,0,best.x*384/cs,best.y*384/cs,best.w*384/cs];
 }
 amPhotoCrest(data,cs,anchor,markPixels(mark),128,128,mask);
}
