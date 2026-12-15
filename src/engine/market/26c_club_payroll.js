// The competitive balance tax, the annual payroll allocation and the signing
// wallet are three different constraints. A low tax payroll alone cannot fund
// a deal. Only use the extra room for a specific upgrade or a core extension.
function aiPayrollPlan(t,year=sponSeason()){
  if(!t||!aiRecruitOn(t.id)||!(t.cash>=0)||planOf(t)==='tight')return null;
  const tid=t.id, r=t.b3?.fy===year?t.b3:null;
  const key='aiPayroll:'+tid+':'+year+':'+(r?.mv||0);
  const scope=faPC()?.dep||_rosM, H=scope?null:tradeHoldState();
  return rosterMemo(key,()=>{
    const cap=capOf(year), plan=planOf(t);
    const base=aiWinLv(t)===2||plan==='win'?.96:plan==='star'?.91:plan==='next'?.87:.70;
    const target=Math.round(cap*Math.min(t.capOver>=2?.94:1,Math.max(base,payTarget(t))));
    const pay=year!==sponSeason()?capPayWith(tid,null,null,year).tot:
      preSeason(year)?capPayNext(tid):capPay(tid);
    const limit=r?Math.round(b3Allow(tid,r).p):Math.min(cap,b3PayAfford(t,year));
    const room=Math.max(0,Math.min(target,limit)-pay);
    // At least four points to spare. Keep a cushion for midseason call-ups,
    // salary arbitration and position changes in the top forty.
    const push=clamp((room/cap-.04)/.16,0,1)*(t.cash<1000?.5:1);
    return {pay,cap,target,limit,room,push};
  },scope||(H?(H.payroll??=new Map()):null));
}

// At market opening and before shopping for a trade, make up to one starter's
// salary available via the same budget slider a GM can use. Never touch the
// active user's allocation, even when that GM delegates a signing. Preserve at
// least half the remaining signing money for bonuses and compensation.
function aiPayrollPrepare(t){
  if(!t||!aiRecruitOn(t.id)||t.id===G.user&&!G.unemp||t.cash<1500)return 0;
  const r=b3Of(t.id), plan=r&&aiPayrollPlan(t);
  if(!plan||plan.limit>=plan.target||plan.room>=plan.cap*.12)return 0;
  const {target,limit,cap}=plan, funds=signFunds(t.id), before=r.mv||0;
  const reserve=Math.max(cap*.06,(funds+Math.max(0,before))*.5), step=100;
  const add=Math.floor(Math.min(target-limit,funds-reserve,cap*.12-before)/step)*step;
  if(!(add>0))return 0;
  b3Set(t.id,before+add);
  return r.mv-before;
}

// After the general allocation, a contender may still be short on one
// specific deal. Only revisit a real market, never the active GM's budget.
function aiCanRebudget(t){
  if(!t||!faRzOn()||G.day<G.fa.openDay||t.id===G.user&&!G.unemp||
     !(t.cash>=1500)||t.capOver>=2||!aiTitleRace(t))return false;
  const plan=aiPayrollPlan(t);
  return !!plan&&t.b3?.fy===sponSeason()&&plan.limit<plan.target;
}
// Forecasts never touch the ledger. Move only at the point of posting a
// real offer, after negotiation gates, with its actual term and annual cost.
function aiFaBidFunds(tid,p,o,commit=false){
  const fail=faFundsCheck(p,o,tid);
  if(!fail)return true;
  if(!fail.funds||o.snt||o.terms||p.team!=null||p.foreign||!p.ask||p.faFrom==null||
     p.age+o.years-1>34||tid===G.user&&!G.unemp)return false;
  const t=team(tid), F=G.fa;
  if(!aiCanRebudget(t))return false;
  const fit=aiFaFit(tid,p);
  if(fit.wins<.8||!aiFaChase(t,p,o.years)&&aiPriorityGain(aiPriorityNeeds(t),fit)<.8)return false;
  if(o.annual>Math.min(salCeil(),vetValue(p,o.years)))return false;
  const plan=aiPayrollPlan(t), r=t.b3, before=r.mv||0;
  // The cash check can fail before the payroll check. Do not confuse a
  // compensation bill with the amount missing from the annual allocation.
  const pay=fail.pay?plan.limit+fail.need:faSupportCap(p,o.annual,tid).pay;
  const move=Math.ceil((pay-plan.limit)/100)*100;
  if(!(move>0)||pay>plan.target||before+move>b3MoveRange(tid).hi)return false;
  // A big signing can take a smaller bonus after the move, without changing
  // its guarantee. Keep earlier offers affordable at their existing terms.
  const required=aiFaPayment(p,o,tid,move).bonus+faCashComp(p,o,tid);
  const remaining=signFunds(tid)-move;
  if(remaining<required+plan.cap*.05)return false;
  for(const id of F.pool){
    const bid=F.ai[id]?.[tid], q=G.players[id];
    if(!bid||!q||q.team!=null||id===p.id)continue;
    const bonus=(bid.terms||aiFaPayment(q,bid,tid)).bonus||0;
    if(remaining<bonus+faCashComp(q,bid,tid))return false;
  }
  if(!commit)return true;
  let keep=false;
  try{
    b3Set(tid,before+move);
    keep=r.mv===before+move&&faAiOk(tid,p,o);
    return keep;
  }finally{
    if(!keep)r.mv=before;
  }
}

// Consider the actual market value of the first season the club can afford.
// A bad contract, duplicate reserve or unready player earns no extra credit.
// Future years and the other club's valuation still carry their normal cost.
function aiPayrollTradeValue(t,p,adjust){
  if(!(p.sal>=300)||p.age>34||p.team==null||p.team===t.id||p.foreign||p.extNext||!aiRecruitOn(t.id))return 0;
  const plan=aiPayrollPlan(t);
  if(!plan?.push||p.sal>plan.room||!aiRecruitReady(p,G.day+projBack(),t.id))return 0;
  const fit=aiRecruitFit(aiTradeBoard(t.id),p,adjust);
  if(fit.wins<.6)return 0;
  const market=fit.wins*MKT.win, guaranteed=p.faC&&p.yrs>2;
  if(p.sal>market*1.5||guaranteed&&p.age+p.yrs>36)return 0;
  return Math.min(market,p.sal)*plan.push*(guaranteed?.25:.45)/100;
}
