/* A call belongs to the team making the play. Resolve the side when the action
   happens, before wrapping the call, so an inning change or a second line can't
   switch its colours. Never consult the eventual result for a live pitch. */
function castClubInk(hex){
  const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
    .map(v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4));
  // Black or white, choosing the stronger WCAG contrast (including custom teams).
  const l=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
  return (l+.05)/.05>1.05/(l+.05)?'#000':'#fff';
}
function castClub(tid){
  const [color,second]=tpal(tid);
  const primary=/^#[0-9a-f]{6}$/i.test(color)?color:'#24364c';
  return {name:tid==null?'경기 중계':tshort(tid),primary,ink:castClubInk(primary),
    secondary:/^#[0-9a-f]{6}$/i.test(second)?second:'#f0c96c'};
}
function castClubStyle(tid){
  const t=castClub(tid);
  return `--club:${t.primary};--club-ink:${t.ink};--club-alt:${t.secondary}`;
}
// Read the existing books only. Never initialise sponsors, generate offers
// or invent company names for the automatic revenue of an AI club.
function castSponsors(g,tid){
  const book=typeof sponBook==='function'&&sponBook(tid);
  const ai=G.sponAI?.[tid]?.c;
  if(!book&&!ai)return {};
  const day=g.day??G.day,year=dobj(day).y,ads={};
  function add(slot,c,start=c?.y0){
    if(!['kit','sleeve','helmet','back','main','fence'].includes(slot)||!c?.co||c.ns)return;
    if(!(start<=year&&year<=c.until)||c.d0!=null&&c.d0>day||c.cut?.d!=null&&day>=c.cut.d)return;
    if(year===start&&c.first===0)return;
    ads[slot]=String(c.co).trim().slice(0,20);
  }
  // Empty slots at an AI club can have a separate stored contract. Read
  // its actual term only. Projecting a missing book would roll new deals.
  if(ai&&tid!==ME()&&sponV2On(year)){
    for(const slot of ['kit','sleeve','helmet','back','fence'])add(slot,ai[slot],ai[slot]?.s0);
  }
  if(!book)return ads;
  // A replay can predate a cancellation or a change of management.
  for(const c of book.hist||[])add(c.slot,c);
  for(const c of book.cutL||[])add(c.slot,c);
  for(const [k,c] of Object.entries(book.c||{}))add(k,c);
  return ads;
}
// The expansion set has a small mark and a large crest. Choose by the
// actual team and nickname (including legacy nicknames), never by a shirt
// borrowed from another club for a player photo.
function castOriginalArt(tid){
  const t=G.teams[tid];
  if(!t||t.logo||t.disp||t.abbr||t.patchIdentity||typeof patchImage==='function'&&patchImage('club:'+tid))return null;
  if(TEAM_DEF[tid]&&t.nick!==TEAM_DEF[tid].nick)return null;
  const b=typeof domesticBadgeData==='function'&&domesticBadgeData(tid);
  if(b?.n&&/^expansion_/.test(b.k)&&!['뉴오비츠','뉴스타즈',b.n].includes(t.nick))return null;
  return b||null;
}
function castBadge(tid,size){
  const b=typeof G!=='undefined'&&G?.teams?.[tid]&&castOriginalArt(tid);
  if(b?.m&&b.c&&b.l)return `<img class="badge bimg bcrest" data-bt="${esc(tid)}" src="${size>=b.m?b.c:size>32?b.l:b.s}" width="${size}" height="${size}" alt="" decoding="async" draggable="false">`;
  return badge(tid,size);
}
function castTeamArt(tid){
  const t=G.teams[tid],original=castOriginalArt(tid);
  const uploaded=typeof patchImage==='function'&&patchImage('club:'+tid)||t.logo?.img;
  let crest=uploaded||original?.c,capMark=original?.m?original.l:null;
  if(!crest){
    if(!t.logo?.emb||t.logo.emb==='글자'){
      crest=clubVectorArt(t,tid,'crest');capMark=clubVectorArt(t,tid,'mini');
    }else{
      // An explicit shield selection uses the same mark as the team
      // header, even while the dashboard is hidden or in a phone layout.
      const holder=document.createElement('template');
      holder.innerHTML=badge(tid,128);
      const node=holder.content.firstElementChild;
      crest=node?.localName==='svg'?'data:image/svg+xml;charset=utf-8,'+
        encodeURIComponent(new XMLSerializer().serializeToString(node)):node?.src;
    }
  }
  // cafe 12-18: a wordmark replaces the chest lettering (and the original printed shirt); a symbol is the cap in the image cap modes.
  const word=typeof clubWordSrc==='function'?clubWordSrc(tid):'';
  const kit=!word&&original&&typeof ASSET!=='undefined'&&ASSET.uni?.[tid];
  // Keep the full crest on scoreboards and the original jersey sheet.
  const own=kitDomestic(tid),cap=(kitCapMode==='initial'||own?.stitch?.own)&&kitClothView(own);
  if(cap)capMark=kitCapSource(cap);
  const sym=!cap&&own?.sym&&typeof clubSymSrc==='function'?clubSymSrc(tid):'';
  return {tid,...castClub(tid),crest:typeof crest==='string'?crest:'',capMark,capLetter:cap?.stitch?.letters,pattern:clubUniformPattern(tid),
    mark:original?.k||'',kit:kit&&kit.k===original.k?kit:null,...(word?{word}:{}),...(sym?{sym}:{})};
}
function castStadiumArt(g){
  const tid=g.home,club=castTeamArt(tid);
  const venue=castVenue(g);
  return {...club,home:club.name,name:venue.name,venue,fence:castSponsors(g,tid).fence,visitor:castTeamArt(g.away)};
}
function castCallSide(g,k,play){
  if(!g||play==='neutral')return null;
  if(play&&typeof play==='object')return play.tid??null;
  const x=g.pbp[k];if(!x)return null;
  let defense=play==='defense'||(play==='ready'&&x[1]==='PC');
  if(play==='result'){
    if(typeof x[1]==='number'){
      const reached=Array.isArray(x[5])&&x[5].includes(x[1]);
      defense=x[3]==='K'||x[3]==='DP'||!x[6]&&(x[24]?.relay?.result==='out'||x[3]==='OUT'&&(!reached||!!x[18]?.fc));
    }else defense=x[1]==='PC'||x[1]==='CS'||x[5]==='PK';
  }
  return !!(x[0]%2)===defense?g.away:g.home;
}
function cLogAdd(t,cls,tid){
  const c=UI.cast;if(!c||!t)return;
  const L=c.log||(c.log=[]),last=L[L.length-1];
  if(last&&last.k===c.k&&last.t===t&&last.tid===tid)return;
  L.push({k:c.k,t:String(t),cls:cls||'',tid});
  if(L.length>120)L.splice(0,L.length-120);
}
function castOpening(g,k){
  if(k>0&&g.pbp[k-1]){
    // Only the preceding (revealed) event may be shown after a seek.
    return {k:k-1,tid:castCallSide(g,k-1,'result'),t:pbpCall(g,k-1).c};
  }
  const x=g.pbp[0];if(!x||typeof x[1]!=='number')return null;
  const id=x[2],p=G.players[id],arm=p?.th==='좌'?'왼손 ':p?.th==='우'?'오른손 ':'';
  return {k:0,tid:castCallSide(g,0,'defense'),t:`선발은 ${arm}투수 ${pcName(g,id)}입니다.`};
}
function castReady(g,k){
  const x=g.pbp[k];if(!x)return '경기가 끝났습니다';
  if(x[1]==='PC')return `${pcName(g,x[2])}, 등판을 준비합니다.`;
  if(typeof x[1]!=='number')return '주자의 움직임을 지켜봅니다.';
  const name=pcName(g,x[1]),before=cBefore(g,k);
  const note=castSetupCall(g,k,before);
  if(note)return note;
  if(g.pbp[k-1]?.[0]!==x[0])return `${cHalfTxt(x[0])}, 선두 타자 ${name}입니다.`;
  if(before.bases.every(Boolean))return `${before.outs}아웃 만루! 타석에는 ${name}입니다.`;
  if(before.bases[2]||before.bases[1])return `득점권에 주자, ${name}의 타석입니다.`;
  return `${name}, 상대 투수는 ${pcName(g,x[2])}입니다.`;
}
// Captions and pitch history are written together. Read their heights only
// after all scoreboard updates, even when several pitches arrive in one frame.
function castScrollTail(el){
  if(!el?.childElementCount||el._tailFrame)return;
  el._tailFrame=requestAnimationFrame(()=>{
    el._tailFrame=0;
    if(el.isConnected&&el.childElementCount)el.scrollTop=el.scrollHeight;
  });
}
function cLogDraw(){
  const el=document.getElementById('cs-log'),c=UI.cast;if(!el||!c)return;
  const g=G.games[c.g],L=(c.log||[]).slice(-61);
  if(!g)return;
  // The highlighted ribbon already shows the newest line. A seek or a sheet
  // redraw rebuilds the log. During playback, reuse the existing rows.
  if(c.liveLine===L[L.length-1])L.pop();
  if(L.length>60)L.shift();
  if(!L.length){const e=castOpening(g,c.k);if(e?.t)L.push(e);}
  const tail=el.lastElementChild?._call;
  let offset=tail?L.lastIndexOf(tail):-1;
  if(offset<0)el.replaceChildren();
  while(el.childElementCount>offset+1)el.firstElementChild.remove();
  const teams=new Map();
  for(const e of L.slice(offset+1)){
    const half=g.pbp[e.k]?.[0],tid=e.tid;
    if(!teams.has(tid))teams.set(tid,`<span class="cs-log-club" style="${castClubStyle(tid)}">${esc(castClub(tid).name)}</span>`);
    const item=document.createElement('li');
    item._call=e;item.className=e.cls||'';item.dataset.team=tid??'';
    item.innerHTML=`<time>${half==null?'':cHalfTxt(half)}</time>${teams.get(tid)}<span>${esc(e.t)}</span>`;
    el.appendChild(item);
  }
  castScrollTail(el);
}
function cCap(t,cls='',play='attack'){
  const el=document.getElementById('cs-cap'),c=UI.cast;if(!el||!c)return;
  const g=G.games[c.g],tid=castCallSide(g,c.k,play),club=castClub(tid);
  if(!t&&el.classList.contains('on'))return;
  const idle=play==='ready';
  if(!idle)cLogAdd(t,cls,tid);
  c.liveLine=idle?null:c.log?.at(-1);
  cLogDraw();
  el.className='cs-cap'+(t?' on':'')+(cls?' '+cls:'');
  el.dataset.team=tid??'';
  el.style.setProperty('--cap-bg',club.primary);
  el.style.setProperty('--cap-fg',club.ink);
  el.style.setProperty('--cap-alt',club.secondary);
  const plate=el.querySelector('.cs-cap-club');
  if(plate&&plate.dataset.team!==String(tid)){
    plate.dataset.team=String(tid);
    plate.innerHTML=(tid!=null?castBadge(tid,28):'')+`<span>${esc(club.name)}</span>`;
  }
  el.querySelector('.cs-voice b').textContent=t||'';
  el.title=t?club.name+' · '+t:'';
  if(t)mdSet('md-comment',`<span style="${castClubStyle(tid)}">${esc(club.name)}</span><b>${esc(t)}</b>`);
}
function castCallLimit(){
  const text=document.querySelector('#cs-cap .cs-voice b');
  const px=text?.clientWidth||innerWidth-140;
  const size=text?parseFloat(getComputedStyle(text).fontSize):14;
  return Math.max(10,Math.floor(px/(size||14))-1);
}
function castPitchView(){
  try{const key=localStorage.getItem('fo_pitch_view');if(['plate','hitter','wide','park'].includes(key))return key;}catch(e){}
  return 'broadcast';
}
function castLensControls(){
  return `<div class="cs-lens" role="group" aria-label="투구 시점">${[['broadcast','중계'],['hitter','타석'],['plate','포수 뒤'],['wide','전체'],['park','구장']].map(([id,label])=>`<button type="button" data-a="castLens" data-v="${id}" aria-pressed="${castPitchView()===id}">${label}</button>`).join('')}</div>`;
}
