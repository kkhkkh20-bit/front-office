/* ===== 12-18 league parity, stage 1: one club interface for every league (plan: docs/claude/LEAGUE-PARITY-PLAN.md) =====
   leagueRules(lg): the regulation numbers of a league as one plain object (same keys for every league; null = the league has no such rule).
     'kr' = the domestic first-team league (numbers from ruleset()), 'MLB','AAA','NPB','CPBL' = the four overseas leagues a GM can run, 'hs' = high school.
   clubDepts(lg,id): the departments of any club in the domestic shape (manager, coach seats keyed like CROLE, medical md/at like G.medSt,
     front office ops/dev/pr/mkt/intl like G.frt, scouts and analysts like G.scouts/G.analysts).
     Domestic clubs return their stored people. Overseas and school clubs map their existing staff (35x crews, 13t assistants) and derive the
     remaining seats from hashes of league/club/seat/era (ovsNative): nothing is stored, no main R(), no withRng, nothing changes while reading.
     Seat lists per league come from leagueRules(lg).staff, which also caps how many derived people a club can have.
   Old saves need no migration: nothing new is stored, so a loaded save reads the same structure. Stored overseas contracts (35x crew) keep
     their shape; their ability map is derived from id/skill/grow on read. It is not stored because the season review copies hired crews into
     its archive (35r summary.staff, kept OVL_KEEP seasons): storing it would grow every save. Stage 2+ stores it only once it can change. */
const CLUB_PAR_V=1;
const CLUB_PAR_LGS=['kr','MLB','AAA','NPB','CPBL','hs'];
/* overseas crew role (35x OVGM_ROLES) -> domestic coach seat (24 CROLE). mgr is the manager, sc the first scout. */
const CLUB_PAR_MAP={hc:'hc',pc:'pc',bp:'bp',bc:'bc',dc:'dc',cc:'cc',rc:'rc',dev:'fm'};
/* school assistants (13t HSO_ROLES) -> domestic coach seat */
const CLUB_PAR_HS={p:'pc',b:'bc',d:'dc'};
const CLUB_PAR_MED=['md','at'];
const CLUB_PAR_STAFF={
  kr:null, /* the domestic league uses every seat it stores (CKEYS, MEDKEYS, FRT_K) */
  MLB:{coach:['hc','pc','bp','bc','ab','cc','rc','r1','dc','cn','tc','ap','ic','oc','fm'],med:CLUB_PAR_MED,front:['ops','dev','pr','mkt','intl'],scouts:4,analysts:6},
  AAA:{coach:['hc','pc','bp','bc','dc','cc','rc','fm'],med:CLUB_PAR_MED,front:['ops'],scouts:0,analysts:1},
  NPB:{coach:null,med:CLUB_PAR_MED,front:['ops','dev','pr','mkt','intl'],scouts:3,analysts:3}, /* null = all domestic seats: first team, farm and third squad */
  CPBL:{coach:['hc','pc','bp','bc','dc','cc','rc','fm','cn','fp','fb'],med:CLUB_PAR_MED,front:['ops','pr','mkt','intl'],scouts:2,analysts:1},
  hs:{coach:['pc','bc','dc'],med:[],front:[],scouts:0,analysts:0}
};
const clubParLeague=lg=>CLUB_PAR_LGS.includes(lg);
function clubParSeats(lg){
  const S=CLUB_PAR_STAFF[lg];
  if(!S)return {coach:CKEYS.slice(),med:MEDKEYS.slice(),front:FRT_K.slice(),scouts:null,analysts:ANA_MAX};
  return {coach:(S.coach||CKEYS).slice(),med:S.med.slice(),front:S.front.slice(),scouts:S.scouts,analysts:S.analysts};
}
/* League regulation numbers. Money: 'krw1m' (1M KRW) for the domestic league and schools, 'usd10k' (10k USD) abroad. */
function leagueRules(lg,y){
  if(!clubParLeague(lg))return null;
  y=y??(typeof G!=='undefined'&&G?G.year:2026);
  const base={id:lg,v:CLUB_PAR_V,unit:'usd10k',games:null,school:null,staff:clubParSeats(lg),
    roster:{org:null,registered:null,active:null,activeLate:null,pitch:null,rotation:null,dev:null},
    foreign:{registered:null,active:null,oneSide:null,asia:null,native:null,exempt:null},
    draft:{rounds:null,order:null,lottery:null,date:null,shared:null},
    fa:{svc:null,svcCollege:null,intl:null,arb:null,days:null},
    posting:{out:null,in:null},
    pay:{min:null,cap:null,tax:null,floor:null},
    game:{dh:null,tieAfter:null,runnerFrom:null,twoWay:null}, /* cafe 12-19 twoWay: a starter who also bats. 'out' loses the DH and leaves with the mound, 'stay' remains the DH (47_two_way twRuleOf) */
    move:{minStayP:null,minStayB:null,options:null,minors:[]},
    legend:{style:null,ys:null,note:null}};
  if(lg==='kr'){
    const R0=ruleset();
    return {...base,unit:'krw1m',games:144,
      roster:{org:R0.rosterMax,registered:R0.entryBase,active:R0.entryBase,activeLate:R0.entryBase+R0.entryExp,pitch:null,rotation:5,dev:R0.ysMax,min:R0.rosterMin},
      foreign:{registered:3,active:3,oneSide:null,asia:asiaMax(y),native:'대한민국',exempt:null,capNew:R0.fNewCapUsd,capTotal:R0.fTotalCapUsd},
      draft:{rounds:R0.draftRounds,order:'reverse',lottery:false,date:'9월',shared:false,pool:R0.draftPool},
      fa:{svc:R0.faSvc,svcCollege:R0.faSvcCollege,intl:null,arb:R0.arbSvc,days:null},
      posting:{out:true,in:false},
      pay:{min:minSalOf(y),cap:capOf(y),tax:null,floor:y>=R0.floorFromY?floorOf(y):null},
      game:{dh:'all',tieAfter:11,runnerFrom:null,twoWay:'out'},
      move:{minStayP:10,minStayB:10,options:null,minors:['퓨처스']},
      legend:{style:'kr',ys:LEG_YS,note:'구단 레전드는 FA 때 남을 가능성이 큼'}};
  }
  if(lg==='hs'){
    const T=typeof GM_TOURN!=='undefined'?GM_TOURN.map(t=>t[4]):[];
    return {...base,unit:'krw1m',
      roster:{...base.roster,registered:null,active:9},
      draft:{...base.draft,order:'drafted'},
      school:{grades:3,gradMonth:2,entryMonth:3,tournaments:T}};
  }
  const L=ovgmLimits(lg,dnum(y,5,1),y)||{};
  const out={...base,games:OVL_G[lg]??null,
    roster:{...base.roster,registered:L.registered??null,active:L.active??null,pitch:L.pitch??null,rotation:L.rotation??null},
    foreign:{...base.foreign,registered:L.imports??null,active:L.foreign??null,oneSide:L.oneSide??null,native:L.native??null},
    draft:{...base.draft,rounds:OVGM_DRAFT_ROUNDS[lg]??null}};
  if(lg==='MLB'){
    const sept=ovgmLimits(lg,dnum(y,9,2),y);
    out.roster={...out.roster,org:R40.max,activeLate:sept.active};
    out.draft={...out.draft,order:'reverse',lottery:6,date:'7월',shared:false};
    out.fa={svc:6,svcCollege:null,intl:null,arb:3,days:OVUS_YEAR};
    out.posting={out:false,in:true};
    out.pay={min:OVUS_MIN,cap:null,tax:24400,floor:null};
    out.game={dh:'all',tieAfter:null,runnerFrom:10,twoWay:'stay'};
    out.move={minStayP:15,minStayB:10,options:R40.opt,minors:['AAA']};
    out.legend={style:'us',ys:OVLEG.usYs,club:OVLEG.usClub,ntc:OVLEG.ntc,note:'10년·5년 권리나 거부 특약 선수는 트레이드를 거부할 수 있음'};
  }else if(lg==='AAA'){
    out.roster={...out.roster,org:R40.max};
    out.draft={...out.draft,order:'parent',shared:true,date:'7월'};
    out.game={dh:'all',tieAfter:null,runnerFrom:10,twoWay:'stay'};
    out.move={minStayP:15,minStayB:10,options:R40.opt,minors:[]};
  }else if(lg==='NPB'){
    out.roster={...out.roster,org:OVJP_ORG,activeLate:L.active??null};
    out.foreign={...out.foreign,exempt:8};
    out.draft={...out.draft,order:'reverse',lottery:1,date:'10월'};
    out.fa={svc:8,svcCollege:7,intl:9,arb:null,days:OVJP_YEAR};
    out.posting={out:true,in:true};
    out.game={dh:y>=2027?'all':'pacific',tieAfter:12,runnerFrom:null,twoWay:'out'};
    out.move={minStayP:10,minStayB:10,options:null,minors:['2군']};
    out.legend={style:'jp',ys:OVLEG.jpYs,trade:OVLEG.jpTrade,note:'직접 키운 주전급 스타는 거의 트레이드하지 않음'};
  }else if(lg==='CPBL'){
    out.draft={...out.draft,order:'reverse',lottery:false,date:'6월'};
    out.game={dh:'all',tieAfter:12,runnerFrom:null,twoWay:'out'};
  }
  return out;
}
/* ---- people in the domestic shape (all pure: hashes only) ---- */
const clubParU=(...a)=>rngHash('club-par1218',...a)/4294967296;
/* overseas/school coach record -> domestic coach. p: {id,n|nm,a|by,skill|sk,grow|dv,sal,end,ab?} */
function clubParCoach(role,p,y,extra){
  const age=p.a??(p.by!=null?y-p.by:null);
  const c={id:p.id,name:p.n??p.nm??p.name,age,role,sk:p.skill??p.sk??50,dv:p.grow??p.dv??50};
  c.ab=p.ab?{...p.ab}:{...cAb(c)};
  coachSync(c);
  c.sal=p.sal??null; c.yrs=p.end!=null?Math.max(0,p.end-y+1):null; c.car=p.car||null; c.clan=null;
  if(p.fo!=null)c.fo=p.fo;
  return Object.assign(c,extra||{});
}
/* names already used in the club being read (clubDepts sets it): a derived person whose hashed name repeats takes the next hashed name */
let CLUB_PAR_TAKEN=null;
function clubParKey(lg,c,seat,y){
  let n=ovsNative(lg,c,seat,y);
  if(CLUB_PAR_TAKEN){ for(let k=1;CLUB_PAR_TAKEN.has(n.n)&&k<8;k++)n={...n,n:ovsNative(lg,c,seat+'~'+k,y).n}; CLUB_PAR_TAKEN.add(n.n); }
  return {n,key:[lg,c,seat,n.sy].join(':')};
}
/* a derived coach for a seat the 35x crew does not have */
function clubParLocalCoach(lg,c,role,y){
  const {n,key}=clubParKey(lg,c,'cp-'+role,y), id='lp-'+key;
  const t=ovgmCoachTraits(lg,role,id);
  return clubParCoach(role,{id,n:n.n,a:n.a,skill:t.skill,grow:t.grow,sal:t.sal,end:n.sy+3},y,{lg,src:'derived'});
}
const clubParPay=(lg,dom)=>Math.max(1,Math.round((OVGM_STAFF_RATE[lg]||7)*dom/100));
function clubParMedPerson(lg,c,role,y){
  const {n,key}=clubParKey(lg,c,'md-'+role,y), m=mkMed(role,'par:'+key);
  return {...m,name:n.n,age:n.a,sal:clubParPay(lg,m.sal),yrs:Math.max(1,n.sy+3-y+1),lg,src:'derived'};
}
function clubParFrontPerson(lg,c,d,y){
  const {n,key}=clubParKey(lg,c,'fo-'+d,y), f=mkFrt('par:'+key);
  return {...f,name:n.n,age:Math.max(f.age,n.a),sal:clubParPay(lg,frtSalOf(frtAbOf(f,d),'h')),yrs:Math.max(1,n.sy+3-y+1),lg,src:'derived'};
}
const frtAbOf=(f,d)=>{ try{ return frtAb(f,d); }catch(e){ return f.apt||50; } };
function clubParScout(lg,c,i,y,p){
  const sk=p?.skill??(39+Math.floor(clubParU('sc',lg,c,i,y)*32));
  const {n,key}=p?{n:{n:p.n,a:p.a},key:''}:clubParKey(lg,c,'sc-'+i,y);
  return {id:p?.id??('lps-'+key),name:n.n,age:n.a,skill:clamp(1+Math.floor((sk-30)/10),1,5),region:null,role:'pro',since:-999,sal:p?.sal??clubParPay(lg,SCOUT_SAL[clamp(1+Math.floor((sk-30)/10),1,5)]),spec:null,car:'구단 스카우트',lg,src:p?'crew':'derived'};
}
function clubParAnalyst(lg,c,i,y){
  const {n,key}=clubParKey(lg,c,'an-'+i,y), sk=1+Math.floor(clubParU('an',key)*5), roles=Object.keys(AROLE);
  return {id:'lpa-'+key,name:n.n,age:Math.max(26,n.a-12),skill:sk,role:roles[i%roles.length],sal:clubParPay(lg,ANA_SAL[sk]),since:null,car:ANA_CAR[roles[i%roles.length]][0],lg,src:'derived'};
}
/* 35x manager -> domestic manager shape (G.mgr) */
function clubParManager(lg,p,y){
  const h=k=>clubParU('mgr',p.id,k), st=p.style||'balanced';
  const lean={small:st==='small'?74:st==='power'?28:50,pen:st==='care'?70:50,youth:st==='youth'?75:50};
  const v=(b,k)=>clamp(Math.round(b+(h(k)-.5)*20),15,88);
  return {id:p.id,name:p.n,age:p.a??(y-p.by),small:v(lean.small,'s'),pen:v(lean.pen,'p'),youth:v(lean.youth,'y'),disc:v(55,'d'),tac:clamp(Math.round(p.skill??50),35,82),
    ego:v(50,'e'),fame:v(40,'f'),rel:60,sal:p.sal??null,yrs:p.end!=null?Math.max(0,p.end-y+1):null,career:p.car||null,style:st,lg,src:p.fo!=null?'fob':'crew'};
}
/* ---- the interface ---- */
function clubRefs(lg){
  if(lg==='kr')return (G.teams||[]).map(t=>t.id);
  if(lg==='hs')return Object.keys(G.schools||{});
  return ovgmLeague(lg)?OVL_C[lg].map((_,i)=>i):[];
}
function clubDepts(lg,id,y){
  if(!clubParLeague(lg))return null;
  y=y??G.year;
  const rules=leagueRules(lg,y), seats=rules.staff;
  const out={v:CLUB_PAR_V,lg,id,name:null,rules,unit:rules.unit,mgr:null,coach:{},coachX:[],med:{},front:{},scouts:[],analysts:[],office:null};
  if(lg==='kr'){
    const t=team(id); if(!t)return null;
    const mine=id===G.user&&!G.unemp, C=coachesOf(id), staff=G.lgStaff?.[id];
    out.name=tfull(t); out.mgr=G.mgr?.[id]||null;
    for(const k of seats.coach)out.coach[k]=C[k]||null;
    out.coachX=(mine?G.coachX:G.orgT?.[id]?.coachX)||[];
    for(const k of seats.med)out.med[k]=typeof medSeat==='function'?medSeat(id,k):null;
    const F=typeof frtSeats==='function'?frtSeats(id):null;
    for(const d of seats.front)out.front[d]=F?.[d]?{h:F[d].h||null,s:F[d].s||null}:{h:null,s:null};
    out.scouts=(mine?G.scouts:staff?.sc)||[]; out.analysts=(mine?G.analysts:staff?.an)||[];
    out.office={gm:mine?G.gmP:t.gm||null,boss:G.boss?.[id]||null};
    return out;
  }
  if(lg==='hs'){
    const s=G.schools?.[id]; if(!s)return null;
    out.name=s.n;
    const hc=s.coach; out.mgr=hc?{id:hc.id,name:hc.name,age:hc.age,career:hc.car||null,style:hc.sty||null,rep:hc.rep??null,ob:hc.ob??null,lg,src:'school'}:null;
    for(const k of seats.coach)out.coach[k]=null;
    const crew=s.hso?.a||[];
    for(const a of crew){ const role=CLUB_PAR_HS[a.r]; if(role&&!out.coach[role])out.coach[role]=clubParCoach(role,{id:a.id,nm:a.nm,a:a.a,sk:a.dv,dv:a.dv,sal:s.hso?.sal??null},y,{lg,src:'school'}); }
    out.office={acct:s.acct??null};
    return out;
  }
  if(!ovgmValid(lg,id))return null;
  out.name=ovlNm(lg,id);
  const crew=ovgmStaff(lg,id,y);
  out.mgr=crew.mgr?clubParManager(lg,crew.mgr,y):null;
  const mapped={};
  CLUB_PAR_TAKEN=new Set(Object.values(crew).filter(Boolean).map(p=>p.n));
  try{
  for(const r in CLUB_PAR_MAP)if(crew[r])mapped[CLUB_PAR_MAP[r]]=clubParCoach(CLUB_PAR_MAP[r],crew[r],y,{lg,src:crew[r].fo!=null?'fob':'crew',ovr:r});
  for(const k of seats.coach)out.coach[k]=mapped[k]||clubParLocalCoach(lg,id,k,y);
  /* 35zn: a hired department person replaces the derived default of his seat */
  for(const k of seats.med)out.med[k]=ovdPerson(lg,id,'med:'+k,y);
  for(const d of seats.front)out.front[d]={h:ovdPerson(lg,id,'front:'+d,y),s:null};
  for(let i=0;i<seats.scouts;i++)out.scouts.push(i===0?clubParScout(lg,id,0,y,crew.sc):ovdPerson(lg,id,'scout:'+i,y));
  for(let i=0;i<seats.analysts;i++)out.analysts.push(ovdPerson(lg,id,'ana:'+i,y));
  }finally{ CLUB_PAR_TAKEN=null; }
  const o=ovgmOffice(lg,id,y);
  out.office=o?{gm:{id:o.id,name:o.n,policy:o.policy,goal:o.goal,end:o.end},budget:OVGM_STAFF_RATE[lg]*24}:null;
  return out;
}
/* people of a department view, flat (the count a club stores or derives) */
function clubDeptPeople(d){
  if(!d)return [];
  const L=[];
  if(d.mgr)L.push(d.mgr);
  for(const k in d.coach)if(d.coach[k])L.push(d.coach[k]);
  for(const c of d.coachX||[])L.push(c);
  for(const k in d.med)if(d.med[k])L.push(d.med[k]);
  for(const k in d.front){ const f=d.front[k]; if(f?.h)L.push(f.h); if(f?.s)L.push(f.s); }
  return L.concat(d.scouts||[],d.analysts||[]);
}
/* rows for the league rules comparison (league vs domestic). Text only; '—' = the league has no such rule. */
function leagueRulesRows(lg,y){
  const A=leagueRules(lg,y),K=leagueRules('kr',y); if(!A)return [];
  const n=v=>v==null?'—':String(v), cnt=v=>v==null?'—':v+'명', yr=v=>v==null?'—':v+'년', day=v=>v==null?'—':v+'일';
  const money=(R,v)=>v==null?'—':R.unit==='usd10k'?v.toLocaleString('ko-KR')+'만 달러':money0(v);
  const dh=v=>v==='all'?'전 경기 지명타자':v==='pacific'?'퍼시픽 홈만 지명타자':'—';
  const order=v=>({reverse:'역순',parent:'모구단이 지명',drafted:'지명 대상'})[v]||'—';
  const R=[
    ['정규시즌 경기',R=>n(R.games)],
    ['보유 선수',R=>cnt(R.roster.org)],['1군 등록',R=>cnt(R.roster.registered)],['경기 출전 명단',R=>cnt(R.roster.active)],['확대 명단(9월)',R=>cnt(R.roster.activeLate)],['육성 선수',R=>cnt(R.roster.dev)],
    ['외국인 등록',R=>cnt(R.foreign.registered)],['외국인 출전',R=>cnt(R.foreign.active)],['투수·야수 한쪽 출전 상한',R=>cnt(R.foreign.oneSide)],['아시아 쿼터',R=>cnt(R.foreign.asia)],
    ['드래프트 라운드',R=>n(R.draft.rounds)],['지명 순서',R=>order(R.draft.order)+(R.draft.lottery?' · 추첨 '+(R.draft.lottery===1?'1라운드':R.draft.lottery+'순위'):'')],
    ['FA 자격',R=>yr(R.fa.svc)+(R.fa.svcCollege?' (대졸 '+R.fa.svcCollege+'년)':'')],['해외 FA',R=>yr(R.fa.intl)],['연봉 조정',R=>R.fa.arb?R.fa.arb+'년 차부터':'—'],['포스팅 이적',R=>R.posting.out?'가능':'—'],
    ['최저 연봉',R=>money(R,R.pay.min)],['연봉 상한·사치세 기준',R=>money(R,R.pay.cap??R.pay.tax)],
    ['지명타자',R=>dh(R.game.dh)],['연장',R=>R.game.runnerFrom?R.game.runnerFrom+'회부터 무사 2루':R.game.tieAfter?R.game.tieAfter+'회까지, 이후 무승부':'—'],
    ['말소 뒤 재등록(투수·야수)',R=>R.move.minStayP==null?'—':R.move.minStayP===R.move.minStayB?R.move.minStayP+'일':R.move.minStayP+'일·'+R.move.minStayB+'일'],['마이너 옵션',R=>R.move.options?R.move.options+'시즌':'—'],['하위 팀',R=>R.move.minors.join('·')||'—'],
    ['레전드 보호',R=>R.legend.note||'—']];
  return R.map(([l,f])=>[l,f(A),f(K)]);
}
/* Stage 2b-2 (12-19): one-line roster-rule note for a league, each item with the domestic value when it differs. Text only (the UI wraps it in the shared ? help). */
const LEAGUE_ROSTER_NOTE=['1군 등록','경기 출전 명단','확대 명단(9월)','외국인 등록','외국인 출전','투수·야수 한쪽 출전 상한','말소 뒤 재등록(투수·야수)','마이너 옵션'];
function leagueRosterNote(lg,y){
  const rows=leagueRulesRows(lg,y).filter(r=>LEAGUE_ROSTER_NOTE.includes(r[0])&&r[1]!=='—');
  return rows.map(([l,a,k])=>l+' '+a+(a!==k?' (국내 '+(k==='—'?'없음':k)+')':'')).join(' · ');
}
/* stage 5 (12-19): one finance view of an overseas club for the desk's 재정 tab, in the domestic screen's terms.
   The numbers are the ones the transaction checks use (ovgmFinance, ovgmCrewFinance, 35zn ovdFinance); read-only. */
function clubFin(lg,id){
  if(!ovgmLeague(lg)||!ovgmValid(lg,id)||!G.ovgm)return null;
  const o=ovgmOffice(lg,id),players=ovgmCompact(),f=ovgmFinance(lg,id,players),crew=ovgmCrewFinance(lg,id),dept=ovdFinance(lg,id);
  const mine=players.filter(e=>e.c===id&&ovgmEmployer(e)===lg&&!r40Free(e)),Y=[0,1,2,3,4].map(k=>G.year+k);
  const rows=mine.map(e=>({e,v:Y.map((y,k)=>k===0?e.ct?.amt||0:(e.ct?.y||0)>k?(k===1&&e.ct?.next?e.ct.next:e.ct.amt):null)}))
    .sort((a,b)=>(b.v[0]||0)-(a.v[0]||0)||a.e.i-b.e.i);
  const abroad=(G.abroad||[]).filter(a=>!a.back&&a.end==null&&ovlKey(a.lg)===lg&&a.ci===id).reduce((n,a)=>n+(a.amt||0),0);
  const future=Y.map((y,k)=>({y,amt:k===0?f.pay:rows.reduce((n,r)=>n+(r.v[k]||0),0),n:k===0?rows.length:rows.filter(r=>r.v[k]!=null).length}));
  return {lg,id,unit:'usd10k',year:G.year,budget:f.budget,pay:f.pay,tax:f.tax,reserved:f.reserved,left:f.left,abroad,
    rule:lg==='MLB'?{line:24400,streak:o.streak||0,rates:[.2,.3,.5],paid:o.taxYear===G.year}:null,
    owner:{goal:o.goal,goalL:OVGM_GOAL[o.goal],trust:o.trust??null,raise:o.goal==='post'?1.12:1.08,base:OVGM_BASE[lg]},
    staff:{coach:crew,dept},future,rows};
}
