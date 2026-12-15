/* Shared year-end charges. The soft cap and the owner's payroll budget always
   use the full top 40. A failed posting only reduces the taxable excess.
   Read both streaks BEFORE the settlement increments them. */
function capLevies(tid,ci,y=sponSeason(),cash){
  const t=team(tid), over=Math.max(0,ci.pay-ci.cap), tax=capTaxEst(over,tid,y);
  // Settlement unwinds the handover ledger first. Restore only the deficit
  // already paid by a buyer before assessing distress and payroll waivers.
  const covered=finReviewCovered(tid,y);
  const distress=finDistress(t,y,(cash??t?.cash??0)+covered), under=y>=2027?Math.max(0,(ci.floor||0)-ci.pay):0;
  const floorN=(t.floorUnder||0)+1, waived=distress&&under>0;
  const fee=waived?0:Math.round(under*floorRate(floorN));
  return {...tax,over,under,floorN,waived,fee,distress,covered};
}

/* Trust is the component of the owner's evaluation, before the season rating.
   Step up only on consecutive, taxable overruns. No parent at an independent club. */
function capOwnerImpact(t,over,cap,n){
  if(!t||t.indie||!(over>0))return null;
  const r=over/cap, factor=1+.25*Math.min(2,n-1);
  const pen=-clamp(Math.round(r*60*factor),2,20);
  const cutR=clamp(.5+r*2.5,.5,1.5)*(n>=2?1.2:1);
  return {pen,cut:Math.round(over*cutR),cutR,r};
}

/* One attendance draw, made only by settlement. Round the pool and every
   award in the same order for the forecast, its limits and the final books. */
const FIN_PS_GATE={low:128,high:162};
function finPsPayment(t,ps,owner,pool){
  const id=t.id,rest=pool*.8;
  const F=ps.firsts&&ps.firsts.length>1?ps.firsts:null; /* two leagues: each league's regular-season winner gets an equal part of the 20% (10% each, plan 6) */
  let share=F?(F.includes(id)?Math.round(pool*.2/F.length):0):ps.first===id?Math.round(pool*.2):0;
  if(ps.champ===id)share+=Math.round(rest*.5);
  if(ps.runner===id)share+=Math.round(rest*.24);
  if(ps.poLose===id)share+=Math.round(rest*.14);
  if(ps.spoLose===id)share+=Math.round(rest*.09);
  if(ps.wcLose===id)share+=Math.round(rest*.03);
  for(const x of ps.cs2Lose||[])if(x===id)share+=Math.round(rest*.08);
  for(const x of ps.cs1Lose||[])if(x===id)share+=Math.round(rest*.1/ps.cs1Lose.length);
  const bonus=ps.champ===id&&!t.indie?Math.round(pool*.5*(owner==='profit'?.6:1)):0;
  return {share,bonus,total:share+bonus};
}
function finPsPreview(t,P,owner){
  const r=P.res,losers=P.lg2?psL2Losers(r):{poLose:r.po?.[1],spoLose:r.spo?.[1],wcLose:r.wc?.[1]};
  const ps={...losers,first:P.order?.[0]?.tid,champ:P.champ,runner:P.runner};
  if(P.lg2&&P.seedsL){ const F=pennantsOf({order:P.order,ps:{lg2:1,seedsL:P.seedsL,lgN:P.lgN}}).map(x=>x.tid); if(F.length>1)ps.firsts=F; }
  const {low,high}=FIN_PS_GATE;
  const at=v=>finPsPayment(t,ps,owner,Math.round(Math.round(v*100)*.6));
  return {...at((low+high)/2),min:at(low).total,max:at(high).total};
}

/* Annual cash is settled once. In-season support paid in cash is already in
   the hand-off ledger. Never add it to both opening cash and current income. */
function finCover(t,gap,cash,ear,cap,distress){
  const selfC=finSelfCover(gap,cash,ear), need=Math.max(0,gap-selfC);
  return {selfC,operatingSupport:t.indie?0:distress?need:Math.min(need,cap)};
}
function finProjectedClose(t,y,{I,E,capital,cash,cap,ear,loanRep,levies,pay}){
  const covered=levies.covered||0;
  const {selfC,operatingSupport}=finCover(t,E-I+capital,cash+covered,ear,cap,levies.distress);
  const net=I+operatingSupport-E;
  const relief=financeDebtRelief(t,y,cash+covered,net,operatingSupport,cap,capital,pay);
  const support=operatingSupport+(t.indie?0:relief);
  const returns=financeCashReturns(t.id,y,cash-loanRep,net+relief,{capital,covered,relief,ear,owner:financeSeasonOwner(t.id,y).owner});
  return {selfC,operatingSupport,relief,support,returns};
}

/* Only recurring receipts should underwrite another year of guaranteed pay.
   Performance bonuses, playoff shares, postings, transfer fees and injections
   of capital remain in the cash ledger. Partial historical books stay unknown. */
function finRecurringIncome(f,local=false){
  if(!Array.isArray(f?.inc))return null;
  let total=0, ticket=false, broadcast=false;
  for(const [label,v] of f.inc){
    const k=finCatI(label);
    if(!Number.isFinite(v)||!['tkt','bc','spon','merch','ad','stad'].includes(k)||/보너스/.test(label))continue;
    if(k==='tkt')ticket=true;
    if(k==='bc'){broadcast=true;if(local)continue;}
    total+=v;
  }
  return ticket&&broadcast?Math.max(0,Math.round(total)):null;
}
function finSeasonBook(y){
  if(G.last?.y===y&&G.last.fins)return G.last;
  const records=G.history||[];
  for(let i=records.length-1;i>=0;i--){
    const h=records[i];
    if(h?.y===y&&h.fins)return h;
  }
}
function finPayrollMargin(f,legacy=false){
  if(!(f?.ownRev>0)||!Array.isArray(f.exp))return null;
  const income=legacy?f.ownRev:finRecurringIncome(f)??f.ownRev;
  // Foreign pay and operating costs recur. One-off transactions have their
  // own budget. Only the domestic payroll and reserve are being sized here.
  const costs=sum(f.exp.filter(([l])=>!B3_AFF_PAY[l]&&!B3_AFF_ONE.test(l)&&(legacy||finCatE(l)!=='xfer')).map(x=>x[1]||0));
  const salaries=f.exp.filter(([l])=>l==='외국인 선수 연봉');
  const foreign=legacy?(salaries[0]?.[1]||0):sum(salaries.map(x=>x[1]||0));
  return income-costs-foreign;
}
function finPayrollBase(t,fy){
  if(WORLD_BUILD>0||t.indie||finFirstYear()==null||G.last?.y!==fy-1||fy<=finFirstYear()||fNewBonus(t.id,fy))return null;
  const last=G.last.fins?.[t.id], net=finPayrollMargin(last);
  if(net==null)return null;
  const prev=fy-2>=finFirstYear()?finPayrollMargin(finSeasonBook(fy-2)?.fins[t.id]):null;
  // Retain two thirds of the latest change, damp a single boom or bad year.
  return prev==null?net:(prev+2*net)/3;
}

/* Only the existing facility-neglect roll needs the old cash test. A shift
   in the payroll line can change the amount of debt recovery either way.
   Do not move the main RNG on the identical incoming save. */
function finDebtCredit(debt,room,restrained){
  return Math.round(Math.max(Math.min(debt*.45,room+3000),restrained?Math.min(debt,room):0));
}
function finNeglectOffset(t,y,debt,cap,support,relief){
  if(!(debt>0)||support>=cap||t.id===ME()||t.indie||WORLD_BUILD>0||
     finFirstYear()==null||y<=finFirstYear()||G.last?.y!==y-1||fNewBonus(t.id,y))return 0;
  const margin=finPayrollMargin(G.last.fins?.[t.id],true);
  if(margin==null)return 0;
  const line=b3AffordableLine(margin,cap,capOf(y));
  return finDebtCredit(debt,cap-support,capPay(t.id)<=line)-relief;
}
// Only for the first settlement after a supervised sale. Preserve the
// historical main-stream roll even if the cleared debt changes the floor
// levy or the support cap. Surplus returns cannot push cash below zero.
function finReviewRollCash(t,y,charges,gap,cash,principal,capital,ear,cap){
  const oldDistress=finDistress(t,y,cash);
  const fee=oldDistress?0:Math.round(charges.under*floorRate(charges.floorN));
  const prior=gap-charges.fee+fee;
  const {operatingSupport:s}=finCover(t,prior,cash,ear,cap,oldDistress);
  const net=capital-prior+s;
  const relief=t.id===ME()?0:financeDebtRelief(t,y,cash,net,s,cap,capital);
  return cash-principal+net+relief+finNeglectOffset(t,y,prior-s,cap,s,relief);
}
function finNeglectDue(t,y,offset,deferred){
  const due=t.cash+deferred<-3000;
  if(t.cash+offset<-3000)return R()<.3&&due;
  return due&&withRng(rngHash('finance-neglect',t.id,y),()=>R()<.3);
}

/* Price the discretionary FA premium against the actual annual budget.
   A club may still pay full market value. It will not bid up a player just
   because it has league cap room that its owner has not funded. */
function finActiveBudget(t){
  const r=t.b3;
  return WORLD_BUILD<=0&&r&&r.fy===sponSeason()&&r.fy>finFirstYear()?r:null;
}
function finBidPayroll(t){
  const r=finActiveBudget(t);
  if(!r||!preSeason(r.fy))return capPay(t.id);
  const C=faPC(), key='next:'+t.id;
  if(C?.pay.has(key))return C.pay.get(key);
  const pay=capPayNext(t.id);
  if(C)C.pay.set(key,pay);
  return pay;
}
function finBidTarget(t,goal,cap){
  const r=finActiveBudget(t);
  if(!r)return goal;
  const limit=b3PayrollLimit(r);
  const last=G.last?.y===r.fy-1?G.last.fins?.[t.id]:null;
  // No discretionary markup while recovering from negative closing cash,
  // or with no free cash after promised compensation and debt instalments.
  if(Math.round(last?.cash??0)<0||(t.cash||0)<=b3Hold(t)+(t.optDue||0))return 0;
  return Math.min(goal,limit/cap);
}

/* Use the median of club-level two-season averages. The same clubs must have
   both years of regular receipts. A new franchise or a damaged old ledger
   cannot drag the league median down by contributing a zero. */
function finLeagueSamples(last,local=false){
  if(!(last-1>=finFirstYear()))return [];
  const a=finSeasonBook(last-1)?.fins, b=finSeasonBook(last)?.fins;
  if(!a||!b)return [];
  const samples=[];
  for(const t of G.teams){
    const prev=finRecurringIncome(a[t.id],local), next=finRecurringIncome(b[t.id],local);
    if(prev>0&&next>0)samples.push({tid:t.id,avg:(prev+next)/2});
  }
  return samples.length>=Math.max(2,Math.ceil(G.teams.length*.75))?samples:[];
}
function finLeagueIncome(last){
  const values=finLeagueSamples(last).map(x=>x.avg).sort((a,b)=>a-b), n=values.length;
  return n?(values[(n-1)>>1]+values[n>>1])/2:null;
}

/* A zero-sum rider on NEW media contracts. Only local, recurring receipts
   count. Do not reward losses, low payroll, or a one-year slump. Use the
   two most recent closed seasons so the amount is known before FA opens.
   Missing franchises keep their original share on both sides. */
const FIN_SHARE={rate:.20,give:.20,get:.30};
function finRightsBalance(y,deal){
  if(!deal?.balance||y<2029||WORLD_BUILD>0||!G.teams.length)return null;
  const sample=finLeagueSamples(y-1,true);
  if(!sample.length)return null;
  const avg=sum(sample.map(x=>x.avg))/sample.length, unit=deal.pool/G.teams.length;
  const maxOut=Math.floor(unit*FIN_SHARE.give), maxIn=Math.floor(unit*FIN_SHARE.get);
  const give=[],get=[],byTeam={};
  for(const x of sample){
    const value=clamp((avg-x.avg)*FIN_SHARE.rate,-maxOut,maxIn);
    byTeam[x.tid]={local:x.avg,delta:0};
    if(value)(value>0?get:give).push({tid:x.tid,w:Math.abs(value)});
  }
  const funded=sum(give.map(x=>x.w)), need=sum(get.map(x=>x.w));
  const pool=Math.round(Math.min(funded,need));
  // Largest remainder in whole millions. Exact balance, even with ties.
  const allocate=(rows,total,sign)=>{
    if(!pool)return;
    let left=pool;
    for(const x of rows){
      const share=pool*x.w/total, whole=Math.floor(share);
      byTeam[x.tid].delta=sign*whole;
      x.frac=share-whole;left-=whole;
    }
    rows.sort((x,z)=>z.frac-x.frac||x.tid-z.tid);
    // Rounding the pool up can leave a large, already capped club with
    // the greatest fractional remainder. Give that unit to the next club.
    const max=sign>0?maxIn:maxOut;
    for(const x of rows){
      if(!left)break;
      if(Math.abs(byTeam[x.tid].delta)>=max)continue;
      byTeam[x.tid].delta+=sign;
      left--;
    }
  };
  allocate(give,funded,-1);allocate(get,need,1);
  return {avg,byTeam,pool,maxOut,maxIn};
}

/* A club unable to reserve the maximum compensation cannot set a market
   price. Quote no more than a salary-only deal could actually clear. The
   eventual offer still checks the exact split, including the signing bonus.
   Reuse the real top 40 and posting rules, including an exempt returning FA.
   Do not create budgets or call b3OpsBase while valuing a player. */
function finMarketBid(t,p,bid){
  const r=finActiveBudget(t);
  if(!r||p.foreign)return bid;
  const comp=faCompMax(p,t.id),other=faOpenBids(t.id,p.id);
  const funds=b3TransferLimit(t.id,r)-Math.round(r.uS+faCompReserve(t.id))-sum(other.map(x=>x.cash+x.annual))-comp;
  if(funds<minSalOf(r.fy))return 0;
  if(Math.max(bid,round5(bid))>funds)bid=Math.floor(funds/5)*5;
  if(bid<minSalOf(r.fy))return 0;
  // Market clearing rounds a quote to the nearest five million. A raw
  // bid just under an owner's line must not set a price over that line.
  const limit=b3PayrollLimit(r), tested=Math.max(bid,round5(bid));
  if(!other.length&&finBidPayroll(t)+tested<=limit)return bid;
  const fits=v=>faSupportCap(p,v,t.id).pay<=limit;
  if(fits(tested))return bid;
  let lo=0, hi=Math.ceil(tested/5);
  while(hi-lo>1){
    const m=(lo+hi)>>1;
    if(fits(5*m))lo=m; else hi=m;
  }
  return lo*5>=minSalOf(r.fy)?lo*5:0;
}

/* A cap dump must not transfer a budget problem to the receiving club.
   An unchanged top 40 can still take an inexpensive depth player. */
function finDumpFits(t,p){
  const y=sponSeason(), pay=capPayAs(t.id,[p.id],[]);
  if(pay>capOf(y)*.95)return false;
  const r=finActiveBudget(t);
  return !r||pay<=b3PayrollLimit(r)||pay<=finBidPayroll(t);
}

/* Full-season, ordinary external domestic FA. Keep the contract dry run out
   of G. Cash assumes maximum compensation was ultimately paid. An existing
   pending award is a budget hold, not a second charge to this year's books. */
function finOfferLimits(tid,y,r,except){
  const bids=faOpenBids(tid,except),held=sum(bids.map(x=>x.cash));
  const reserved=faCompReserve(tid),wages=sum(bids.map(x=>x.annual));
  const sign=b3TransferLimit(tid,r)-Math.round(r.uS+reserved)-held-wages;
  const current=capPayWith(tid,null,null,y,null,bids),post=postCapOut(tid,y);
  const review=post.ids.size?capPayWith(tid,null,null,y,post.ids,bids):current;
  return {tid,y,sign,reserved,limit:b3PayrollLimit(r),current,review,post:post.amt,bids,held};
}
function finAnnualLimit({limit,current,review,sign=Infinity},share=0,upfront=0){
  if(current.base>current.cap||review.base>limit)return 0;
  return Math.max(0,Math.floor(Math.min(sign-upfront,current.room-share,review.room+limit-review.cap-share)));
}
// Only the calculator assumes the other offers are all accepted.
// The accounting forecast continues to reflect signed obligations only.
function finBidForecast(b,limits){
  const {tid,y,bids,current,held}=limits;
  if(!bids.length)return b;
  const t=team(tid),pay=current.base,ci={...b.ci,pay},levies=capLevies(tid,ci,y,b.cashBase);
  const E=b.E+held+sum(bids.map(x=>x.annual))+levies.tax+levies.fee-b.levies.tax-b.levies.fee;
  const p=finProjectedClose(t,y,{I:b.I,E,capital:b.capital,cash:b.cashBase,
    cap:b.cap,ear:b.ear,loanRep:b.loanRep,levies,pay});
  const q=p.returns;
  return {...b,E,ci,levies,operatingSupport:p.operatingSupport,relief:p.relief,
    divEst:q.div,backEst:q.back,sweepEst:q.sweep,endCash:q.endCash};
}
function finOfferBase(b,except){
  if(!G||G.unemp)return null;
  b=b??budget();
  const tid=G.user, t=team(tid), y=sponSeason(), r=t.b3;
  if(!r||r.fy!==y)return null;
  // Cache the future commitments once per render. All keystrokes reuse them.
  const limits=finOfferLimits(tid,y,r,except);
  const future=[], {rows}=payFutureRows(tid,true,6+Math.max(0,y-ctSeason()));
  for(let year=y+1;year<=y+5;year++){
    const continuing=limits.bids.filter(x=>y+x.years>year);
    future.push({y:year,cap:capOf(year),...finCommittedPool(tid,year,rows,continuing)});
  }
  return {b:finBidForecast(b,limits),...limits,future};
}
function finOfferPlan(B,{annual,years,bonus,comp,gate=0}){
  if(!B||![annual,years,bonus,comp].every(v=>Number.isSafeInteger(v)&&v>=0)||
    years<1||years>6||annual<minSalOf(B.y)||![-10,0,10].includes(gate))return null;
  const {b,tid,y,sign,limit,current,review}=B, t=team(tid);
  const total=annual*years+bonus, charge=bonus+comp;
  if(!Number.isSafeInteger(total+comp))return null;
  const share=Math.round(bonus/years), amount=annual+share;
  // Replacing the 40th contract need not add the full new salary to the cap.
  const marginal=c=>Math.max(0,amount-(c.room-c.cap+c.base));
  const pay=current.base+marginal(current), approvalPay=review.base+marginal(review);
  const approval=capApprovalRange(t,approvalPay,review.base,y);
  const hard=!!approval&&approval.pay>approval.lim, small=!!approval&&!hard&&capApprovalSmall(approval);
  const maxPay=finAnnualLimit(B,share,charge);
  const levies=capLevies(tid,{...b.ci,pay},y,b.cashBase);
  const impact=capOwnerImpact(t,levies.taxable,b.ci.cap,levies.n);
  const delta=annual+charge+levies.tax+levies.fee-b.levies.tax-b.levies.fee;
  const ticket=Math.round((b.ticketLeft||0)*gate/100);
  const close=finProjectedClose(t,y,{I:b.I+ticket,E:b.E+delta,capital:b.capital,cash:b.cashBase,
    cap:b.cap,ear:b.ear,loanRep:b.loanRep,levies,pay});
  const first=annual+charge, leftS=sign-first, leftP=limit-approvalPay;
  // Move the uncovered amount (or the whole bonus if already funded).
  // Whole millions keep both the guarantee and the cap charge unchanged.
  // One year of the increase is still due this season.
  const raise=years<=1?0:leftS<0?Math.ceil(-leftS/(years-1)):Math.floor(bonus/years);
  const rest=bonus-raise*years;
  const split=raise>0&&rest>=0?{annual:annual+raise,bonus:rest}:null;
  const schedule=[{y,cap:current.cap,pay,out:annual+charge}];
  for(const row of B.future.slice(0,years-1)){
    schedule.push({y:row.y,cap:row.cap,pay:row.base+Math.max(0,amount-row.k40),out:annual});
  }
  return {annual,years,bonus,comp,total,charge,share,amount,pay,approvalPay,approval,hard,small,maxPay,levies,impact,delta,ticket,close,schedule,
    first,leftS,leftP,split,shortS:leftS<0,shortP:leftP<0,capRoom:b.ci.cap-pay,end:close.returns.endCash};
}

/* A league comparison is public information only. The active cap is public.
   Revenue, parent payments, cash and debt come from the last CLOSED ledger,
   never the current cash, private budget, plan or trust of another club. */
function finLeagueRows(){
  const y=sponSeason(), h=y<=finFirstYear()?null:finSeasonBook(y-1);
  return G.teams.map(t=>{
    const tid=t.id, f=h?.fins?.[tid], ci=capInfo(tid);
    const parent=Array.isArray(f?.inc)?sum(f.inc.filter(x=>finCatI(x[0])==='par').map(x=>x[1])):null;
    const own=f?.ownRev??(parent==null?null:sum(f.inc.map(x=>x[1]))-parent);
    return {tid,y,pay:ci.pay,cap:ci.cap,floor:ci.floor,over:ci.over,own,parent,
      recurring:finRecurringIncome(f),cash:Number.isFinite(f?.cash)?Math.round(f.cash):null,debt:f?.debt??null,tax:f?.tax??null};
  });
}
