/* Display-only identities. Unknown and retired affiliations retain text fallbacks. */
function ovColors(lg,c){
 if(lg==='ABL'){const kit=kitAustralian(c);return kit?[kit.cap,kit.accent,kit.home]:null;}
 const b=typeof BADGE_OV!=='undefined'&&BADGE_OV[String(lg)+':'+c];return b?b.col.slice():null;
}
function ovPortraitKitAddress(e,a){
 const key=portraitOverseasKey(e);
 if(!a||!key)return a;
 return a.s==='f17'?{...a,t:key,v:'overseas-kit24:'+kitForKey(key).cap}:{...a,u:key};
}
function clubBadgeImage(b,sz){if(!b)return '';const n=Math.max(12,Math.min(128,Number(sz)||24)),url=n>64?b.l:b.s;return `<img class="club-identity" src="${url}" width="${n}" height="${n}" alt="" aria-hidden="true" style="object-fit:contain;vertical-align:middle;flex-shrink:0;margin-right:5px">`;}
function ovBadge(lg,c,sz=24){
 if(lg==='ABL'){const src=kitAustralian(c)?.mark;return src?clubBadgeImage({s:src,l:src},sz):'';}
 return clubBadgeImage(typeof BADGE_OV!=='undefined'&&BADGE_OV[String(lg)+':'+c],sz);
}
function schBadge(name,sz=24){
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
