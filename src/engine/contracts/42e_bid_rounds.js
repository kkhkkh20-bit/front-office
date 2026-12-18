/* Same-day markets. Only a trailing bidder can raise. Everyone sees
   the preceding round, never the rival's private limit or the order in
   which the clubs were visited. The human submits a single fixed bid.
   Options are priced and checked before entry. A preview books nothing. */
function marketBidRounds(books,rank){
  const list=books.filter(a=>a.length).sort((a,b)=>a[0].tid-b[0].tid);
  const cursor=list.map(()=>0);
  for(;;){
    const offers=list.map((a,k)=>({...a[cursor[k]],raises:cursor[k]}));
    const result=rank(offers);
    let raised=false;
    for(let k=0;k<offers.length;k++){
      if(offers[k].tid===result.win||cursor[k]+1>=list[k].length)continue;
      cursor[k]++;
      raised=true;
    }
    if(!raised)return {...result,offers};
  }
}

/* Coach pay is already charged by the salary ledger. For the operating
   budget, use the same rounded before/after payroll as budget(), including
   the incumbent's termination fee. Opening vacancies and pre-arranged
   jobs can still be filled through the normal emergency paths. */
function cmBidCost(tid,role,sal,comp=0,keep=false){
  const cur=G.coach?.[tid]?.[role],sev=cur&&!keep?coachSev(cur):0,fee=sev+comp;
  const y=sponSeason(),now=y===G.year,rem=Math.max(0,finYearEnd()-G.day)/365;
  const old=cur&&!(cur.cs>y)?cur.sal||0:0;
  const annual=coachSal(tid,now),spent=b3MeRun(tid)?G.spend?.coach||0:0;
  const next=keep||ctStartS()<=y?sal:0;
  const change=Math.round(spent+fee+(annual-old+next)*rem)-Math.round(spent+annual*rem);
  return {sev,comp,fee,change,need:Math.max(0,change)};
}
function cmBidFunds(tid,role,sal,comp=0,keep=false,available){
  if(WORLD_BUILD)return {left:Infinity,change:0,ok:true,sev:0,need:0};
  const cost=cmBidCost(tid,role,sal,comp,keep);
  const left=available??b3Quote(tid,()=>opsFunds(tid));
  // A termination fee is due in cash even when the cheaper new hire
  // lowers the club's annual operating bill.
  const cash=b3MeRun(tid)&&!team(tid).indie?Infinity:Math.max(0,sdCash(tid)-(team(tid).indie?newStadDue(tid):0));
  const gap=Math.max(0,cost.need-left,cost.fee-cash);
  return {...cost,left,cash,gap,ok:!gap&&Number.isFinite(sal)&&sal>=0};
}
function cmBidWhy(x){
  if(x.ok)return '';
  const name=x.comp?'교체 정산금과 원 구단 보상금':'기존 코치 정산금';
  return x.fee>x.cash?`${name} ${money(x.fee)}을 낼 현금이 ${money(x.fee-x.cash)} 부족합니다.`:
    `운영비가 ${money(x.gap)} 부족합니다. ${x.fee?name+' 및 ':''}남은 연봉을 반영하면 ${money(x.need)}이 더 들고, 쓸 수 있는 운영비는 ${money(x.left)}입니다.`;
}
function cmBidBook(tid,role,sal,comp=0){
  if(WORLD_BUILD||b3MeRun(tid))return;
  // AI budgets use a fixed opening staff cost instead of the live GM
  // projection. Reserve the increment only. This never pays salary twice.
  const {need}=cmBidCost(tid,role,sal,comp);
  if(need)b3Use(tid,'o',need);
}
function cmBidOpen(tid,c){
  if(WORLD_BUILD)return true;
  const month=G.year*100+dobj(G.day).m;
  return team(tid)?.coachHireM!==month&&!(G.cmTaken?.m===month&&G.cmTaken.top>=2&&cmVal(c)>=128);
}
// Rivals need an eligible seat too. Prefer the listed job. A club that
// can't offer it may still challenge for a top coach in another position
// he accepts and excels in. Check that seat's incumbent and minimum pay.
function cmChallenge(tid,c,off){
  const C=G.coach?.[tid];
  if(!C||!cmBidOpen(tid,c))return null;
  if(cmMarketCanHire(tid,c,C[c.role],off))return {tid,role:c.role,sal:c.sal};
  if(WORLD_BUILD||!G.aiTruth||cmVal(c)<128)return null;
  let best=null;
  for(const role of CKEYS){
    if(role===c.role||cmValAs(c,role)<128||cRoleTerms(c,role).no)continue;
    if(!cRoleAccepts(c,role,cRoleMinPrem(c,role),tid))continue;
    const cur=C[role],sal=cmPremSal(c,cRoleMinPrem(c,role));
    if(!cmMarketCanHireAs(tid,c,role,cur,off,sal))continue;
    const score=(cmValAt(c,tid,role,1)-cmValAt(cur,tid,role))*2+cmScore(c,tid,sal,role,false)*.3+cRolePrefAdj(c,role);
    if(!best||score>best.score)best={tid,role,sal,score};
  }
  return best;
}
function cmChallengeRoles(rows){
  return Object.fromEntries(rows.map(r=>[r.tid,r.role]));
}
function cmTakeWinner(c,b){
  cRoleSet(c,b.role);
  return cmAiTake(b.tid,c,G.coach[b.tid][b.role],b.sal);
}
function cmBidLadder(c,tid,role,limit){
  const t=team(tid),cur=G.coach?.[tid]?.[role],gain=cmValAt(c,tid,role,1)-cmValAt(cur,tid,role); /* 12-16: the screen's value at this club (89 cmValAt) */
  const min=cRoleMinPrem(c,role);
  // An elite coach or a clear upgrade warrants a premium. A club in
  // administration or low on cash can make the opening offer only.
  const top=cmValAs(c,role)>=128||c.star;
  const ceiling=!aiMarketReady(t)||gain<8?min:
    Math.max(min,top&&gain>=18?.3:top||gain>=18?.2:.1);
  const bids=[];
  for(const prem of CM_PREM){
    if(prem<min||prem>ceiling||role!==c.role&&!cRoleAccepts(c,role,prem,tid))continue;
    const sal=cmPremSal(c,prem);
    if(sal>limit||!cmCanPay(t,{sal},cur)||!cmBidFunds(tid,role,sal).ok)break;
    if(!bids.length||sal>bids[bids.length-1].sal)bids.push({tid,sal,role,prem,start:bids[0]?.sal??sal});
  }
  return bids;
}
function cmBidRace(c,tids,roles,manual,limits){
  const books=[...new Set(tids)].map(tid=>{
    const role=roles?.[tid]||c.role;
    if(manual&&tid===manual.tid)return [{tid,sal:cmPremSal(c,manual.prem),role,prem:manual.prem}];
    return cmBidLadder(c,tid,role,limits?.[tid]??Infinity);
  });
  const race=marketBidRounds(books,rows=>cmContest(c,rows.map(x=>x.tid),
    Object.fromEntries(rows.map(x=>[x.tid,x.sal])),roles));
  return {...race,winner:race.offers.find(x=>x.tid===race.win)};
}
function cmMyRace(c,prem,to,rivals){
  const rows=rivals||cmRivals(c),ids=[G.user,...rows.map(x=>x.tid)];
  return cmBidRace(c,ids,{...cmChallengeRoles(rows),[G.user]:to||c.role},{tid:G.user,prem});
}
function cmDevBid(t,x,room){
  const rows=cmRivals(x.c),ids=[t.id,...rows.map(r=>r.tid)];
  const race=cmBidRace(x.c,ids,{...cmChallengeRoles(rows),[t.id]:x.c.role},null,{[t.id]:Math.floor((room-x.sev)/2)});
  return race.win===t.id?race.winner:null;
}

/* An import has two different limits. Registered packages have to fit
   foreignCheck, which excludes the outgoing player. The annual spending
   plan for voluntary AI offers retains his guaranteed pay. The plan is
   the club's indexed import cap plus its separate Asian slot, including
   the extra allowance for a returning player. No domestic cap charge.
   Salary arrives through fspend and options through the option ledger. */
function foBidPlan(tid,up){
  const y=sponSeason(),mid=y===G.year&&G.day>=G.cal?.open;
  const list=forPayOf(tid).filter(p=>!fDropIds(tid).includes(p.id));
  let paid=mid?G.sea?.fspend?.[tid]:null;
  let asia=asiaCap(),incentives=0,guaranteed=0;
  for(const p of list){
    const salary=foreignCommitSalary(p,y);
    if(salary==null||p.ftmp)continue;
    const renewing=G.contract&&!G.contract.done&&p.team===G.user&&G.contract.foreignEnd?.includes(p.id);
    const inc=renewing?p.fInc||0:fActiveOpt(p,y)?.a||0;
    if(p.foreign==='아시아')asia=Math.max(asia,salary+inc);
    guaranteed+=salary;
    if(p.id!==up||optEarnedNow(p))incentives+=inc;
  }
  if(paid==null)paid=guaranteed+fDeadOf(tid,y)+(G.sea?.y===y?G.sea.ftmpPreSpend?.[tid]||0:0);
  const limit=fCap(tid,up,y)+asia,used=paid+incentives;
  return {limit,used,left:Math.max(0,limit-used),fr:mid?remainFrac(tid):1};
}
function foBidCost(plan,g,i){
  return Math.round(g*plan.fr)+Math.round(i*plan.fr);
}
function foOtherBid(tid,q){
  // Three-day watch-list talks are live offers, not multiple claims
  // on the same roster spot. At expiry the settlement revalidates each.
  return (G.fmarket||[]).some(id=>{
    const other=G.players[id];
    return other&&other!==q&&other.team==null&&foHeld(other)&&other.fneg.bids?.[tid];
  });
}
function foBidLock(q,rows){
  const n=q.fneg;
  if(!n?.dl||n.dl<G.day)return;
  n.bids=Object.fromEntries(rows.map(r=>[r.tid,{g:r.g,i:r.i,up:r.up??null,kind:q.foreign,start:r.start,total0:r.total0,stage:r.stage,raises:r.raises}]));
}
function foBidLegal(tid,q,up,plan,g,i){
  if(!Number.isFinite(g+i)||g<(WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason())))||i<0||g+i>foCap(q)||foPackageWhy(q,g,i))return false;
  if(foBidCost(plan,g,i)>plan.left)return false;
  // Keep the original candidate for the overseas-contract refresh.
  const ask=q.ask;
  try{q.ask=g+i;return !foreignCheck(tid,q,up);}
  finally{q.ask=ask;}
}
/* A club never needs to increase the total if replacing an incentive
   with an equal guarantee already meets the player's floor. */
function foBidSplit(total,wanted,floor,f,unit){
  const min=Math.ceil((floor/f-total*FO_INC_W)/(1-FO_INC_W)/unit)*unit;
  const g=Math.min(total,Math.max(wanted,min));
  return {g,i:total-g};
}
function foBidLadder(tid,q,up,opening,old){
  if(up!=null&&G.players[up]?.team!==tid||foOtherBid(tid,q))return [];
  if(old&&(old.kind!==q.foreign||(old.up??null)!==(up??null)))return [];
  const plan=foBidPlan(tid,up),cap=foCap(q),t=team(tid),A=foAppeal(q,tid),floor=foFloor(q);
  const total=old?.total0??opening,from=old?.stage??0;
  const g0=Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),Math.min(total,Math.round(total*.85/USD)*USD));
  const start=foBidSplit(total,g0,floor,A.f,USD);
  const bids=[];
  const liquid=Math.max(0,sdCash(tid)-(t.optDue||0)-(t.indie?newStadDue(tid):0));
  const ready=aiMarketReady(t)||tid===ME()&&delegatedForeignActive()&&aiCashFree(t)>0&&!G.ownership?.clubs?.[tid]?.review;
  const est=fAiEst(tid,q),top=est>=60,keen=est>=55||planOf(t)==='win';
  const worth=Math.max(foEliteBid(tid,q),Math.round(q.ask*(top?1.22:keen?1.14:1.08)/USD)*USD);
  const high=Math.min(cap,Math.max(total,worth)),share=top?.98:keen?.95:.91;
  const step=Math.max(USD,Math.round(.03*cap/USD)*USD);
  let last=old||start;
  for(let k=from;k<=(ready?4:from);k++){
    const amt=k>from?Math.min(high,total+k*step):last.g+last.i;
    if(amt<last.g+last.i)break;
    const target=Math.min(Math.round(amt*share/USD)*USD,start.g+k*step);
    const {g,i}=k>from?foBidSplit(amt,Math.max(last.g,target),floor,A.f,USD):last;
    const v=foVal(g,i)*A.f;
    if(k>from&&(v<=foVal(last.g,last.i)*A.f||foBidCost(plan,g,i)>liquid))break;
    if(!foBidLegal(tid,q,up,plan,g,i))break;
    last={g,i};
    if(!foSignable(q,g,i,v,floor))continue;
    bids.push({tid,up,g,i,f:A.f,parts:A.parts,v,stage:k,start:old?.start??bids[0]?.start??g,total0:old?.total0??opening,previous:old?.raises||0});
  }
  return bids;
}
function foBidRace(books,manual){
  const score=(a,b)=>b.v-a.v||a.tid-b.tid;
  const race=marketBidRounds(books,rows=>{
    const lead=rows.slice().sort(score)[0];
    return {win:lead&&!(manual>=lead.v*1.01)?lead.tid:null};
  });
  for(const r of race.offers)r.raises+=r.previous;
  return race.offers.sort(score);
}
