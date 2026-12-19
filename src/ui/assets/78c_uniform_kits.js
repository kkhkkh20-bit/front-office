/* A kit is a view of a club, never a field on a person or a save.
   Numeric ids are domestic. The overseas league is part of the key (club 0
   exists in all five), and schools are keyed by their full registered name. */
// This is a browser display preference. It must never travel with a roster,
// a save or a patch. Read it once, not for every thumbnail in the list.
const KIT_CAP_KEY='fronttime-cap-logo';
const KIT_CAP_MODES=['initial','upload','auto'];
let kitCapMode='initial';
try{
  const saved=localStorage.getItem(KIT_CAP_KEY);
  if(KIT_CAP_MODES.includes(saved))kitCapMode=saved;
}catch(e){}
const KIT_SCHOOL_COLORS=[
  ['#14355b','#efb733'],['#6f2133','#f0c899'],['#173e35','#eac55b'],['#17447f','#c9e2f7'],
  ['#252d39','#ed5549'],['#8c2734','#f1e8db'],['#234f66','#f4a153'],['#323361','#a4c9ea'],
  ['#274838','#9ec68c'],['#1e3157','#e26842'],['#212734','#b7c7d6'],['#613664','#efcf85']
];
function kitColor(v,fallback){return /^#[a-f\d]{6}$/i.test(v||'')?v.toLowerCase():fallback;}
/* An editor school logo (cafe 12-17) recolours cap/accent like a club logo and becomes the kit mark; version keeps caches apart. */
function kitSchool(n){
  const k=kitSchoolBase(n),L=k&&typeof schLogoOf==='function'&&schLogoOf(n); if(!L)return k;
  const cap=kitColor(L.c1,k.cap),accent=kitColor(L.c2,k.accent);
  return {...k,cap,accent,away:kitRoad(k.home,cap,accent),mark:schLogoSrc(n,128),version:'sl'+schLogoTok(n)};
}
function kitSchoolBase(n){
  const badge=typeof BADGE_SCH!=='undefined'&&Object.hasOwn(BADGE_SCH,n)&&BADGE_SCH[n];
  if(!badge&&!AREA.some(r=>r.hs.includes(n)||r.un?.includes(n)))return null;
  const seed=rngHash('school-kit',n),[p,a,white]=badge?.col||KIT_SCHOOL_COLORS[seed%KIT_SCHOOL_COLORS.length];
  const [cap,body]=SCHOOL_PORTRAIT_KITS[n]||[];
  const primary=cap||p, home=body||white||['#f4f0e8','#e3ebf1','#eceff2',p][(seed>>>9)%4];
  const mark=badge?.l||schoolMonogram(n,primary,a);
  return {key:'sch:'+n,name:n,cap:primary,accent:a,home,away:kitRoad(home,primary,a),pattern:(seed>>>16)&7,mark,stitch:kitInitialSpec(n)};
}
function kitRoad(home,cap,accent){
  if(Math.abs(cLum(home)-cLum(cap))>.28)return cap;
  return cLum(home)<.5?'#e7e9eb':cLum(accent)<.46?accent:'#203450';
}
// The Australian clubs have affiliations in foreignClubHistory, but do
// not have a simulated OVL_C standings table or a badge sheet.
const KIT_AU=[
  ['SC','#122953','#fac54e','#f6f7f9',0],['MA','#573579','#8edbd2','#e1f4f1',3],
  ['BC','#8c203e','#fe996c','#fff4e6',2],['PS','#065770','#ffd664','#eef9ff',6],
  ['AV','#1d4635','#b9ce54','#f3f4ea',5],['CC','#283666','#e86953','#f4f4f7',7]
];
function kitAustralian(c){
  const lg='ABL',club=foreignClubList(lg)?.[c];
  if(!club||!KIT_AU[c]||!Number.isInteger(c))return null;
  const [code,cap,accent,home,pattern]=KIT_AU[c],key=lg+':'+c,name=club.split(' ').pop();
  const mark=clubVectorArt({nick:name,logo:{code}},key,'mini',{cap,accent,pattern});
  return {key,name,cap,accent,home,pattern,mark,stitch:kitInitialSpec(name)||{letters:code},away:kitRoad(home,cap,accent)};
}
function kitOverseas(lg,c){
  lg=ovlKey(lg);
  if(lg==='ABL')return kitAustralian(c);
  const key=lg+':'+c,b=typeof BADGE_OV!=='undefined'&&BADGE_OV[key],club=OVL_C[lg]?.[c];
  if(!b||!club||!Number.isInteger(c))return null;
  const [cap,accent,home]=ovColMix(key,b.col);
  // Owner QC 12-18: an overseas club's own cap symbol (roster file) is used like a domestic one.
  const sym=kitCapMode!=='initial'&&typeof clubSymSrc==='function'?clubSymSrc(key):'';
  return {key,name:club[1],cap,accent,home,away:kitRoad(home,cap,accent),
    pattern:clubUniformPattern(c+OVL_LGS.indexOf(lg)*3),mark:b.l,stitch:kitInitialSpec(club[1]),...(sym?{sym:true,version:JSON.stringify([clubLogoTok(sym)])}:{})};
}
function kitDomestic(id){
  const t=G?.teams?.[id]||TEAM_DEF[id],e=expKit(id);
  if(!Number.isInteger(id)||id<0||!t&&!e)return null;
  const pal=t?tpal(t):e.pal,logo=t?.logo||{},edit=t?.patchIdentity||{};
  const cap=kitColor(logo.c1,pal[0]),accent=kitColor(logo.c2,pal[1]);
  const home=kitColor(edit.homeColor,cLum(cap)>.84?'#101c30':'#f7f8fc');
  const away=kitColor(edit.awayColor,kitRoad(home,cap,accent));
  const badge=domesticBadgeData(id),upload=clubLogoSrc(id);
  // cafe 12-18: a cap symbol replaces the uploaded logo (or letters) on the cap when the cap mode uses images.
  const sym=kitCapMode!=='initial'&&typeof clubSymSrc==='function'?clubSymSrc(id):'';
  const edited=!!(t&&(logo.emb||logo.code||t.disp||t.abbr||TEAM_DEF[id]&&t.nick!==TEAM_DEF[id].nick));
  // The profile badge also switches to clubVectorArt on palette edits.
  // A cap-only colour edit can keep the native home photograph.
  const vector=!!(edited||logo.c1||logo.c2);
  // The earliest photographs include the original club's artwork. Replace
  // it even if the user has never opened the team editor.
  const name=t?tnick(t):EXP_NICK[id-TEAM_DEF.length]||e.key,initial=kitInitialSpec(name,t);
  const custom=!!(initial||vector||edit.homeColor||edit.awayColor||upload||sym);
  const stock=tpBase(t)||e?.pal;
  const shirtEdit=!!(kitAway(id)?edit.awayColor:edit.homeColor||logo.c2&&accent.toLowerCase()!==stock?.[1]?.toLowerCase());
  const homeLetter=!!initial&&!shirtEdit&&cap.toLowerCase()===stock?.[0]?.toLowerCase();
  // A player-edited name or symbol must not leave the old club's letter on the cap.
  const mark=upload||(vector?kitEditedMark(t,id):badge?.l||badge?.s),stitch=initial||kitStitchSpec(t,id);
  const autoCap=!!(upload||sym)&&kitCapMode==='auto';
  const version=JSON.stringify([upload?[clubLogoTok(upload),autoCap]:badge?.n,stitch,vector&&[tnick(t),logo.emb,logo.c3],shirtEdit,...(sym?[clubLogoTok(sym)]:[])]);
  return {key:id,name,cap,accent,home,away,jacket:kitColor(edit.homeColor,cap),pattern:clubUniformPattern(id),
    mark,custom,shirtEdit,homeLetter,stitch,version,upload:!!upload,autoCap,...(sym?{sym:true}:{})};
}
function kitEditedMark(t,id){
  const emb=t.logo?.emb;
  if(emb&&emb!=='글자'){
    const h=badge(id,32);
    if(h.startsWith('<svg'))return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(h.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '));
  }
  return clubVectorArt(t,id,'mini');
}
function kitForKey(key){
  if(key==null)return null;
  if(typeof key==='number')return kitDomestic(key);
  if(typeof key!=='string')return null;
  if(key==='free')return {key,name:'무소속',cap:'#344356',home:'#dee2e9',away:'#344356',accent:'#9babbc',pattern:1};
  if(key.startsWith('sch:'))return kitSchool(key.slice(4));
  const [lg,c]=key.split(':');
  return kitOverseas(lg,Number(c));
}
function kitForPhoto(a){
  if(a.u!=null)return kitForKey(a.u);
  if(a.t==null)return null;
  if(a.s==='hsPortrait')return typeof a.t==='number'?kitDomestic(a.t):kitSchool(a.t);
  if(a.s==='p'||a.s==='f7c')return kitDomestic(+a.t);
  if(a.s!=='f17'&&a.s!=='am')return null;
  if(a.t==='free'||typeof a.t==='string'&&a.t.includes(':'))return kitForKey(a.t);
  const tid=foreignPhotoKit(a.t)?.tid;
  return tid==null?null:kitDomestic(tid);
}
function kitAway(tid){
  if(typeof tid!=='number'||typeof UI==='undefined'||!UI.cast)return false;
  const g=G?.games?.[UI.cast.g];
  return !!g&&g.away===tid&&g.home!==tid;
}
function kitJacket(kit){
  return kitAway(kit.key)?kit.away:kit.jacket||kit.cap;
}
// Use the same midtone for the kit preview, drawn players and panels made
// from the cap fabric. Keep independent shirt colours and the badge intact.
function kitClothView(kit){
  if(!kit)return kit;
  const gold=kitGold(photoRGB(kit.cap));
  if(!gold)return kit;
  const cap='#'+gold.map(v=>v.toString(16).padStart(2,'0')).join('');
  const same=c=>c?.toLowerCase()===kit.cap.toLowerCase()?cap:c;
  return {...kit,cap,home:same(kit.home),away:same(kit.away),jacket:same(kit.jacket),
    version:JSON.stringify([kit.version,kit.cap])};
}
function kitVersion(kit){
  if(!kit)return '';
  return JSON.stringify([kit.key,kit.cap,kit.accent,kit.home,kit.away,kit.jacket,kit.pattern,kit.version,kit.stitch?.initial,kitAway(kit.key)]);
}
function kitMark(kit){
  if(!kit?.mark)return null;
  if(kit.sym)return clubSymMark(kit.key); /* the cap symbol (cafe 12-18) */
  if(kit.upload)return clubLogoMark(kit.key);
  return faceImg('kit:'+JSON.stringify([kit.key,kit.version,kit.cap,kit.accent]),kit.mark);
}
// A cap-only layer never needs to wait for the badge to decode. Jacket
// pockets and jersey patches keep the actual club artwork from kitMark.
function kitCapMark(kit){
  return kit.stitch?.initial?kitEmbroidery(kit):kitMark(kit);
}
function kitCapSource(kit){
  const im=kitEmbroidery(kit);
  return im?.toDataURL?(im.capURL??=im.toDataURL()):im?.src;
}
// The drawn avatar is an SVG image. Embed the same cap glyph so it also
// works when the site serves the badge separately.
function kitDrawnCrest(kit){
  if(!kit?.mark||typeof document==='undefined')return '';
  const im=kitEmbroidery(kit);
  if(!im?.ok)return '';
  if(im.drawnCrest!=null)return im.drawnCrest;
  const c=document.createElement('canvas');c.width=c.height=56;
  try{
    drawContain(c.getContext('2d'),im,0,0,56,56);
    const {left,top,size}=kitCapFrame(256,200,140);
    im.drawnCrest=`<image href="${c.toDataURL('image/webp',.92)}" x="${left}" y="${top}" width="${size}" height="${size}"/>`;
  }catch(e){im.drawnCrest='';}
  return im.drawnCrest;
}
// One shaded six-panel crown at every preview size. Keep the gradients
// local to the embedded artwork, even if several clubs share a palette.
const KIT_CAP_SURFACES=new Map();
function kitCapSurface(p,peak){
  const key=p+peak;
  if(KIT_CAP_SURFACES.has(key))return KIT_CAP_SURFACES.get(key);
  const dome='M38 96C39 65 57 37 94 36C132 36 156 63 158 99Q155 114 116 115Q63 114 38 96Z';
  const bill='M39 94C11 100 4 113 11 122C31 138 68 143 91 143Q116 143 130 127Q136 119 136 110Z';
  const seam='M94 37Q71 53 73 108M94 37C124 48 133 75 132 112M94 37Q46 46 44 100';
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180">
    <defs>
      <radialGradient id="d" cx=".55" cy=".08" r=".9"><stop stop-color="#fff" stop-opacity=".32"/><stop offset=".46" stop-color="#fff" stop-opacity=".04"/><stop offset=".68" stop-color="#110b18" stop-opacity=".06"/><stop offset="1" stop-color="#040718" stop-opacity=".51"/></radialGradient>
      <linearGradient id="b" x2=".28" y2=".97"><stop stop-color="#080a13" stop-opacity=".73"/><stop offset=".64" stop-color="#171221" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity=".16"/></linearGradient>
      <pattern id="t" width="2.1" height="2.1" patternUnits="userSpaceOnUse"><path d="M0 2.1 2.1 0" stroke="#fff" stroke-opacity=".085" stroke-width=".63"/></pattern>
    </defs>
    <ellipse cx="86" cy="142" rx="68" ry="4.5" opacity=".19"/>
    <path d="${bill}" fill="#100f19" transform="translate(0 3.5)"/>
    <path d="${bill}" fill="${peak}" stroke="${peak}" stroke-width="2"/>
    <path d="${bill}" fill="url(#b)"/>
    <g fill="none" stroke="#100f19" stroke-opacity=".24" stroke-width=".62" stroke-dasharray="1.6 .5">
      ${Array.from({length:6},(_,i)=>`<path d="M${13+i*3} ${119-i*3}Q${41+i*2} ${138-i*3} 94 ${140-i*3}Q${114-i*2} ${140-i*3} ${127-i} ${126-i*2}"/>`).join('')}
    </g>
    <path d="${dome}" fill="#161624" opacity=".55" transform="translate(-.5 2.8)"/>
    <path d="${dome}" fill="${p}" stroke="#151826" stroke-opacity=".65"/>
    <path d="${dome}" fill="url(#d)"/><path d="${dome}" fill="url(#t)"/>
    <g fill="none"><path d="${seam}" stroke="#050610" stroke-width="1.2" opacity=".28"/><path d="${seam}" transform="translate(1.2)" stroke="#fff" stroke-dasharray="1.3 .6" stroke-width=".72" opacity=".24"/>
      <path d="M39 94Q62 111 116 112Q150 111 157 99" stroke="#fff" stroke-opacity=".2" stroke-dasharray="1.2 .6" stroke-width=".7"/></g>
    <g stroke="#fff" stroke-opacity=".26" stroke-width="1" fill="#090813" fill-opacity=".59"><circle cx="58" cy="64" r="1.7"/><circle cx="111" cy="64" r="1.9"/><circle cx="144" cy="70" r="1.7"/></g>
    <ellipse cx="94" cy="36" rx="4.3" ry="3.1" fill="${p}" stroke="#151826" stroke-opacity=".5"/><ellipse cx="94" cy="35.3" rx="3.8" ry="2" fill="#fff" opacity=".21"/>
  </svg>`;
  const surface='data:image/svg+xml,'+encodeURIComponent(svg);
  if(KIT_CAP_SURFACES.size>=64)KIT_CAP_SURFACES.delete(KIT_CAP_SURFACES.keys().next().value);
  KIT_CAP_SURFACES.set(key,surface);
  return surface;
}
function kitCapArt(kit,size){
  const p=kit.cap,a=kit.accent,stock=typeof kit.key==='number'&&TEAM_DEF[kit.key]&&!kit.shirtEdit;
  const peak=!stock&&kit.pattern%3===1&&Math.abs(cLum(p)-cLum(a))>.22?a:p;
  const surface=kitCapSurface(p,peak),src=kitCapSource(kit);
  // The front panel spans x=38..158 in this view. Tilt the artwork
  // around the seam centre, keeping the bill out of the width estimate.
  const side=120*KIT_CAP_STAMP;
  return `<svg class="kit-cap" xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 180 180" aria-hidden="true" style="background:center / contain no-repeat url(&quot;${surface}&quot;)">
    ${src?`<image href="${esc(src)}" x="${-side/2}" y="${-side/2}" width="${side}" height="${side}" transform="matrix(.93 .15 -.14 1 77 75)" preserveAspectRatio="xMidYMid meet"/>`:''}</svg>`;
}
function kitRow(kit,size=104){
  if(!kit)return '';
  kit=kitClothView(kit);
  const t=typeof kit.key==='number'?G.teams[kit.key]:{nick:kit.name};
  const shirt=(kind,label)=>`<figure><img src="${clubVectorArt(t,kit.key,kind,kit)}" width="${size}" height="${size}" alt=""><figcaption>${label} 유니폼</figcaption></figure>`;
  return `<div class="uni-row uni-vector kit-row" aria-label="${esc(kit.name)} 유니폼과 모자">${shirt('home','홈')}${shirt('away','원정')}<figure>${kitCapArt(kit,size)}<figcaption>모자</figcaption></figure></div>`;
}
