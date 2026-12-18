/* One office per overseas club. Domestic IDs remain strictly domestic. Like the
   school director job, G.unemp delegates all domestic business to the existing
   AI. G.ovgm.job identifies the sole overseas appointment of the current GM. */
/* Owner 12-18: overseas GM mode lacks the domestic departments (coaches, medical team...). Until it runs like a domestic
   club with only the rules differing, no user path may start or move into an overseas job: the new-game pick, the
   in-game join button and the recruitment offers. Saves already in an overseas job keep it and play on. ovgmTake stays
   the engine primitive (world tests use it); turn this back on when the shared GM mode is complete. */
let ABROAD_START_ON=false;
const ovgmOpenWhy=()=>ABROAD_START_ON?'':'해외 구단 단장 취임은 아직 열려 있지 않습니다.';
const OVGM_POLICY={win:'즉시 전력',balanced:'균형 운영',youth:'유망주 육성'};
const OVGM_GOAL={post:'포스트시즌 진출',even:'승률 5할',grow:'승률 4할 5푼',promote:'상위 구단 승격 1명'};
const ovgmValid=(lg,c)=>ovgmLeague(lg)&&Number.isInteger(c)&&!!OVL_C[lg][c];
const ovgmJob=()=>G?.unemp&&G.ovgm?.job?.who===legMeK()?G.ovgm.job:null;
const ovgmOwn=(lg,c)=>{const j=ovgmJob();return !!j&&j.lg===lg&&j.c===c;};
const ovgmFirstYear=lg=>G.ovl?.[lg]?.h?.some(h=>h.y===G.year)||G.ovl?.[lg]?.cur?.y===G.year&&G.ovl[lg].cur.gm?.ps?.ch!=null||G.winS?.y===G.year+1?G.year+1:G.year;
const ovgmSlot=(lg,c)=>G?.ovgm?.clubs?.[lg]?.[c];
function ovgmTarget(lg,c,y){
  const L=G.ovl?.[lg],gm=L?.cur?.gm;
  const prior=L?.cur?.y===y-1&&G.day>=ovgWin(y-1)[1];
  const h=L?.h?.find(s=>s.y===y-1)||(prior?{w:gm?.W||L.cur.w,t:gm?.T,po:gm?.ps?.po}:null);
  if(lg==='AAA')return 'promote';
  if(!h?.w)return 'even';
  const pct=h.w[c]/Math.max(1,OVL_G[lg]-(h.t?.[c]||0));
  return h.po?.includes(c)||pct>=.54?'post':pct<.45?'grow':'even';
}
function ovgmTerms(lg,c,y){
  const base={MLB:1320,AAA:156,NPB:384,CPBL:144}[lg];
  const goal=ovgmTarget(lg,c,y);
  const sal=12*Math.round(base*(goal==='post'?1.2:goal==='grow'?.9:1)/12);
  return {goal,sal,end:y+2};
}
function ovgmHire(lg,c,y,serial=0){
  const id=[lg,c,y,serial].join('-');
  const hash=k=>rngHash('overseas-gm',G.startY,G.teams?.[0]?.scoutSd,id,k);
  const nats=OVS_STF_NAT[lg],nat=nats[hash('country')%nats.length],names=fnAll(nat);
  const first=names.f[hash('first')%names.f.length],last=names.l[hash('last')%names.l.length];
  const n=FN[nat].rev?last+' '+first:first+' '+last;
  const terms=ovgmTerms(lg,c,y),policy=['win','balanced','youth'][hash('style')%3];
  return {id,n,by:y-39-hash('age')%20,sy:y,serial,...terms,end:y+1+hash('term')%3,
    style:policy,policy,trust:55,promoted:0,log:[]};
}
/* A preview before the first tick is identical to the first hire. Looking at
   staff, a roster, or a past season cannot initialize a save. */
function ovgmOffice(lg,c,y=G.year){
  if(!ovgmValid(lg,c))return null;
  if(y<G.year)return G.ovl?.[lg]?.h?.find(h=>h.y===y)?.board?.[c]||null;
  return ovgmSlot(lg,c)||ovgmHire(lg,c,ovgmFirstYear(lg));
}
function ovgmCopyClub(old,next){
  for(const k of ['streak','taxYear','taxPaid','budget','budgetYear','deal','partners','crew','fees'])if(old[k]!=null)next[k]=old[k];
}
function ovgmLog(o,text){
  o.log.unshift({d:G.day,t:text});
  if(o.log.length>12)o.log.length=12;
}
function ovgmInit(){
  if(!ovgmLive()||!G.ovr||!G.wps||!G.ovl)return null;
  if(G.ovgm?.v===1)return G.ovgm;
  const clubs={};
  for(const lg of OVGM_LEAGUES){
    const year=ovgmFirstYear(lg);
    clubs[lg]=OVL_C[lg].map((_,c)=>{
      const o=ovgmHire(lg,c,year);
      ovgmLog(o,o.n+' 단장 선임 · '+OVGM_GOAL[o.goal]);
      return o;
    });
  }
  return G.ovgm={v:1,clubs};
}
function ovgmReason(lg,c,invited=false){
  if(!ovgmLive()||!ovgmValid(lg,c)||!G.ovl?.[lg]||!G.ovr||!G.wps)return '취임할 수 있는 해외 구단이 아닙니다.';
  if(G.gameOver||G.demoEnd||gmRetired())return '종료된 경력입니다.';
  if(G.fdWait||G.fd&&!G.fd.done)return '창단 드래프트를 먼저 마쳐 주세요.';
  if(G.live||G.matchAwait)return '진행 중인 경기를 마쳐 주세요.';
  if(G.hsDir)return '고교 운영 이사직을 먼저 내려놓아 주세요.';
  if(ovgmOwn(lg,c))return '이미 맡고 있는 구단입니다.';
  if(expGmCanCancel())return '창단 구단 부임 약속을 먼저 정리해 주세요.';
  return invited?'':ovcTransferRule(lg);
}
function ovgmNote(lg,c,title,body,important=false){
  return withRng(rngHash('overseas-mail',lg,c,G.day,title),()=>mail(ovlNm(lg,c),title,body,{kind:'경력',imp:important,acts:[{l:'해외 단장실',a:'ovgmOpen',v:lg+':'+c}]}));
}
function ovgmCloseNote(id,label,body){
  if(!id)return;
  const m=mailById(id);
  if(m){m.read=true;m.imp=false;m.acts=[];m.closed={label,text:body};}
  G.stops=(G.stops||[]).filter(x=>x.id!==id);
}
// A midseason hire inherits the table, not the previous GM's record. Keep
// a single baseline for that first season, and fold in later years at review.
function ovgmRecordPlus(j,y,w,l,t,po,champ,met){
  const start=j.start?.y===y?j.start:null;
  const r={seasons:0,w:0,l:0,t:0,po:0,titles:0,met:0,...j.record};
  r.seasons++;
  r.w+=Math.max(0,w-(start?.w||0));
  r.l+=Math.max(0,l-(start?.l||0));
  r.t+=Math.max(0,t-(start?.t||0));
  if(po&&!start?.post)r.po++;
  if(champ)r.titles++;
  if(met)r.met++;
  return r;
}
function ovgmTenure(j){
  if(j!==G.ovgm?.job)return j.record;
  const {lg,c}=j,cur=G.ovl[lg].cur,gm=cur?.gm;
  if(!gm?.rules||gm.board||j.reviewed>=cur.y)return j.record;
  const start=j.start?.y===cur.y?j.start:null;
  const advanced=ovgmGP(gm,c)>(start?start.w+start.l+start.t:0);
  const po=gm.ps?.po.includes(c)&&!start?.post;
  return advanced||po?ovgmRecordPlus(j,cur.y,gm.W[c],gm.Lo[c],gm.T[c],po):j.record;
}
function ovgmLeave(reason='사임'){
  const state=G?.ovgm,j=state?.job;
  if(!j)return '맡은 해외 구단이 없습니다.';
  const {lg,c}=j,o=ovgmSlot(lg,c),pending=ovgmDraftDue();
  const past=state.history=state.history||[];
  const record=ovgmTenure(j);if(record)j.record=record;
  past.unshift({...j,n:o.n,until:G.day,reason});if(past.length>20)past.length=20;
  if(o.incoming)ovgmEndTradeOffer(o,'인계 완료','단장 교체로 제안을 종료했습니다.');
  if(state.offer&&reason!=='이직')ovcClose('직책이 변경되어 제의를 종료했습니다.');
  delete state.job;
  const next=ovgmHire(lg,c,ovgmFirstYear(lg),o.serial+1);
  next.log=o.log;next.promoted=o.promoted;ovgmCopyClub(o,next);
  ovgmLog(next,o.n+' 단장 '+reason+' · 후임 '+next.n+' 선임');
  state.clubs[lg][c]=next;
  if(pending)ovgmDraftRun(pending,null,true);
  if(G.unemp)Object.assign(G.unemp,{y:G.year,since:G.day,msg:ovlNm(lg,c)+' 단장직을 마쳤습니다.',k:'overseas'});
  if(['사임','경질','계약 만료'].includes(reason))withRng(rngHash('ovgm-unmute',G.day,j.who),()=>jobUnmute());
  ovgmInvalidate();
  return '';
}
function ovgmTake(lg,c,offer=null){
  if(offer&&(offer!==ovcCurrent(offer.id)||offer.lg!==lg||offer.c!==c))return '현재 제의 조건을 확인해 주세요.';
  const why=ovgmReason(lg,c,!!offer);if(why)return why;
  const prior=ovcTotals(),arrival=prior.years?prior.local[lg]:prior.rep;
  const y=ovgmFirstYear(lg),terms=offer?{end:offer.end,sal:offer.sal,goal:offer.goal}:ovgmTerms(lg,c,y);
  let departed='';
  if(!G.unemp){
    const err=withRng(rngHash('overseas-handoff',G.year,G.day,G.user,lg,c),()=>resignGM(true));
    if(err)return err;
    departed=G.unemp.msg+'\n\n';
  }else if(G.ovgm?.job)ovgmLeave('이직');
  if(G.day<=ovgWin()[0])ovgmPrepare();
  const state=ovgmInit(),old=state.clubs[lg][c],who=legMeK();
  const o=state.clubs[lg][c]={...terms,id:who,n:meName()||'나',by:G.year-(meAge()||40),sy:y,serial:old.serial+1,
    user:1,style:'balanced',policy:'balanced',trust:55,promoted:0,log:old.log};
  ovgmCopyClub(old,o);
  if(ovgmRosterMode('MLB')){r40Init();r40Trim();}
  ovgmBudgetYear(lg,c,o,ovgmCompact());
  if(state.offer)ovcClose(offer?'단장직 제의를 수락했습니다.':'해외 구단에 직접 취임했습니다.');
  state.job={lg,c,who,day:G.day,earn:0};
  ovcEnter(state.job,arrival);
  if(offer)state.job.invited=offer.rep;
  const gm=G.ovl[lg].cur?.gm;
  if(ovgmSeason(lg)&&!gm.board&&ovgmGP(gm,c)>0)
    state.job.start={y:G.year,w:gm.W[c],l:gm.Lo[c],t:gm.T[c],post:!!gm.ps};
  ovgmLog(o,old.n+' 후임으로 '+o.n+' 단장 취임');
  ovgmInvalidate();
  ovgmNote(lg,c,ovlNm(lg,c)+' 단장으로 취임했습니다',
    departed+o.end+'년까지 구단을 맡습니다. 구단주 목표는 '+OVGM_GOAL[o.goal]+'입니다. 홈에서 선수단 운영 방침과 인사를 결정할 수 있습니다.');
  return '';
}
function ovgmPay(){
  const j=ovgmJob();if(!j)return;
  const o=ovgmSlot(j.lg,j.c),date=dobj(G.day),key=date.y*12+date.m;
  if(date.d!==1||date.y>o.end||G.ovgm.paid===key)return;
  const amt=Math.round(o.sal/12);
  G.ovgm.paid=key;j.earn+=amt;personalSalary(amt,ovlNm(j.lg,j.c)+' 단장 월급');
}
function ovgmInvalidate(){
  R40_ACT=null;R40_PLAN=null;_ovgC={k:''};
  if(G.ovr)delete G.ovr.lineups;
}
function ovgmPolicy(lg,c,policy,ai=false){
  if(!ovgmValid(lg,c)||!Object.hasOwn(OVGM_POLICY,policy))return '운영 방침을 확인해 주세요.';
  const o=ovgmSlot(lg,c);
  if(!o||!!o.user===ai||!ai&&!ovgmOwn(lg,c))return '맡은 구단에서만 정할 수 있습니다.';
  if(o.policy!==policy){
    o.policy=policy;ovgmLog(o,'운영 방침 변경 · '+OVGM_POLICY[policy]);
    ovgmInvalidate();
  }
  return '';
}
/* The evaluation uses the GM in office when the season ended. Replacements
   take over the winter and cannot be credited with the previous title. */
function ovgmReview(lg,h){
  if(!ovgmLive()||!ovgmLeague(lg)||!G.ovgm||h.board)return;
  const offices=G.ovgm.clubs[lg];
  h.board=offices.map((o,c)=>{
    const w=h.w[c],t=h.t?.[c]||0,l=OVL_G[lg]-w-t,pct=w/Math.max(1,w+l);
    const po=h.po.includes(c),champ=h.ch===c,goal=o.goal;
    const met=goal==='post'?po:goal==='promote'?o.promoted>0:pct>=(goal==='grow'?.45:.5);
    const trust=clamp(o.trust+(met?9:-12)+(champ?18:po?6:pct<.42?-7:0),0,100);
    const renew=trust>=45,done=h.y>=o.end;
    const change=trust<22||done&&!renew,decision=change?(done?'계약 만료':'경질'):done?'재계약':'유임';
    const fin=ovgmFinance(lg,c);
    if(lg==='MLB'){o.streak=fin.tax>0?(o.streak||0)+1:0;o.taxYear=h.y;o.taxPaid=fin.tax;}
    const summary={pay:fin.pay,tax:fin.tax,n:o.n,id:o.id,sy:o.sy,by:o.by,policy:o.policy,trust,goal,met,promoted:o.promoted,decision};
    const staff=Object.entries(ovgmStaff(lg,c)).filter(([r,p])=>p.fo||o.crew?.[r]);
    if(staff.length)summary.staff=Object.fromEntries(staff);
    const text=h.y+'년 '+w+'승 '+l+'패'+(t?' '+t+'무':'')+' · '+OVGM_GOAL[goal]+(met?' 달성':' 미달')+' · '+decision;
    ovgmLog(o,text);
    if(o.user&&ovgmOwn(lg,c)){
      const j=ovgmJob();
      ovcRecordYear(j,h.y,champ,h);
      j.record=ovgmRecordPlus(j,h.y,w,l,t,po,champ,met);
      j.reviewed=h.y;
      const prior=gmFame();
      if(ovcCreditYear(j,h.y))gmFameAdd(champ?80:met?20:-20);
      ovcRep(prior,h.y,champ?'우승':met?'구단주 목표 달성':'구단주 목표 미달');
      ovgmNote(lg,c,'시즌 평가 · '+decision,text+(change?' · 후임 단장이 구단을 이어받습니다.':done?' · '+(h.y+3)+'년까지 계약을 연장합니다.':''),true);
    }
    if(change){
      if(o.user&&ovgmOwn(lg,c)){o.promoted=0;ovgmLeave(decision);}
      else{
        const next=ovgmHire(lg,c,h.y+1,o.serial+1);next.log=o.log;ovgmCopyClub(o,next);
        ovgmLog(next,o.n+' 후임으로 '+next.n+' 단장 선임');offices[c]=next;
      }
    }else{
      o.trust=trust;o.promoted=0;delete o.focus;delete o.reserve;
      if(done)o.end=h.y+3;
      o.goal=ovgmTarget(lg,c,h.y+1);
    }
    return summary;
  });
}

function ovgmBegin(lg,c){
  if(ovgmOpenWhy())return ovgmOpenWhy();
  if(!G.unemp||G.unemp.k!=='overseas'||G.ovgm?.job||!G.gmP||!ovgmValid(lg,c))return '해외 구단 선택을 다시 확인해 주세요.';
  withRng(rngHash('ovgm-start',G.year),()=>{ovlInit();wpsMigrate();ovsWorldStart();});
  const reason=ovgmTake(lg,c);
  if(reason)return reason;
  const o=ovgmSlot(lg,c);
  o.trust+=GM_BGX[G.gmP.bg]?.trust||0;
  G.gmP.bgDone=true;
  return '';
}
