/* Work with fixture identities, never array positions in the career ledger.
   The advance worker may replace G while the selected match is being played. */
function specialCampFixture(group,g,r){
  const label=(group==='first'?'1군':'2군')+' 연습경기';
  const key=[group,G.scp.y,G.user,g.d].join(':');
  const opponent=r?.o||g.o||sprcOppName(g);
  return {key,label,day:g.d,opponent,opponentId:g.k==='kbo'?g.tid:null,cid:g.cid,opp:g.k,names:tshort(G.user)+' vs '+opponent,
    score:r?[r.us,r.op]:null,
    ahead:!r&&g.d>G.day&&G.camp?.squadV&&!G.unemp,watch:r?.watch};
}
function specialNtFixture(T,g){
  const resolve=x=>typeof x==='string'||Array.isArray(x)?ntRef(T,x):null;
  const h=g.hc||resolve(g.h),a=g.ac||resolve(g.a);
  const label=(NT_EV[T.k]?.n||'국제대회')+' · '+(g.g?g.g+'조 ':'')+(NT_STL[g.st]||g.st||'');
  const key=['nt',T.y,T.k,g.n].join(':');
  return {key,label,day:g.d,h,a,kr:h==='KR'||a==='KR',names:(a?ntNm(a):'미정')+' vs '+(h?ntNm(h):'미정'),
    score:g.done?[g.as,g.hs]:null,
    ahead:!!(h&&a&&!T.done&&!g.done&&!g.skip&&g.d>G.day),watch:!g.ff&&!g.skip&&g.done?g.watch:null};
}
function specialFixtures(group,day){
  if(group==='nt'){
    const T=G.nt?.tour;
    return (T?.games||[]).filter(g=>day==null||g.d===day).map(g=>specialNtFixture(T,g));
  }
  if(G.unemp)return [];
  const P=G.scp?.t?.[G.user],s=group==='first'?P:P?.squad?.fut;
  return (s?.pg||[]).filter(g=>day==null||g.d===day).map(g=>specialCampFixture(group,g,s.pgR?.find(r=>g.d===r.d)));
}
function specialFind(key){
  const group=String(key).split(':')[0];
  return ['nt','first','futures'].includes(group)?specialFixtures(group).find(q=>q.key===key):null;
}
function specialReady(q){return q?.watch?.v===1&&!!q.watch.body;}
function specialWatchButton(q,main=false){
  if(!q?.ahead&&!specialReady(q))return '';
  const txt=q.ahead?'관람':'다시보기';
  return `<button type="button" class="btn small sw-play${main?' primary':''}" data-a="specialWatch" data-v="${esc(q.key)}" aria-label="${esc(dmd(q.day)+' '+q.label+' '+q.names+' '+txt)}"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 1 11 6 2 11Z" fill="currentColor"/></svg>${txt}</button>`;
}
function specialPair(q){
  const nation=!!(q.a&&q.h);
  const left=nation?uiCountry(ntNm(q.a)):badge(G.user,32)+esc(tshort(G.user));
  let right;
  if(nation)right=uiCountry(ntNm(q.h));
  else if(q.opponentId!=null)right=badge(q.opponentId,32)+esc(q.opponent);
  else{
    const id='watch-'+(q.cid||q.opp),t=specialClub({cid:q.cid,opp:q.opp,name:q.opponent});
    right=badge(id,32,{teams:{[id]:t}})+esc(q.opponent);
  }
  const middle=q.score?`<b class="sw-score">${q.score[0]} <i>:</i> ${q.score[1]}</b>`:'<span class="sw-vs">vs</span>';
  return `<div class="sw-pair"><strong>${left}</strong>${middle}<strong>${right}</strong></div>`;
}
function specialFeature(group,only=false){
  const L=specialFixtures(group).filter(x=>!only||x.kr).sort((a,b)=>a.day-b.day);
  const next=L.find(x=>x.ahead),last=L.filter(specialReady).at(-1);
  const focus=next||last;
  if(!focus)return '';
  return `<div class="sw-feature${group==='nt'?'':' sw-clubs'}"><div class="sw-feature-copy">
    <span>${next?'다음 경기':'최근 경기'} · ${dmd(focus.day)} · ${esc(focus.label)}</span>
    ${specialPair(focus)}</div><div class="sw-actions">${specialWatchButton(focus,true)}
    ${next&&last?`<button type="button" class="btn small" data-a="specialWatch" data-v="${last.key}" title="${esc(last.names)}" aria-label="${esc(dmd(last.day)+' '+last.names+' 다시보기')}">${dmd(last.day)} 다시보기</button>`:''}</div></div>`;
}
function specialOnDay(day){
  return ['first','futures','nt'].flatMap(group=>specialFixtures(group,day).filter(q=>group!=='nt'||q.kr))
    .filter(q=>q.ahead||specialReady(q));
}
function specialMatchNames(q){
  return q.h&&q.a?uiCountry(ntNm(q.a))+' <span class="sw-vs">vs</span> '+uiCountry(ntNm(q.h)):esc(q.names);
}
function specialCalRows(day){
  return specialOnDay(day).map(q=>`<div class="cal-dg sw-cal"><div><b>${esc(q.label)}</b><span class="small muted">${specialMatchNames(q)}</span></div>${specialWatchButton(q,true)}</div>`).join('');
}

/* The same pre-advance decisions and stop settings as a normal calendar run.
   A recorded replay does not pass through the calendar or acknowledge mail. */
GUARD.specialWatch=function(key){
  const q=specialFind(key);
  if(!q?.ahead||UI.advRun||UI.cast||UI.castRet||G.live||G.castHold||G.matchAwait)return null;
  const pending=pendDoc();
  return {...pending,noMail:true,head:q.label,subj:`${dmd(q.day)} ${q.names}`,
    lines:[`경기일인 ${dmd(q.day)}까지 일정을 진행하고 선발 라인업부터 중계를 시작합니다.`,
      '도중에 확인할 소식이나 결정이 생기면 평소처럼 멈춥니다.',...(pending?.lines||[])],
    ok:'진행 후 관람',no:pending?.no||'취소'};
};
A.specialWatch=function(key){
  if(UI.advRun||UI.cast||UI.castRet||G.live||G.castHold||G.matchAwait){toast('진행 중인 일정이나 중계를 먼저 마쳐 주세요.');return;}
  const q=specialFind(key);
  if(specialReady(q))return specialOpen(q);
  if(!q?.ahead){toast('이 경기의 중계 기록이 없습니다.');return;}
  return A.advTo(q.day,()=>{
    const played=specialFind(key);
    if(specialReady(played))return specialOpen(played);
    toast('경기 중계가 없습니다. 일정·결과를 확인해 주세요.');
    return false;
  });
};

/* National colours are shared by the scoreboard, calls, caps and jerseys.
   Keep a short wordmark for shirts and the Korean name for the score strip. */
const SPECIAL_ART={
  KR:['KOREA','#0d489d','#f54653'],JP:['JAPAN','#102443','#ed3154'],US:['USA','#19365e','#e64250'],
  TW:['TAIWAN','#155bbb','#ed393d'],AU:['AUSTRALIA','#006641','#ffd046'],DOM:['DOMINICANA','#bf1835','#103c80'],
  VEN:['VENEZUELA','#7d163b','#f9c442'],PR:['PUERTO RICO','#df243c','#164b9f'],MEX:['MEXICO','#00684b','#ef3b43'],
  CUB:['CUBA','#b80c31','#1964c6'],NED:['NEDERLAND','#e45816','#1a2135'],PAN:['PANAMA','#144891','#e53950'],
  CAN:['CANADA','#d11e39','#ffffff'],COL:['COLOMBIA','#1f3d80','#ffd54d'],ITA:['ITALIA','#0963ae','#24aa69'],
  ISR:['ISRAEL','#2565aa','#ffffff'],GBR:['BRITAIN','#192d51','#de3152'],NIC:['NICARAGUA','#135bb1','#ffffff'],
  CZE:['CZECHIA','#194e9f','#ec3849'],CHN:['CHINA','#cc1d29','#ffc025'],HK:['HONG KONG','#b72438','#ffffff'],
  THA:['THAILAND','#263067','#df3541'],PHI:['PILIPINAS','#124a9b','#ffd95d'],LAO:['LAOS','#143878','#df3b44']
};
const SPECIAL_CAMP_ART={
  kr2:['SELECT','#12645e','#ffcd68','대학·실업'],npb1:['JAPAN','#252e46','#ff9140','일본 1군'],
  npb2:['JAPAN','#1b3a67','#eea052','일본 2군'],cpbl:['TAIWAN','#994028','#ffcd5d','대만 프로'],
  aus:['STARS','#006a53','#ffd351','호주리그'],us:['ALL STARS','#80223d','#75bbff','미국 선발']
};
// Sister clubs have their own identities. A league label is only for an
// unnamed guest, never a national team or a substitute for the club name.
const SPECIAL_SISTER_ART={
  sap:['SAPPORO','#243556','#9ddfff'],sen:['SENDAI','#006955','#f4cc58'],nii:['NIIGATA','#404e67','#beccda'],
  tok:['TOKYO','#172951','#ffd059'],utu:['UTSUNOMIYA','#343276','#ffc736'],shz:['SHIZUOKA','#205a8a','#b3e2d9'],
  nag:['NAGOYA','#25273c','#dfb052'],kan:['KANAZAWA','#13529a','#9fd9ec'],osa:['OSAKA','#ad4029','#ffcd58'],
  hir:['HIROSHIMA','#134653','#68d3c5'],mat:['MATSUYAMA','#d74a18','#142c5a'],fuk:['FUKUOKA','#ac1232','#ffcd68'],
  sco:['SCOTTSDALE','#9e3a2f','#ffc16f'],tem:['TEMPE','#24336c','#f69837'],peo:['PEORIA','#11473b','#cfaf55'],
  goo:['GOODYEAR','#392653','#f59662'],jup:['JUPITER','#0f5f80','#e99854'],ftm:['FORT MYERS','#0f644c','#f2c567'],
  brd:['BRADENTON','#164b51','#9cde74'],clw:['CLEARWATER','#1d4d87','#bce8f2']
};
function specialClub(side){
  const cc=side.country==='JPA'?'JP':side.country;
  if(side.club!=null&&G.teams[side.club])return G.teams[side.club];
  const sister=side.cid&&OCL_BY[side.cid];
  const [word,c1,c2,short]=(cc?SPECIAL_ART[cc]:SPECIAL_SISTER_ART[side.cid]||SPECIAL_CAMP_ART[side.opp])||['BASEBALL','#235a79','#ffd262'];
  const name=cc?ntNm(side.country):side.name;
  const code=cc||sister?.id.toUpperCase()||word.slice(0,2),flag=cc&&NT_FLAGS[FO_NATIONS.get(name)];
  return {disp:name,abbr:sister?sister.n.split(' ')[0]:short||name,nick:name,city:'',code,specialWord:word,
    logo:{code,c1,c2,c3:'#122139',c4:c2,emb:'글자',...(flag?{img:flag}:{})}};
}
const SPECIAL_CAST={loans:[],serial:0,world:null};
function specialBack(){
  for(const [obj,key,value] of SPECIAL_CAST.loans){
    const d=Object.getOwnPropertyDescriptor(obj,key);
    if(d?.value===value&&!d.enumerable&&d.configurable)delete obj[key];
  }
  SPECIAL_CAST.loans=[];SPECIAL_CAST.world=null;
}
function specialOpen(q){
  if(UI.cast||UI.castRet||G.castHold||G.live||G.matchAwait||UI.advRun)return false;
  const rec=specialGameRead(q.watch);
  const game=rec?.special,nt=q.key.startsWith('nt:');
  const matching=nt?game?.type==='nt'&&game.a.country===q.a&&game.h.country===q.h:
    game?.type==='camp'&&game.group===q.key.split(':')[0]&&(game.h.club===G.user||game.a.club===G.user);
  const home=!nt&&game?.h.club===G.user;
  if(!matching||rec.day!==q.day||!q.score||q.score[0]!==(home?rec.hs:rec.as)||q.score[1]!==(home?rec.as:rec.hs)){
    toast('이 경기의 중계 기록을 읽을 수 없습니다.');return false;
  }
  specialBack();
  const lend=(obj,k,v)=>{
    if(Object.hasOwn(obj,k))throw Error('occupied broadcast key');
    Object.defineProperty(obj,k,{value:v,writable:true,configurable:true,enumerable:false});
    SPECIAL_CAST.loans.push([obj,k,v]);
  };
  try{
    // Non-enumerable loans also stay out of JSON, player searches and roster
    // queries. Never replace an active career player with the historical copy.
    SPECIAL_CAST.world=G;
    rec.gid=910000000+(++SPECIAL_CAST.serial);
    for(const k of ['a','h']){
      const slot=k==='h'?'home':'away',meta=rec.special[k],t=specialClub(meta);
      if(meta.club!=null&&G.teams[meta.club])rec[slot]=meta.club;
      else{
        t.id='watch-'+(meta.country||meta.cid||meta.opp);
        lend(G.teams,t.id,t);
        rec[slot]=t.id;
      }
      rec.box[k].tid=rec[slot];
    }
    const faces={a:new Set(),h:new Set()};
    for(const p of Object.values(rec.special.players)){
      p.team=p.noT=rec.box[p.side].tid;p.hist=[];p.injHist=[];p.injOut=0;
      const real=G.players[p.id];
      if(real?.img)p.img=real.img;
      p.portraitReadOnly=true;
      if(!real)lend(G.players,p.id,p);
      if(!G.f6off&&typeof portraitPresetChoices==='function'){
        const used=faces[p.side],address=portraitPlayerAddress(p,true);
        if(address?.c!=null)used.add(address.c);
        if(!address){
          const pool=portraitPresetChoices(p,p.race,false),start=rngHash('watchFace',p.id,p.name)%pool.length;
          const chosen=pool.slice(start).concat(pool.slice(0,start)).find(c=>!used.has(c));
          if(chosen!=null){p.matchFace=chosen;used.add(chosen);}
        }
      }
    }
    lend(G.games,'special',rec);
    UI.prepSideG=null; UI.sheet=null; UI.posSheet=null; UI.game=null; UI.menu=false; UI.mail=null;
    UI.cast={g:'special',special:q.key,k:0,play:true,pre:1,spd:UI.castSpd||1,mode:'hl',hold:0};
    render();
    return true;
  }catch(e){
    console.error('specialOpen',e);
    if(UI.cast?.special)UI.cast=null;
    specialBack();render();toast('중계를 열지 못했습니다. 일정에서 다시 시도해 주세요.');
    return false;
  }
}

/* A temporary opponent has no career profile. Show the same match-day card
   for both sides, using only the plays already shown. */
function specialCastPlayer(c,id){
  const g=G.games[c.g],p=g?.special?.players[id];
  if(!p)return;
  const s=castDashboardSnapshot(g,c.k),x=s.players[id];
  const pos=s.teams[p.side].lineup.find(r=>r.id===p.id)?.pos||p.pos;
  const summary=!x?'아직 출전 기록이 없습니다.':p.isP?
    `${ipStr(x.outs||0)}이닝 · ${x.h||0}피안타 · ${x.so||0}탈삼진`:
    `${x.ab||0}타수 ${x.h||0}안타 · ${x.hr||0}홈런 · ${x.bb||0}볼넷`;
  const el=document.querySelector('.match-dashboard');
  if(!el)return;
  const resume=c.play&&!c.pre&&c.k<g.pbp.length;
  if(resume)A.castPlay();
  el.querySelector('.sw-person')?.remove();
  const card=document.createElement('dialog');
  card.className='sw-person';
  card.setAttribute('aria-label',p.name+' 경기 기록');
  card.innerHTML=`<div style="${castClubStyle(p.team)}"><header>${castBadge(p.team,32)}<b>${esc(tshort(p.team))}</b></header>
    <section>${avImg(p)}<div><b>#${p.no} ${esc(p.name)}</b><small>${esc(POSS[pos]||pos)} · ${esc(p.th)}투 ${esc(p.bt)}타</small></div></section>
    <p>${esc(summary)}</p><form method="dialog"><button class="btn" autofocus>닫기</button></form></div>`;
  card.onkeydown=e=>e.stopPropagation();
  card.onclose=()=>{card.remove();if(resume&&UI.cast===c&&!c.play&&c.k<g.pbp.length)A.castPlay();};
  el.append(card);
  card.showModal();
}
