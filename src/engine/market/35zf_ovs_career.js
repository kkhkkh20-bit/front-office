/* Only GM positions. Reputation belongs to the person, not a team.
   Invitations use the original career score and the same appointment
   path as direct entry. Both a pending offer and its reply survive saves. */
const OVC_STEPS=[
  {min:950,source:'KBO',world:850,years:30,titles:8,chance:5,lg:'NPB',label:'일본'},
  {min:970,source:'NPB',world:950,years:38,titles:13,chance:3,lg:'AAA',label:'트리플A'},
  {min:990,source:'NPB',world:970,years:38,titles:13,chance:1,lg:'MLB',label:'미국 1부'}
];
const ovcRank=lg=>OVC_STEPS.find(s=>s.lg===lg)?.min||0;
function ovcRep(before,y,reason){
  if(!G?.ovgm||!G.gmP||!ovgmLive())return;
  G.ovgm.evaluation={who:legMeK(),lg:ovgmJob()?.lg||'KBO',before,after:gmFame(),y,reason};
}
// Korea's international standing follows actual results. Keep the national
// ledger independent from the user's or a particular club's trophy count.
const OVC_HOME={standing:650,support:120,years:12};
const OVC_JAPAN={seasons:8,titles:5,prestige:800,span:10};
function ovcStanding(){
  const base=FAME.lgp.KBO;
  const begin=Math.max(G.startY||2026,G.year-OVC_HOME.years+1);
  const recent=y=>y>=begin&&y<=G.year;
  let medals=0,abroad=0,att=0,cap=0;
  const events=new Set(),years=new Set();
  for(const t of G.ntArc||[]){
    const id=t.y+':'+t.k;
    if(!recent(t.y)||events.has(id)||!['ag','oly','wbc','p12'].includes(t.k))continue;
    const rank=t.rank?.KR||t.lv;
    medals+=([0,18,12,8][rank]||0)*(t.k==='ag'?.5:1);
    events.add(id);
  }
  // Count a player's season once even when the contract or team changed.
  const credits=new Map();
  for(const a of G.abroad||[]){
    if(a.foreign||a.id==null)continue;
    for(const row of a.lines||[])for(const l of ovsParts(row)){
      if(!recent(row.y)||!(l.pa>=200||l.outs>=120||l.g>=50))continue;
      const lg=fameLgKey(l.lvl||l.l||a.lg),key=a.id+':'+row.y;
      const value=lg==='MLB'?4:lg==='NPB'?2:0;
      if(value)credits.set(key,Math.max(credits.get(key)||0,value));
    }
  }
  for(const n of credits.values())abroad+=n;
  for(const h of G.history||[]){
    if(!recent(h.y)||years.has(h.y)||!h.fanSeason)continue;
    for(const a of Object.values(h.fanSeason)){
      if(!(a?.cap>0)||!Number.isFinite(a.att))continue;
      att+=a.att;cap+=a.cap;
    }
    years.add(h.y);
  }
  const fans=cap?clamp(Math.round((att/cap-.5)*50),0,20):0;
  medals=Math.min(70,medals);abroad=Math.min(40,abroad);
  return {base,medals,abroad,fans,score:base+medals+abroad+fans};
}
// Daily read cache for the many player cards. A restored game, a tournament,
// the end of a season or a transfer invalidates the snapshot.
let OVC_STANDING=null;
function ovcLeagueScore(){
  if(!G||WORLD_BUILD)return FAME.lgp.KBO;
  const key=[G.year,G.day,G.ntArc?.length,G.ntArc?.at(-1)?.y,G.history?.length,G.abroad?.length].join(':');
  if(OVC_STANDING?.world!==G||OVC_STANDING.key!==key)
    OVC_STANDING={world:G,key,score:ovcStanding().score};
  return OVC_STANDING.score;
}
function ovcSupport(tid,y){
  const t=team(tid);
  return {club:finClubId(tid,y),support:Math.round((t?.pop||0)*100),clubName:tshort(tid)};
}
// Group by the franchise at the time of the title. A different founding
// club reusing a slot cannot inherit the previous franchise's wins.
function ovcHome(){
  const years=new Set(),clubs=new Map();
  let titles=0;
  for(const s of G.myC?.seas||[]){
    if(s.part||s.y>G.year||!Number.isInteger(s.y)||years.has(s.y))continue;
    years.add(s.y);
    if(s.ch!==1)continue;
    titles++;
    if(s.tid==null)continue;
    const id=s.club??finClubId(s.tid,s.y);
    const existing=id===finClubId(s.tid,G.year)&&G.teams?.[s.tid];
    const info=clubs.get(id)||{tid:s.tid,name:s.clubName||(existing?tshort(s.tid):'이전 구단'),titles:0,support:0};
    info.titles++;
    info.support=Math.max(info.support,s.support??(existing?Math.round(existing.pop*100):0));
    clubs.set(id,info);
  }
  const qualified=t=>t.titles>=OVC_STEPS[0].titles&&t.support>=OVC_HOME.support;
  const club=[...clubs.values()].sort((a,b)=>Number(qualified(b))-Number(qualified(a))||b.titles-a.titles||b.support-a.support)[0];
  return {years,club,titles};
}
// Keep credited seasons after resignation or dismissal. Old games only
// recorded totals by job, so use those when no personal ledger exists.
function ovcExperience(who){
  const state=G.ovgm,prior=state?.service?.who===who?state.service:null;
  if(prior?.local)return prior;
  const seasons={...prior?.seasons},japan={},served={},local={};
  for(const j of [state?.job,...(state?.history||[])]){
    if(!j?.reviewed||!j.record||j.who!==who)continue;
    served[j.lg]=1;
    const n=Math.min(j.record.seasons,j.reviewed-dobj(j.day).y+1);
    for(let i=0;i<n;i++){
      const y=j.reviewed-i;
      if(!ovcCreditYear(j,y))continue;
      const archive=G.ovl?.[j.lg]?.h?.find(h=>h.y===y);
      const win=archive?Number(archive.ch===j.c):Number(i<j.record.titles);
      seasons[y]=Math.max(seasons[y]||0,win);
      if(j.lg==='NPB'&&!japan[y]){
        // Old aggregate trophies cannot certify an unrecorded elite club.
        japan[y]={c:j.c,win:archive?win:0,prestige:archive?ovClubFame('NPB',j.c,archive):0};
      }
    }
    local[j.lg]??=state.job===j?gmHomeFame():clamp(500+60*j.record.titles+20*(j.record.met||0),0,FAME_MAX);
  }
  return {who,seasons,japan,served,local};
}
function ovcCreditYear(j,y){
  if(j.start?.y!==y)return true;
  const start=j.start;
  return !start.post&&((start.w||0)+(start.l||0)+(start.t||0))*2<OVL_G[j.lg];
}
function ovcRecordYear(j,y,champ,h){
  const service=ovcExperience(j.who);
  if(ovcCreditYear(j,y)){
    service.served[j.lg]=1;
    const {seasons,japan}=service;
    seasons[y]=Math.max(seasons[y]||0,Number(champ));
    if(j.lg==='NPB'&&!japan[y])japan[y]={c:j.c,win:Number(champ),prestige:ovClubFame('NPB',j.c,h)};
  }
  G.ovgm.service=service;
}
function ovcJapanReady(r){
  return r?.years>=OVC_JAPAN.seasons&&r.titles>=OVC_JAPAN.titles&&r.prestige>=OVC_JAPAN.prestige;
}
// An established record survives a subsequent move or a weaker replacement
// GM. Require a single franchise, with all three marks in the same window.
function ovcJapan(japan){
  const rows=Object.entries(japan).map(([y,r])=>({y:+y,...r})).sort((a,b)=>a.y-b.y);
  let best=null;
  const group=new Map();
  for(const r of rows){
    if(!Number.isInteger(r.c))continue;
    const window=group.get(r.c)||[];
    while(window.length&&window[0].y<=r.y-OVC_JAPAN.span)window.shift();
    window.push(r);group.set(r.c,window);
    const q={c:r.c,years:window.length,titles:sum(window.map(x=>x.win)),prestige:r.prestige,y:r.y};
    if(!best||Number(ovcJapanReady(q))>Number(ovcJapanReady(best))||
      ovcJapanReady(q)===ovcJapanReady(best)&&(q.titles>best.titles||q.titles===best.titles&&
        (q.years>best.years||q.years===best.years&&q.prestige>best.prestige)))best=q;
  }
  return best;
}
// The global scale has one fixed definition across the five competitions.
// Unworked leagues use recognition from abroad, never another local score.
const OVC_LABEL={KBO:'한국',MLB:'미국 1부',AAA:'트리플A',NPB:'일본',CPBL:'대만'};
const OVC_REACH={NPB:.60,MLB:.35,AAA:.45,CPBL:.65};
function ovcTotals(){
  const s=ovcExperience(legMeK()),home=ovcHome(),years=new Set(home.years);
  let titles=home.titles;
  for(const [y,champ] of Object.entries(s.seasons)){
    if(years.has(+y))continue;
    years.add(+y);titles+=champ;
  }
  const standing=ovcStanding(),club=ovcJapan(s.japan);
  const local={KBO:gmHomeFame(),...s.local};
  const level=Math.max(standing.score,...Object.keys(s.served).map(lgFame));
  const breakdown={local:Math.round(Math.max(...Object.values(local))*.5),
    career:Math.min(150,years.size*5),titles:Math.min(200,titles*20),league:Math.round(level/10),
    legacy:ovcJapanReady(club)?50:0};
  const world=Math.min(FAME_MAX,sum(Object.values(breakdown)));
  for(const lg of OVGM_LEAGUES)local[lg]??=Math.round(OVC_REACH[lg]*world);
  return {years:years.size,titles,rep:gmFame(),local,world,breakdown,rank:ovcRank(ovgmJob()?.lg),
    domestic:home.years.size,club:home.club,standing,japanClub:club,
    japan:Object.keys(s.japan).length,japanTitles:sum(Object.values(s.japan).map(r=>r.win))};
}
function ovcEnter(j,arrival){
  const s=ovcExperience(j.who);
  s.local[j.lg]??=arrival;
  G.ovgm.service=s;
}
function ovcMeets(s,t){
  if(!(t.local?.[s.source]>=s.min&&t.world>=s.world&&t.years>=s.years&&t.titles>=s.titles&&s.min>t.rank))return false;
  if(s.lg==='NPB')return t.domestic>=s.years&&t.standing?.score>=OVC_HOME.standing&&
    t.club?.titles>=s.titles&&t.club?.support>=OVC_HOME.support;
  return ovcJapanReady(t.japanClub);
}
// Free initial selection. Once established, a first appointment in a
// higher league needs a real invitation. Lower leagues stay accessible.
function ovcTransferRule(lg){
  const level=ovcRank(lg);
  if(!level)return '';
  const who=legMeK(),service=ovcExperience(who);
  const leagues=[ovgmJob()?.lg,...Object.keys(service.served)];
  if(leagues.some(k=>ovcRank(k)>=level))return '';
  if(!G.myC?.seas?.some(s=>!s.part)&&!Object.keys(service.seasons).length)return '';
  return (lg==='NPB'?'일본 구단의 단장 제의가 필요합니다.':'일본에서 성과를 낸 뒤 미국 구단의 단장 제의를 받아야 합니다.')+' 단장 프로필의 내 명성에서 조건을 확인하세요.';
}
// Mutually exclusive annual probabilities. A deterministic draw is shared
// across all days and save reloads, including a change of employers.
function ovcRecruitment(t,roll){
  for(const s of OVC_STEPS){
    if(roll<s.chance)return ovcMeets(s,t)?s:null;
    roll-=s.chance;
  }
  return null;
}
const ovcDraw=()=>100*r40H('ovc-annual',G.ovgm.offerSeed,legMeK(),G.year);
function ovcClose(text){
  const offer=G.ovgm?.offer;
  if(!offer)return;
  ovgmCloseNote(offer.mid,'단장 제의 종료',text);
  delete G.ovgm.offer;
}
function ovcFrom(){
  const j=ovgmJob();
  return j?[j.lg,j.c,j.day].join('-'):G.unemp?'free':'domestic-'+G.user;
}
// Never let a stale inbox action sign a new invitation from the same club.
function ovcCurrent(id){
  const q=G?.ovgm?.offer;
  return q&&q.id===id&&G.day<q.exp&&q.who===legMeK()&&q.from===ovcFrom()&&
    !G.gameOver&&!G.demoEnd&&!G.hsDir&&!gmRetired()&&ovgmValid(q.lg,q.c)&&
    q.min===ovcRank(q.lg)&&q.min>0&&q.owner===ovgmSlot(q.lg,q.c)?.id?q:null;
}
function ovcTick(){
  const state=G.ovgm;
  if(!state||!ovgmLive())return;
  state.offerSeed??=rngHash('ovc-source',G.startY,G.year,(G.wps?.L||[]).slice(0,6).map(p=>p.n).join('|'));
  const prev=state.offer;
  if(prev&&!ovcCurrent(prev.id))ovcClose(G.day>=prev.exp?'답변 기한이 지났습니다.':'소속 또는 계약 조건이 달라졌습니다.');
  if(!ABROAD_START_ON){ovcClose('해외 구단 단장직 제의가 중단되었습니다.');return;} /* 12-18: no overseas offers while the flag is off */
  if(!G.gmP||G.hsDir||G.gameOver||G.demoEnd||gmRetired()||jobMuted()||expGmCanCancel())return;
  // Skip all off-window processing. No new chance after rejecting a job.
  const date=dobj(G.day);
  if(date.y!==G.year||date.m<11||date.m===11&&date.d<7||date.m===12&&date.d>15)return;
  const who=legMeK(),last=state.recruit;
  if(last?.who===who&&last.y===G.year)return;
  if((G.myC?.seas?.length||0)+Object.keys(state.service?.seasons||{}).length<30&&!(state.history?.length||state.job?.record))return;
  const totals=ovcTotals(),s=ovcRecruitment(totals,ovcDraw());
  if(!s)return;
  const {lg,min}=s,y=ovgmFirstYear(lg),clubs=state.clubs[lg];
  const order=clubs.map((o,c)=>({c,score:(o.trust<45?0:1)+r40H('international-career',who,G.year,min,c)}))
    .sort((a,b)=>a.score-b.score||a.c-b.c);
  for(const {c} of order){
    if(clubs[c].user||ovgmReason(lg,c,true))continue;
    const id=[who,G.year,min,c,G.day].join('-'),exp=G.day+14;
    const q=state.offer={id,lg,c,min,who,exp,from:ovcFrom(),owner:clubs[c].id,rep:totals.local[s.source],world:totals.world,years:totals.years,titles:totals.titles,...ovgmTerms(lg,c,y)};
    state.recruit={who,y:G.year,min};
    const name=ovlNm(lg,c),title=s.label+' · '+name+' 단장직 제의';
    const evidence=lg==='NPB'?totals.club.name+'에서 우승 '+totals.club.titles+'회를 이끈 경력과 한국 야구의 위상 '+totals.standing.score+'점':ovlNm('NPB',totals.japanClub.c)+'에서 '+totals.japanClub.years+'시즌 동안 우승 '+totals.japanClub.titles+'회를 이끈 성과';
    const body='제의 배경 · '+evidence+'\n통산 '+q.years+'시즌 · 우승 '+q.titles+'회 · '+OVC_LABEL[s.source]+' 명성 '+q.rep+'점 · 글로벌 명성 '+q.world+'점. '+q.end+'년까지 연봉 '+money(q.sal)+' 조건입니다. 구단주 목표는 '+OVGM_GOAL[q.goal]+'입니다. '+dstr(exp-1)+'까지 답변해 주세요.';
    const m=withRng(rngHash('ovc-mail',id),()=>mail(name,title,body,{kind:'경력',imp:true,
      acts:[{l:'계약 검토',a:'ovcYes',v:id},{l:'거절',a:'ovcNo',v:id}]}));
    q.mid=m?.id;
    return;
  }
}
function ovcAnswer(id,yes){
  const q=ovcCurrent(id);
  if(!q)return '이미 끝났거나 조건이 달라진 제의입니다.';
  if(!yes){ovcClose('단장직 제의를 거절했습니다.');return '';}
  return ovgmOpenWhy()||ovgmTake(q.lg,q.c,q);
}
