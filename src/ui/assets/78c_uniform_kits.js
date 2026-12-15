/* A kit is a view of a club, never a field on a person or a save.
   Numeric ids are domestic. The overseas league is part of the key (club 0
   exists in all five), and schools are keyed by their full registered name. */
// This is a browser display preference. It must never travel with a roster,
// a save or a patch. Read it once, not for every thumbnail in the list.
const KIT_CAP_KEY='fronttime-cap-logo';
let kitAutoCap=false;
try{kitAutoCap=localStorage.getItem(KIT_CAP_KEY)==='auto';}catch(e){}
const KIT_SCHOOL_COLORS=[
  ['#14355b','#efb733'],['#6f2133','#f0c899'],['#173e35','#eac55b'],['#17447f','#c9e2f7'],
  ['#252d39','#ed5549'],['#8c2734','#f1e8db'],['#234f66','#f4a153'],['#323361','#a4c9ea'],
  ['#274838','#9ec68c'],['#1e3157','#e26842'],['#212734','#b7c7d6'],['#613664','#efcf85']
];
function kitColor(v,fallback){return /^#[a-f\d]{6}$/i.test(v||'')?v.toLowerCase():fallback;}
function kitSchool(n){
  const badge=typeof BADGE_SCH!=='undefined'&&Object.hasOwn(BADGE_SCH,n)&&BADGE_SCH[n];
  if(!badge&&!AREA.some(r=>r.hs.includes(n)||r.un?.includes(n)))return null;
  const seed=rngHash('school-kit',n),[p,a,white]=badge?.col||KIT_SCHOOL_COLORS[seed%KIT_SCHOOL_COLORS.length];
  const [cap,body]=SCHOOL_PORTRAIT_KITS[n]||[];
  const primary=cap||p, home=body||white||['#f4f0e8','#e3ebf1','#eceff2',p][(seed>>>9)%4];
  const mark=badge?.l||schoolMonogram(n,primary,a);
  return {key:'sch:'+n,name:n,cap:primary,accent:a,home,away:kitRoad(home,primary,a),pattern:(seed>>>16)&7,mark};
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
  return {key,name,cap,accent,home,pattern,mark,stitch:{letters:code},away:kitRoad(home,cap,accent)};
}
function kitOverseas(lg,c){
  lg=ovlKey(lg);
  if(lg==='ABL')return kitAustralian(c);
  const key=lg+':'+c,b=typeof BADGE_OV!=='undefined'&&BADGE_OV[key],club=OVL_C[lg]?.[c];
  if(!b||!club||!Number.isInteger(c))return null;
  const [cap,accent,home]=b.col;
  return {key,name:club[1],cap,accent,home,away:kitRoad(home,cap,accent),
    pattern:clubUniformPattern(c+OVL_LGS.indexOf(lg)*3),mark:b.l};
}
function kitDomestic(id){
  const t=G?.teams?.[id]||TEAM_DEF[id],e=expKit(id);
  if(!Number.isInteger(id)||id<0||!t&&!e)return null;
  const pal=t?tpal(t):e.pal,logo=t?.logo||{},edit=t?.patchIdentity||{};
  const cap=kitColor(logo.c1,pal[0]),accent=kitColor(logo.c2,pal[1]);
  const home=kitColor(edit.homeColor,cLum(cap)>.84?'#101c30':'#f7f8fc');
  const away=kitColor(edit.awayColor,kitRoad(home,cap,accent));
  const badge=domesticBadgeData(id),upload=clubLogoSrc(id);
  const edited=!!(t&&(logo.emb||logo.code||t.disp||t.abbr||TEAM_DEF[id]&&t.nick!==TEAM_DEF[id].nick));
  // The profile badge also switches to clubVectorArt on palette edits.
  // A cap-only colour edit can keep the native home photograph.
  const vector=!!(edited||logo.c1||logo.c2);
  const custom=!!(vector||edit.homeColor||edit.awayColor||upload);
  const stock=tpBase(t)||e?.pal;
  const shirtEdit=!!(kitAway(id)?edit.awayColor:edit.homeColor||logo.c2&&accent.toLowerCase()!==stock?.[1]?.toLowerCase());
  // A player-edited name or symbol must not leave the old club's letter on the cap.
  const mark=upload||(vector?kitEditedMark(t,id):badge?.l||badge?.s),stitch=kitStitchSpec(t,id);
  const autoCap=!!upload&&kitAutoCap;
  const version=JSON.stringify([upload?[clubLogoTok(upload),autoCap]:badge?.n,stitch,vector&&[tnick(t),logo.emb,logo.c3],shirtEdit]);
  return {key:id,name:t?tnick(t):e.key,cap,accent,home,away,jacket:kitColor(edit.homeColor,cap),pattern:clubUniformPattern(id),
    mark,custom,shirtEdit,stitch,version,upload:!!upload,autoCap};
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
  if(key.startsWith('watch-')&&G?.teams?.[key]?.specialWord){
    const t=G.teams[key],[cap,accent]=tpal(t);
    return {key,name:tnick(t),cap,accent,home:'#f5f7fc',away:cap,pattern:clubUniformPattern(key),mark:t.logo.img||kitEditedMark(t,key),upload:!!t.logo.img,version:t.code};
  }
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
  if(typeof UI==='undefined'||!UI.cast||typeof tid!=='number'&&!(UI.cast.special&&typeof tid==='string'&&tid.startsWith('watch-')))return false;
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
  return JSON.stringify([kit.key,kit.cap,kit.accent,kit.home,kit.away,kit.jacket,kit.pattern,kit.version,kitAway(kit.key)]);
}
function kitMark(kit){
  if(!kit?.mark)return null;
  // Split builds put the national flag in a local PNG, outside the club
  // upload store. Keep its 4:3 ratio when stitching the cap.
  if(kit.upload&&typeof kit.key==='number')return clubLogoMark(kit.key);
  const image=faceImg('kit:'+JSON.stringify([kit.key,kit.version,kit.cap,kit.accent]),kit.mark);
  if(image&&kit.upload)image.fit=1;
  return image;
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
    im.drawnCrest=`<image href="${c.toDataURL('image/webp',.92)}" x="166" y="106" width="68" height="68"/>`;
  }catch(e){im.drawnCrest='';}
  return im.drawnCrest;
}
/* The front mark is a separate image: a standalone SVG image cannot load a
   relative badge URL when the split site extracts the original WebPs. */
function kitCapArt(kit,size){
  const p=kit.cap,a=kit.accent,peak=kit.pattern%3===1&&Math.abs(cLum(p)-cLum(a))>.22?a:p;
  // The preview can use the original data URL before the first image load.
  const im=kitEmbroidery(kit);
  const src=im?.toDataURL?(im.capURL??=im.toDataURL()):im?.src;
  return `<svg class="kit-cap" xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
    <ellipse cx="49" cy="79" rx="43" ry="4" fill="#0a101d" opacity=".24"/>
    <path fill="${p}" stroke="#0e192b" d="M14 61Q12 20 51 18Q86 19 89 54L87 66Q46 57 14 61"/>
    <path fill="#fff" opacity=".14" d="M15 59Q15 21 52 19Q23 27 29 57ZM53 20Q67 27 65 57H61Q66 30 53 20Z"/>
    <path fill="#0d1325" opacity=".32" d="M56 19Q83 27 72 62L87 66Q93 25 56 19Z"/>
    <path fill="none" stroke="#101723" opacity=".4" d="M15 59Q14 28 51 19M25 57Q21 29 51 19Q72 28 66 59M51 19Q88 27 83 63"/>
    <ellipse cx="51" cy="18" rx="4" ry="2" fill="${p}" stroke="#152136"/>
    <g fill="#142034" stroke="#fff" stroke-opacity=".3"><circle cx="27" cy="34" r="1.25"/><circle cx="72" cy="34" r="1.25"/></g>
    <path fill="#101929" d="M6 72Q12 57 19 56Q67 51 87 66L56 79Q24 84 6 72"/>
    <path fill="${peak}" stroke="#101b2d" d="M14 57Q59 50 84 65Q64 79 38 79Q14 78 6 72Q3 68 14 57Z"/>
    <path fill="none" stroke="#fff" stroke-opacity=".34" d="M9 70Q31 82 57 74L79 65M15 58Q50 54 76 63"/>
    <path fill="none" stroke="#101826" stroke-opacity=".38" stroke-dasharray="1.6 1.2" d="M10 68Q35 80 75 64M11 66Q30 76 69 63"/>
    ${src?`<image href="${esc(src)}" x="32" y="27" width="25" height="25" preserveAspectRatio="xMidYMid meet"/>`:''}</svg>`;
}
function kitRow(kit,size=104){
  if(!kit)return '';
  kit=kitClothView(kit);
  const t=typeof kit.key==='number'?G.teams[kit.key]:{nick:kit.name};
  const shirt=(kind,label)=>`<figure><img src="${clubVectorArt(t,kit.key,kind,kit)}" width="${size}" height="${size}" alt=""><figcaption>${label} 유니폼</figcaption></figure>`;
  return `<div class="uni-row uni-vector kit-row" aria-label="${esc(kit.name)} 유니폼과 모자">${shirt('home','홈')}${shirt('away','원정')}<figure>${kitCapArt(kit,size)}<figcaption>모자</figcaption></figure></div>`;
}
