/* Continuing AI club development. A budget is an earmark of existing cash,
   never income. Review all clubs monthly; weak/rebuilding clubs devote more of
   their surplus to the next generation, and contenders keep a smaller share.
   WORLD_BUILD never creates this state or changes its legacy decisions. */
function aiDevYear(){ const d=dobj(G.day); return d.y-(d.m<9?1:0); }
function aiDevPolicy(t){ const pl=planOf(t)||'next',weak=rankNowT(t.id)>=7;
  const build=pl==='build'||(weak&&pl!=='win'&&pl!=='tight'), wl=typeof aiWinLv==='function'?aiWinLv(t):0; /* owner 11-26: a club in (or just before) its title window spends more of its surplus now (86_ai_plan) */
  return {pl,build,wl,share:pl==='tight'?.18:build?.7:wl===2?.6:wl===1||pl==='next'?.5:.35,
    youth:pl==='tight'?1:build?4:pl==='next'?3:2,program:pl==='tight'?3:build?16:wl===2?14:pl==='next'?12:8}; }
/* Reserve normal liquidity, promised stadium/trade cash and two seasons of
   incremental facility/academy costs. Pending escort fees are real obligations.
   New player/coach salaries below are committed before another investment. */
function aiDevEscort(tid,A=G.ovsAi){ if(!A||A.y!==G.year)return 0; return sum(OVSK.map(k=>!ovsGone(k)&&(((A[k]||{})[tid]||[]).length||(G.ovsHold?.y===G.year&&(G.ovsHold[k]?.[tid]||[]).length))&&G.ovsOwe?.[k+':'+tid]?OVS[k].fix:0)); }
function aiDevReserve(t){ const S=facSt(t.id),future=sum(Object.entries(S?.bld||{}).map(([k,b])=>FACI[k]?Math.max(0,FACI[k].up[b.lv]-FACI[k].up[S.it[k]||0]):0));
  const upkeep=Math.max(0,facUpOf(S?.it||{})-(S?.up0??facUpOf(S?.it||{})))+Math.max(0,BUS[busLv(t.id)].up-BUS[1].up)+facCityUp(t);
  const C=t.devSalary||{},coaches=Object.values(G.coach?.[t.id]||{}).filter(Boolean),salaries=sum((C.players||[]).map(id=>G.players[id]?.team===t.id?G.players[id].sal||0:0))+sum((C.coaches||[]).map(id=>coaches.find(c=>c.id===id)?.sal||0));
  return aiBuffer(t)+stadXpHold(t.id)+Math.max(0,(t.cash||0)-spendable(t.id))+2*(upkeep+future+acadFee(t.id))+salaries+aiDevEscort(t.id); }
function aiDevPlan(t){ if(WORLD_BUILD||!t||t.id===ME())return null; const P=aiDevPolicy(t),y=aiDevYear(); let D=t.devPlan;
  if(!D||D.y!==y){ D=t.devPlan={y,limit:0,spent:0,actions:[],reviews:{},policy:P.pl}; }
  /* Earnings can add room; spending cannot manufacture a new budget each month. */
  D.limit=Math.max(D.limit,Math.floor(Math.max(0,(t.cash||0)-aiDevReserve(t)+D.spent)*P.share)); D.policy=P.pl;
  return D; }
function aiDevRoom(t){ const D=aiDevPlan(t); return D?Math.max(0,Math.min(D.limit-D.spent,(t.cash||0)-aiDevReserve(t))):0; }
function aiDevHold(t){ const D=aiDevPlan(t); return D?Math.max(0,Math.min(D.limit-D.spent,(t.cash||0)-aiDevReserve(t))):0; }
function aiDevRecord(t,k,c,extra){ const D=aiDevPlan(t); if(!D)return; D.spent+=c; D.actions.push({d:G.day,k,c,...(extra||{})}); if(k==='youth'||k==='coach'||k==='wcoach'){const C=t.devSalary=t.devSalary||{players:[],coaches:[]},live=Object.values(G.coach?.[t.id]||{}).filter(Boolean);C.players=(C.players||[]).filter(id=>G.players[id]?.team===t.id);C.coaches=(C.coaches||[]).filter(id=>live.some(c=>c.id===id));const ids=k==='youth'?C.players:C.coaches,id=k==='youth'?extra.pid:extra.id;if(!ids.includes(id))ids.push(id);} if(D.actions.length>80)D.actions.shift(); }
function aiDevYoung(t){ return domestic(t.id).filter(p=>p.age<=25&&ovsElig(p)&&!isAway(p)&&!milServing(p)&&p.pot-ovr(p)>=3).sort((a,b)=>(b.pot-ovr(b))-(a.pot-ovr(a))||a.age-b.age||a.id-b.id); }
/* One progressive academy step per development year. Like acadUp: same tier,
   exact fee, org storage and facility history; recurring fees use aiOpsDaily. */
function aiDevAcademy(t){ const D=aiDevPlan(t),P=aiDevPolicy(t),n=ACAD[acadLv(t.id)+1]; if(!D||!n||P.pl==='tight'||aiDevYoung(t).length<3||D.actions.some(a=>a.k==='academy'))return false;
  if(aiDevRoom(t)<n.c+Math.max(0,n.y-acadFee(t.id))*2+aiDevProgramReserve(t))return false;
  if(!ownerCapitalOK(t.id,n.c,true))return false;
  ledgerPay(t.id,'facB',n.c); const lv=acadLv(t.id)+1; acadSetT(t.id,{lv,d:G.day}); const S=facSt(t.id); S.inv=(S.inv||0)+n.c;
  (S.hist=S.hist||[]).push({y:G.year,d:G.day,k:'acad',lv,c:n.c,src:'cash'}); if(S.hist.length>40)S.hist.shift();
  aiDevRecord(t,'academy',n.c,{lv,annual:n.y}); clubFacilityHistory('fac',t.id,'특수 아카데미 · '+n.l,'제휴',{lv,c:n.c,costLabel:'가입비'}); return true; }
/* Keep inexpensive training attainable while saving for a larger facility. */
function aiDevProgramReserve(t){ if(dobj(G.day).m>=12)return 0; const n=Math.min(aiDevYoung(t).length,aiDevPolicy(t).program); return n?Math.min(600,20+n*12):0; }
function aiDevFacility(t){ if(WORLD_BUILD||!t||t.id===ME())return null; return withRng(rngHash('aiDevFacility',t.id,G.day),()=>aiDevFacility0(t)); }
function aiDevFacility0(t){ const D=aiDevPlan(t),P=aiDevPolicy(t),S=facSt(t.id); if(!D||!S||D.actions.filter(a=>a.k==='facility').length>=2)return null;
  const room=aiDevRoom(t)-aiDevProgramReserve(t); if(room<500)return null;
  const keys=P.build?['fut','dorm','indoor','lab']:P.wl?['rehab','weight','lab','indoor','dorm']:P.pl==='win'?['lab','indoor','dorm','fut']:['dorm','lab','fut','indoor']; /* owner 11-26: title-window clubs build what helps the 1st team this season (recovery, conditioning, lab) */
  const care=aiCareFacilities(t,S);
  for(const k of ['rehab','weight'])if(care?.[k]&&!keys.includes(k))keys.push(k);
  const choices=keys.filter(k=>!facCanStart(t.id,k)).map((k,i)=>{
    const lv=S.it[k]||0,c=FACI[k].c[lv+1],up=FACI[k].up[lv+1]-FACI[k].up[lv];
    const focus=P.build&&['fut','dorm'].includes(k)?1.8:P.wl&&['rehab','weight'].includes(k)?1.5:1;
    return {k,lv,c,up,v:(4-Math.min(lv,3))*focus*(care?.[k]||1)+(keys.length-i)*.1};
  }).filter(x=>x.c+x.up*2<=room).sort((a,b)=>b.v-a.v||a.c-b.c);
  const x=choices[0]; if(!x)return null; const c0=t.cash;
  const k=aiFacPlan(t,S,false,{force:true,budget:x.c,reserve:aiDevReserve(t)+x.up*2+aiDevProgramReserve(t),keys:[x.k],cashOnly:true,strict:true,development:true});
  if(k)aiDevRecord(t,'facility',c0-t.cash,{item:k,lv:x.lv+1,annual:x.up}); return k; }
/* Actual youth contracts: use the ordinary freeWhy/signFree path, including
   current AND projected opening-day 68, cap, waivers and registration windows. */
function aiDevYouth(t){ if(WORLD_BUILD||!t||t.id===ME())return null; return withRng(rngHash('aiDevYouth',t.id,G.day),()=>aiDevYouth0(t)); }
function aiDevYouth0(t){ const D=aiDevPlan(t),P=aiDevPolicy(t); if(!D||!freeOpen()||D.actions.filter(a=>a.k==='youth').length>=P.youth)return null;
  const own=domestic(t.id),young=own.filter(p=>p.age<=25),room=aiDevRoom(t)-aiDevProgramReserve(t),d=depth(t.id),core=new Set([...d.start,...d.sp,...d.pen.slice(0,5)].map(p=>p.id));
  const L=freeList().filter(p=>p.age<=25&&healthy(p)&&!isAway(p)&&!ovsBulkSkip(p)&&!p.hold&&p.pot+potSeenIn(t,p)-ovr(p)>=5&&freeAsk(p)*2<=room).map(p=>{const same=young.filter(q=>q.isP===p.isP&&(p.isP||q.pos===p.pos)).sort((a,b)=>(b.pot+potSeenIn(t,b))-(a.pot+potSeenIn(t,a)));return {p,v:p.pot+potSeenIn(t,p)+Math.max(0,25-p.age)*.6-(same.length>=3?8:0),bar:same[2]?same[2].pot:0};}).filter(x=>x.v>=x.bar+2&&x.v>=44).sort((a,b)=>b.v-a.v||a.p.id-b.p.id);
  for(const x of L){ const p=x.p,sal=freeAsk(p);let cut=null,why;
    if(domesticRegN(t.id)>=ROSTER_MAX){cut=own.filter(q=>q.age>=29&&!q.ys&&!q.hold&&!isAway(q)&&!q.faC&&!q.ext&&!q.extNext&&!isRookie(q)&&!sdLock(q)&&!core.has(q.id)&&potAI(q)+6<x.v&&relCost(q).tot+sal*2<=room).sort((a,b)=>relKeep(a)-relKeep(b)||a.id-b.id)[0];if(!cut)continue;
      const tid=cut.team;try{cut.team=null;worldReset();why=freeWhy(p,t.id);}finally{cut.team=tid;worldReset();}
    }else why=freeWhy(p,t.id);if(why)continue;
    const undo=cut?settlementUndo():null,cost=cut?relCost(cut).tot:0;
    try{if(cut){if(cost)ledger(t.id,'rel',cost);toFree(cut,`${tname(t.id)}에서 다음 세대 선수단 구성을 위해 방출`,cost);worldReset();}
      const err=withRng(rngHash('aiDevYouth',t.id,G.day,p.id),()=>signFree(p.id,t.id));if(err){if(undo){undo();worldReset();}continue;}
      aiDevRecord(t,'youth',sal+cost,{pid:p.id,annual:sal,...(cut?{released:cut.id,severance:cost}:{})});worldReset();return p.id;
    }catch(e){if(undo){undo();worldReset();}throw e;}
  }return null; }
/* Development coaching uses the real monthly coach market, its candidate
   competition and ordinary replacement severance. Supplemental offers prefer
   Futures/development seats and can use the same 0..30% salary offers as a GM. */
function aiDevCoach(t){ if(WORLD_BUILD||!t||t.id===ME())return null; return withRng(rngHash('aiDevCoach',t.id,G.day),()=>aiDevCoach0(t)); }
function aiDevCoach0(t){ const D=aiDevPlan(t),P=aiDevPolicy(t),C=G.coach?.[t.id]; if(!D||!C||P.pl==='tight'||t.coachHireM===G.year*100+dobj(G.day).m||!aiDevYoung(t).length||D.actions.some(a=>a.k==='coach'))return null;
  const keys=P.build?['fm','fp','fb','dc','pc','bc']:['fp','fb','dc','fm','pc','bc'],room=aiDevRoom(t)-aiDevProgramReserve(t);
  const L=(G.cmarket||[]).filter(c=>keys.includes(c.role)).map(c=>{const cur=C[c.role],gain=effC({...c,clan:null},t.id,'dv',1)-effC(cur,t.id,'dv',1),sev=cur?coachSev(cur):0;return {c,cur,gain,sev};}).filter(x=>x.gain>=(P.build?6:10)&&cmMarketCanHire(t.id,x.c,x.cur,dobj(G.day).m>=11||dobj(G.day).m<=2)&&!(cmVal(x.c)>=128&&G.cmTaken?.m===G.year*100+dobj(G.day).m&&G.cmTaken.top>=2)&&x.sev+x.c.sal*2<=room).sort((a,b)=>(b.gain*3+(keys.length-keys.indexOf(b.c.role)))-(a.gain*3+(keys.length-keys.indexOf(a.c.role)))||a.c.id-b.c.id);
  for(const x of L){ const riv=cmRivals(x.c).map(r=>r.tid).filter(id=>id!==t.id),tids=[t.id,...riv];
    const prem=CM_PREM.find(p=>{const sal=cmPremSal(x.c,p);return cmCanPay(t,{sal},x.cur)&&x.sev+sal*2<=room&&cmContest(x.c,tids,{[t.id]:sal}).win===t.id;}); if(prem==null)continue;
    const sal=cmPremSal(x.c,prem); if(!coachCanHire(t.id,x.c,{auto:true,cur:x.cur,sal}))continue;
    withRng(rngHash('aiDevCoach',t.id,G.day,x.c.id),()=>cmAiTake(t.id,x.c,x.cur,sal));
    aiDevRecord(t,'coach',x.sev+sal,{id:x.c.id,role:x.c.role,annual:sal,premium:prem}); return x.c.id; }
  return null; }
/* Win-now coaching (owner 11-26: "keep hiring good coaches; if a better one is available, replace the current one"). A club in its title window (or the season
   before it) looks at every 1st-team seat each month and replaces a coach when a clearly better one is on the market. Same market, rules, contest, salary offers
   (0..30%) and severance as our club (cmMarketCanHire, coachCanHire, cmCanPay, cmContest, cmAiTake); paid from the same cash-backed budget as development. */
const AI_WIN_ROLES=['hc','pc','bc','bp','cc','dc','rc','cn','tc','ab','r1'];
function aiWinCoach(t){ if(WORLD_BUILD||!t||t.id===ME())return null; return withRng(rngHash('aiWinCoach',t.id,G.day),()=>aiWinCoach0(t)); }
function aiWinCoach0(t){ const D=aiDevPlan(t),lv=aiWinLv(t),C=G.coach?.[t.id],m=dobj(G.day).m,off=m>=11||m<=2,mk=G.year*100+m; if(!D||!C||!lv||t.coachHireM===mk)return null;
  if(D.actions.filter(a=>a.k==='wcoach').length>=(lv===2?(HARD()?3:2):1))return null; const room=aiDevRoom(t)-aiDevProgramReserve(t); if(room<=0)return null;
  const L=(G.cmarket||[]).filter(c=>AI_WIN_ROLES.includes(c.role)).map(c=>{const cur=C[c.role],gain=effC({...c,clan:null},t.id,'sk',1)-effC(cur,t.id,'sk',1),sev=cur?coachSev(cur):0;return {c,cur,gain,sev};})
    .filter(x=>x.gain>=(HARD()?5:6)&&cmMarketCanHire(t.id,x.c,x.cur,off)&&!(cmVal(x.c)>=128&&G.cmTaken?.m===mk&&G.cmTaken.top>=2)&&x.sev+x.c.sal*2<=room)
    .sort((a,b)=>b.gain*(CM_TIER[b.c.role]||2)-a.gain*(CM_TIER[a.c.role]||2)||a.c.id-b.c.id);
  for(const x of L){ const riv=cmRivals(x.c).map(r=>r.tid).filter(id=>id!==t.id),tids=[t.id,...riv];
    const prem=CM_PREM.find(p=>{const sal=cmPremSal(x.c,p);return cmCanPay(t,{sal},x.cur)&&x.sev+sal*2<=room&&cmContest(x.c,tids,{[t.id]:sal}).win===t.id;}); if(prem==null)continue;
    const sal=cmPremSal(x.c,prem); if(!coachCanHire(t.id,x.c,{auto:true,cur:x.cur,sal}))continue; const was=x.cur?{id:x.cur.id,name:x.cur.name}:null;
    const txt=withRng(rngHash('aiWinCoach',t.id,G.day,x.c.id),()=>cmAiTake(t.id,x.c,x.cur,sal));
    aiDevRecord(t,'wcoach',x.sev+sal,{id:x.c.id,role:x.c.role,annual:sal,premium:prem,gain:Math.round(x.gain),...(was?{replaced:was.id}:{})});
    try{ wire('코치',was?`${tshort(t.id)}, 우승 도전 위해 ${CROLE[x.c.role].l} 교체 · ${was.name} → ${x.c.name}`:txt,{tid:t.id}); }catch(e){} return x.c.id; }
  return null; }
function aiDevReview(t){ if(WORLD_BUILD||!t||t.id===ME())return null; const D=aiDevPlan(t),m=dobj(G.day).m,key=(G.year*100+m)+(m===11&&dobj(G.day).d===20?':settled':''); if(D.reviews[key])return D; D.reviews[key]=G.day;
  if(m>=4&&m<=10&&aiRecruitOn(t.id))aiCareReview(t);
  if(aiDevRoom(t)<=0){
    if(m>=9&&aiRecruitOn(t.id))aiDevPrograms(t);
    return D;
  }
  const P0=aiDevPolicy(t);
  /* Training signups happen before capital work; an affordable local program
     remains available to a solvent small club before an expensive upgrade. */
  aiDevPrograms(t); if(P0.wl)aiWinCoach(t); if(m>=9||m<=2){aiDevAcademy(t);aiDevFacility(t);aiDevCoach(t);} aiDevYouth(t); return D; }
function aiDevDaily(){ if(WORLD_BUILD||!G?.teams)return; const d=dobj(G.day),review=d.d===1||(d.m===11&&d.d===20),deadline=(d.m===10&&d.d===10)||(d.m===11&&[10,30].includes(d.d))||(d.m===12&&d.d===10);
  if(!review&&!deadline)return; for(const t of G.teams){if(t.id===ME())continue;if(review)aiDevReview(t);else aiDevPrograms(t);} }
/* AI registration stores only actual paid reservations. Escort costs are paid
   once on departure, exactly like the player's setOvs/tabDaily flow. */
function aiDevOvsState(){ const A=G.ovsAi; if(A?.y===G.year)return A; if(dobj(G.day).m<9)return null;
  const N=G.ovsAi={y:G.year,fall:{}};for(const k of OVSK)N[k]={};return N; }
// Training uses the same operating funds and reservations as a manual
// booking. Long-term capital and hiring decisions still keep aiDevReserve.
// A one-off course can use the operating envelope without having to clear
// two additional years of facility upkeep first.
function aiTrainingFunds(t,A){
  const tid=t.id, D=t.devPlan, tight=planOf(t)==='tight';
  const escort=sum(OVSK.map(k=>G.ovsOwe?.[k+':'+tid]&&
    (A?.[k]?.[tid]?.length||G.ovsHold?.y===G.year&&G.ovsHold[k]?.[tid]?.length)?OVS[k].fix:0));
  // spendable already holds debt service, FA bonuses, compensation and
  // stadium obligations. Keep liquid cash as well as the unpaid escorts.
  const floor=(t.indie?1500:tight?1000:500)+stadXpHold(tid);
  const cash=Math.floor(spendable(tid)-floor-escort);
  const record=b3Of(tid), ops=record?b3Left(tid,'o')-escort:cash;
  const free=Math.min(cash,ops);
  if(cash<=free||tight||!record)return {free,total:free};
  const R0=b3OpsRange(tid), signing=signFunds(tid);
  // Never transfer promised money. Even on a rich team, preserve at least
  // half of the remaining signing funds for the approaching FA market.
  const move=R0&&!R0.no?Math.floor(Math.max(0,Math.min(R0.hi-R0.mo,
    signing-Math.max(1500,signing*.5),400-(D?.trainingMove||0)))/100)*100:0;
  return {free,total:Math.min(cash,ops+move)};
}
function aiTrainingApprove(t,A,cost){
  if(!aiRecruitOn(t.id)||t.id===G.user&&!G.unemp)return false;
  const {free,total}=aiTrainingFunds(t,A);
  if(cost<=free)return true;
  if(cost>total)return false;
  const r=b3Of(t.id), amount=Math.ceil((cost-free)/100)*100;
  if(!r||typeof b3OpsSet(t.id,(r.mo||0)+amount)==='string')return false;
  const D=aiDevPlan(t);
  D.trainingMove=(D.trainingMove||0)+amount;
  return true;
}
function aiTrainingCharge(t,k,c,details){
  aiDevRecord(t,k,c,details);
  // A course paid from operations counts as spent in the development
  // plan too. Do not create residual room for a second purchase.
  const D=t.devPlan;
  D.limit=Math.max(D.limit,D.spent);
}
function aiTrainingFall(t,A){
  const tid=t.id;
  if(!aiRecruitOn(tid)||!fallOpen()||fallDecision(tid)||A.fall?.[tid])return false;
  const pool=fallPool(tid), k='ul', fee=FALL[k].c;
  if(!pool.length||!aiTrainingApprove(t,A,fee)||fallEntryWhy(tid,k))return false;
  ledger(tid,'dev',fee);
  (G.fallT=G.fallT||{})[tid]={y:G.year,tid,k,paid:1,fx:1};
  (A.fall??={})[tid]=k;
  (A.fx??={})[tid]={was:null};
  aiTrainingCharge(t,'fall',fee,{program:k,n:pool.length});
  return true;
}
function aiTrainingWinter(t,A){
  const tid=t.id;
  if(!aiRecruitOn(tid)||!A||A.y!==G.year||G.day<KD(11,1)||!ovsOpen())return 0;
  const held=G.ovsHold?.y===G.year?G.ovsHold:null;
  const paid=k=>[...(A[k]?.[tid]||[]),...(held?.[k]?.[tid]||[])];
  const used=new Set(OVSK.flatMap(paid)), core=new Set(cpIds(tid));
  const players=domestic(tid).filter(p=>!used.has(p.id)&&ovsElig(p)&&p.pot-ovr(p)>=1);
  if(!players.length)return 0;
  const funds=aiTrainingFunds(t,A);
  let cost=0;
  const selected=[];
  // Australia closes before the post-settlement review. Secure the early
  // places and local academy first. Revisit the other programs on Nov 20
  // and their deadlines, including seats unlocked by a new partnership.
  const early=G.day<KD(11,20);
  const programs=early?['abl','kac']:['kac','jpl','cnd','us'];
  // A small club can send a full domestic class for less than a
  // single Australian trip. Keep the higher-impact trip first when
  // both groups fit and cover the cheaper seats first otherwise.
  if(early&&funds.total<sum(programs.map(k=>{
    const o=OVS[k], n=new Set(paid(k)).size;
    return Math.max(0,ovsLim(o,tid)-n)*o.c+(n?0:o.fix);
  })))programs.reverse();
  for(const k of programs){
    if(!ovsOpen(k))continue;
    const o=OVS[k], ids=new Set(paid(k)), room=ovsLim(o,tid)-ids.size;
    const escort=ids.size?0:o.fix;
    if(room<=0||cost+escort+o.c>funds.total)continue;
    const list=[];
    for(const p of players){
      if(used.has(p.id)||ovsEntryWhy(p,k,tid,[...ids]))continue;
      const forecast=ovsAiVal(p,k,tid);
      if(forecast<.4)continue;
      const keys=p.isP?o.P:o.B;
      const need=clamp(60-sum(keys.map(x=>p.r[x]))/keys.length,-10,20);
      const future=Math.min(15,p.pot-ovr(p));
      const fit=forecast+.012*need+.025*future+(core.has(p.id)?.4:0);
      list.push({p,fit});
    }
    list.sort((a,b)=>b.fit-a.fit||a.p.id-b.p.id);
    const n=Math.min(room,list.length,Math.floor((funds.total-cost-escort)/o.c));
    if(n<=0)continue;
    cost+=escort+n*o.c;
    for(const {p} of list.slice(0,n)){
      selected.push([k,p.id]);
      used.add(p.id);
    }
  }
  if(!cost||!aiTrainingApprove(t,A,cost))return 0;
  let n=0;
  for(const [k,id] of selected)if(aiDevEnroll(t,k,id,A,true))n++;
  return n;
}
function aiDevEnroll(t,k,pid,A,training=false){ if(WORLD_BUILD||!t||t.id===ME())return false; A=A||aiDevOvsState(); if(!A)return false; const p=G.players[pid],ids=(A[k]||{})[t.id]||[];
  if(OVSK.some(x=>((A[x]||{})[t.id]||[]).includes(pid))||(G.ovsHold?.y===G.year&&OVSK.some(x=>(G.ovsHold[x]?.[t.id]||[]).includes(pid))))return false;
  const held=G.ovsHold?.y===G.year?(G.ovsHold[k]?.[t.id]||[]).filter(id=>G.players[id]?.team===t.id):[],existing=[...ids,...held];
  const why=ovsEntryWhy(p,k,t.id,existing); if(why)return false; const o=OVS[k],fix=existing.length?0:o.fix;
  if(training){
    if(!aiRecruitOn(t.id)||t.id===G.user&&!G.unemp||A!==G.ovsAi||A.y!==G.year)return false;
  }else if(aiDevRoom(t)<o.c+fix||(t.cash||0)-aiDevReserve(t)-Math.max(0,aiDevEscort(t.id,A)-aiDevEscort(t.id))<o.c+fix)return false;
  // The September shortlist also has to leave room for outstanding fees.
  if(aiRecruitOn(t.id)&&aiTrainingFunds(t,A).free<o.c+fix)return false;
  ledger(t.id,'dev',o.c); ((A[k]=A[k]||{})[t.id]=ids).push(pid);
  if(!existing.length)(G.ovsOwe=G.ovsOwe||{})[k+':'+t.id]=1;
  const detail={pid,program:k,fee:o.c,escort:fix};
  if(aiRecruitOn(t.id))detail.fy=fyNow();
  if(training){
    const X=A.xr??={};
    (X[k]??=[]).push(pid);
    aiTrainingCharge(t,'overseas',o.c+fix,detail);
  }else aiDevRecord(t,'overseas',o.c+fix,detail);
  return true; }
function aiDevPrograms(t){ if(WORLD_BUILD||t.id===ME()||dobj(G.day).m<9)return; const A=aiDevOvsState(),P=aiDevPolicy(t); if(!A)return;
  if(fallOpen()&&!fallDecision(t.id)){ const pool=fallPool(t.id),room=aiDevRoom(t),want=P.build&&room>=FALL.jp.c+200?'jp':'ul'; const k=pool.length&&!fallEntryWhy(t.id,want)&&room>=FALL[want].c?want:null;
    if(k){ledger(t.id,'dev',FALL[k].c);(G.fallT=G.fallT||{})[t.id]={y:G.year,tid:t.id,k,paid:1};A.fall[t.id]=k;aiDevRecord(t,'fall',FALL[k].c,{program:k,n:pool.length});} }
  if(aiRecruitOn(t.id)){
    aiTrainingFall(t,A);
    if(G.day>=KD(11,1))return aiTrainingWinter(t,A);
    if(aiDevRoom(t)<=0||aiTrainingFunds(t,A).free<=0)return;
  }
  const yg=aiDevYoung(t),yid=new Set(yg.map(p=>p.id)),young=P.wl?yg.concat(domestic(t.id).filter(p=>!yid.has(p.id)&&p.age>=26&&ovsElig(p)&&!isAway(p)&&!milServing(p)).sort((a,b)=>ovr(b)-ovr(a)||a.id-b.id).slice(0,10)):yg; if(!young.length)return; /* owner 11-26: title-window clubs also send regulars (system limit: age 30) when the program forecast is good */
  const order=P.build?['kac','abl','jpl','us','cnd']:['kac','jpl','us','abl','cnd'];
  let used=new Set(OVSK.flatMap(k=>(A[k]||{})[t.id]||[])),n=used.size;
  for(const k of order){ if(!ovsOpen(k))continue; const target=Math.min(ovsLim(OVS[k],t.id),P.build?6:4);let count=((A[k]||{})[t.id]||[]).length;
    const L=young.filter(p=>!used.has(p.id)&&!ovsEnlBlock(p,k)&&(yid.has(p.id)||ovsAiVal(p,k,t.id)>=.5)).sort((a,b)=>{const fit=p=>{const ks=p.isP?OVS[k].P:OVS[k].B;return (p.pot-ovr(p))*2+(25-p.age)*.3+(60-sum(ks.map(x=>p.r[x]))/ks.length)*.15;};return fit(b)-fit(a)||a.id-b.id;});
    for(const p of L){if(n>=P.program||count>=target)break;if(aiDevEnroll(t,k,p.id,A)){used.add(p.id);n++;count++;}} }
}
