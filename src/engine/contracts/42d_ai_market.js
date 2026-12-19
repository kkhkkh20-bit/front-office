/* Decisions for the real market. Ratings alone miss a high-performing
   regular, while a handful of good games is too small a sample. faExpWar
   uses up to three seasons, regresses the result and discounts older players. */
function aiCoreGrade(p){
  if(WORLD_BUILD||!p||p.foreign||p.age>33)return 0;
  const o=ovr(p),w=faExpWar(p)??0;
  return o>=62||w>=4?2:o>=60||o>=54&&w>=3?1:0;
}
function aiCashFree(t){
  return Math.floor((t.cash||0)-b3Hold(t)-(t.optDue||0));
}
function aiMarketReady(t){
  return !WORLD_BUILD&&t.id!==ME()&&aiCashFree(t)>0&&!G.ownership?.clubs?.[t.id]?.review&&
    !(G.last?.y===sponSeason()-1&&G.last.fins?.[t.id]?.cash<0);
}
/* This pass is after service credit, before declaration. Give every club
   at most one more chance to KEEP a performer it did not negotiate with,
   never a second set of rounds after the player walked away. */
function aiCoreWindow(p){
  if(p.foreign||p.extNext||extDoneNow(p)||p.prospect||p.ys||p.joinY>G.year||p.age>33||
     p.extCounter||p.ctFree===G.year||p.cOpt&&!p.cOpt.used||p.pOut&&!p.pOut.used)return false;
  if(p.faC||p.ext)return p.yrs===1;
  const y=faSvc(p)-(p.svc||0);
  return y===1||y===0;
}
function aiCoreRoom(t,p,years){
  const sy=G.year+1,id=t.id;
  if(sponSeason()!==sy)return 0;
  // The departing salary already counts. Replace it exactly, including
  // any other extensions, retained pay, dead cap and the fortieth salary.
  return b3Quote(id,()=>{
    const r=b3Of(id);
    if(!r||r.fy!==sy)return 0;
    const bids=faOpenBids(id),funds=signFunds(id);
    const base=capPayWith(id,null,null,sy,null,bids).tot,limit=b3PayrollLimit(r);
    const fits=a=>{
      if(b3RenewChange(p,a,sy)>Math.max(0,funds))return false;
      const pay=capPayWith(id,p.id,a,sy,null,bids).tot;
      return pay<=limit&&!aiCapTake(id,pay,base,sy)?.hard;
    };
    let lo=0,hi=1+Math.floor(Math.min(faTop(),vetExtLimit(p,years))/5);
    while(hi-lo>1){
      const h=(hi+lo)>>1;
      if(fits(h*5))lo=h;else hi=h;
    }
    return lo*5;
  });
}
function aiCoreRetention(all,done,only,tried){
  if(WORLD_BUILD||sponSeason()!==G.year+1)return;
  for(const t of G.teams){
    if((only!=null&&t.id!==only)||!aiMarketReady(t)||planOf(t)==='tight')continue;
    const id=t.id;
    const pool=all.filter(p=>p.team===id&&!tried.has(p.id)&&aiCoreWindow(p))
      .map(p=>({p,g:aiCoreGrade(p)})).filter(x=>x.g)
      .sort((a,b)=>b.g-a.g||ovr(b.p)-ovr(a.p)||a.p.id-b.p.id);
    if(!pool.length)continue;
    withRng(rngHash('core-extension',G.year,id),()=>{
      for(const {p,g} of pool){
        if(planOf(t)==='build'&&p.age>=30||milOn(p,faAssessDay())||woExtNo(p,id)||relNoTalk(p,id))continue;
        const early=!p.faC&&!p.ext&&faSvc(p)-(p.svc||0)===1;
        const priority=(early?.62:.32)+(g===2?.18:0)+(t.mode==='contend'?.08:0);
        if(u01('keep:'+G.year+':'+id,p.id)>=priority)continue;
        const years=Math.max(extMinY(p),p.age<=28?4:p.age<=31?3:2);
        const max=aiCoreRoom(t,p,years);
        if(max<minSalOf(G.year+1))continue;
        const price=extDemandAll(p,years,id);
        if(price*.98>max||price>(extRiskOn()?aiExtLimit(p,years):extParts(p,years).expFA*1.10))continue; /* 12-19: same age limit as the winter pass */
        const deal=aiExtNeg(p,t,years,max-p.sal,tried);
        if(!deal)break;
        const terms=aiExtTerms(p,t,deal.a,years),annual=terms?.annual??deal.a;
        if(annual>max)break;
        p.extNext={annual,years,...(terms?{terms}:{})};
        woSalRaise(p,annual);
        extCutMood(p,annual,p.sal);extMark(p);
        if(hasAgent(p)){
          agRelAdd(agentOf(p),3,`${p.name} 다년계약`,id);
          agDealAdd(p,id);agMemSet(agentOf(p),id,'ok',p.id);
        }
        relNegOut(p,id,'ok',annual,years);
        story(p,`비FA 다년계약 ${years}년 연 ${money(annual)} (${tshort(id)})`,'move');
        done.push({p,t,d:annual,years,core:1});
        wire('계약',`${tname(id)}, ${p.name}와 FA 전 ${years}년 총 ${money(annual*years)} 다년계약 합의`,{tid:id,ref:p.id});
        break;
      }
    });
  }
}

/* A serious bidder may come in just behind an expensive incumbent. The
   agent still chooses among offers using the usual score (team, home,
   money, years). A rival bid never raises the private maximum on its own.
   An annual offer here is the guaranteed average, including the bonus. */
function aiStarPlan(t,p,grade){
  const home=p.faFrom===t.id,tar=faTgt(t,p),plan=planOf(t);
  if(!grade||!aiMarketReady(t)||plan==='tight'||plan==='build'&&p.age>=29||
     (!home&&!tar&&needScore(t.id,p)<=0)||home&&(woActive(p,t.id)||relNoTalk(p,t.id)))return null;
  const push=tar||home||plan==='win'||plan==='star'||t.mode==='contend';
  return (grade===2?.08:.05)+(push?.04:0);
}
// Reward a priority fit once, inside the club's private valuation. rec.w
// stays a scout estimate. The premium is never compounded between rounds.
function aiStarValue(t,p,rec,base){
  if(!rec||!faRzOn())return base;
  const premium=aiStarPlan(t,p,aiCoreGrade(p));
  if(!premium)return base;
  // A fit premium is already in the scout quote. Only apply any excess.
  const uplift=Math.max(1,(1+premium)/(1+(rec.wFit||0)));
  const worth=faWorth(t,p,rec.y||p.ask.years);
  const ceiling=Math.min(salCeil(),vetValue(p,rec.y||p.ask.years),worth*1.12);
  return Math.max(base,Math.floor(Math.min(base*uplift,ceiling)/5)*5);
}
function aiStarQuote(t,p,rec,mine,best,grade){
  if(!aiStarPlan(t,p,grade))return null;
  // A shorter term can fit a small signing budget.
  const base=faRzW(t,p,rec);
  const max=Math.floor(Math.min(base,salCeil(),vetValue(p,rec.y||p.ask.years))/5)*5;
  if(max<minSalOf(sponSeason()))return null;
  const ask=p.ask.annual;
  if(!best&&ask>max*1.35)return null;
  const limit=p.age<=29?5:p.age<=31?4:p.age===32?3:2;
  const first=mine?.years||clamp(rec.y||p.ask.years,1,limit);
  const spans=[first];
  if(best&&first<limit)spans.push(first+1);
  if(!mine&&first>2)spans.push(first-1);
  if(!mine&&first>=4)spans.push(2);
  let alt=null;
  for(const years of spans){
    const wanted=best?faRzEq(best,years):Math.min(ask,base);
    const step=best?1.02+.02*u01('star-step:'+G.day+':'+t.id,p.id):.94;
    const target=Math.min(max,round5(wanted*step));
    const minimum=Math.max(minSalOf(sponSeason()),(mine?.annual||0)+5,
      Math.ceil(best?wanted*(mine?1:.91):Math.min(ask,max)*.83));
    if(target<minimum)continue;
    const fits=a=>{
      const o={annual:a,years};
      return faAiCapOk(t.id,p,o)&&!faFundsCheck(p,o,t.id);
    };
    let annual=target;
    if(!fits(annual)){
      // Quoted bonus rounding may move a boundary by a few million.
      // Approve only an amount actually checked by both signing gates.
      const low=Math.ceil(minimum/5)*5;
      if(low>=target||!fits(low))continue;
      let a=low/5,b=target/5;
      while(b-a>1){const m=(a+b)>>1;if(fits(m*5))a=m;else b=m;}
      annual=5*a;
    }
    const quote={annual,years};
    if(!best||offScore(quote)>offScore(best))return quote;
    if(!mine&&(!alt||offScore(quote)>offScore(alt)))alt=quote;
  }
  return alt;
}
// Give a good fit one early look before smaller offers tie up the
// signing budget. This is an invitation, not a contract or a raise.
function aiStarScout(t,p,day){
  if(!faRzOn()||p.foreign||!p.ask)return false;
  const since=day-G.fa.openDay;
  if(since<0||since>2||since!==Math.floor(u01('star-scout-day:'+G.year+':'+t.id,p.id)*3))return false;
  const grade=aiCoreGrade(p);
  if(!grade||!aiStarPlan(t,p,grade))return false;
  if(faTgt(t,p))return true;
  const push=p.faFrom===t.id||planOf(t)==='win'||planOf(t)==='star'||t.mode==='contend';
  return u01('star-watch:'+G.year+':'+t.id,p.id)<(grade===2?.68:.40)+(push?.22:0);
}
function aiStarPursuit(t,p,rec,mine,best,grade,day,ev){
  if(!grade||!rec||mine?.terms||mine?.fold>day||rec.rd!=null&&day-rec.rd<2)return false;
  const quote=aiStarQuote(t,p,rec,mine,best,grade);
  if(!quote)return false;
  // Keep the ordinary interest roll, the agent's deadline and the
  // two-day response interval. No extra slot on the game RNG.
  if(u01('star-bid:'+day+':'+t.id,p.id)>(mine?0.96:best?0.89:0.78))return false;
  const kind=best&&offScore(quote)>offScore(best)?'raise':'open';
  if(!faRzOfferSet(p,t,quote.annual,quote.years,day,kind,ev))return false;
  rec.rd=day;delete rec.out;
  return true;
}

/* Weekly import search. Use the same estimate and visibility as the
   purchasing club. A scout's unconfirmed name, temporary replacement or
   candidate who promised to wait is never an available roster spot. */
function aiImportShortlist(tid,isP,contested){
  const list=[];
  for(const id of G.fmarket||[]){
    const q=G.players[id];
    if(!q||q.team!=null||q.fge||q.foreign!=='용병'||q.isP!==isP||
        !Number.isFinite(q.ask)||q.ask<=0||!fKnows(tid,q)||q!==contested&&foHeld(q))continue;
    list.push({q,score:fScoreBy(tid,q)});
  }
  return list.sort((a,b)=>b.score-a.score||a.q.id-b.q.id);
}
function aiImportPending(tid,pid){
  return (G.fmarket||[]).some(id=>{
    const q=G.players[id],cut=q?.fneg?.cut;
    return cut?.tid===tid&&cut.up===pid&&foHeld(q);
  });
}
function aiWinterSwapOk(t,p){
  const id=t.id,sy=sponSeason(),free=aiCashFree(t);
  if(free<=0||G.ownership?.clubs?.[id]?.review||p.ftmp||p.joinY>sy||
    p.fMulti>sy||p.fCtY>sy||p.fjD!=null&&G.day-p.fjD<21||aiImportPending(id,p.id))return false;
  if(id===G.user&&!G.unemp&&G.contract&&!G.contract.done&&G.contract.foreignEnd?.includes(p.id))return false;
  return (foreignCommitSalary(p,sy)||0)+fDeadOf(id,sy)<=free*.30;
}
function aiWinterUpgrade(t,contested){
  const id=t.id,sy=sponSeason(),free=aiCashFree(t);
  if(free<=0||G.ownership?.clubs?.[id]?.review)return null;
  if(rosterN(id)-(foreignOf(id).length-fStayOf(id).length)>ROSTER_MAX)return null;
  const active=fStayOf(id).filter(p=>p.foreign==='용병');
  if(active.length<fMaxYB(id)||active.some(p=>p.fjD===G.day))return null;
  const byRole=new Map();
  let top=null;
  for(const p of active){
    if(!aiWinterSwapOk(t,p))continue;
    if(!byRole.has(p.isP))byRole.set(p.isP,aiImportShortlist(id,p.isP,contested));
    const old=ovr(p);
    for(const {q,score} of byRole.get(p.isP)){
      if(fAiEst(id,q)<old+5||q.ask>fNewCap()||foreignCheck(id,q,p.id))continue;
      const gain=score-old;
      if(!top||gain>top.gain||gain===top.gain&&q.id<top.q.id)top={p,q,gain};
      break;
    }
  }
  return top;
}
function aiImportInSeason(tid,p,contested){
  for(const {q} of aiImportShortlist(tid,p.isP,contested)){
    const check=q.ask<=fNewCap()?q:{...q,ask:fNewCap()};
    if(!foreignCheck(tid,check,p.id))return q;
  }
  return null;
}
/* A contender can spend its last swap on a genuine late upgrade when
   injury insurance will soon expire. The normal early-season +8/+12
   discipline and protection of productive starters remain intact. */
function aiImportRunIn(tid,p,q,h){
  if(!q||!h||G.day<KD(6,1)||G.day>foreignDL()||p.ftmp||p.injOut>0||
     (p.isP?(h.outs||0)<120:(h.pa||0)<160))return false;
  const left=fReplLeft(tid);
  if(!left||left===1&&G.day<KD(8,1))return false;
  const gap=left>1?6:8;
  if(fScoreBy(tid,q)<ovr(p)+gap||fAiEst(tid,q)<ovr(p)+gap)return false;
  const t=team(tid),rank=standingsNow().findIndex(r=>r.tid===tid)+1;
  if(!rank||raceEqT(tid,rank)>5||planOf(t)==='tight'||!aiMarketReady(t))return false; /* two leagues: in a league playoff place (plan stage 4) */
  return aiCashFree(t)>=Math.round(Math.min(fNewCap(),q.ask)*remainFrac(tid));
}

/* A club with every slot filled can still be the second bidder. Check
   its OWN shortlist and its own incumbent. Never use another team's
   replacement or bid for someone the scout has not found. */
function aiImportChallenge(t,q){
  const id=t.id;
  if(WORLD_BUILD||!foreignOpen()||q.foreign!=='용병'||q.team!=null||q.fge||
     !fKnows(id,q)||foOtherBid(id,q)||G.ownership?.clubs?.[id]?.review||
     aiCashFree(t)<=0||fAiEst(id,q)<59)return null;
  if(period()!=='season'){
    const pair=aiWinterUpgrade(t,q);
    return pair?.q===q?pair.p.id:null;
  }
  if(G.day<=G.cal.open+30||!fReplLeft(id)||planOf(t)==='tight')return null;
  const active=fStayOf(id).filter(p=>p.foreign==='용병');
  if(active.length<fMaxYB(id)||active.some(p=>p.fjD===G.day))return null;
  for(const p of active.sort((a,b)=>ovr(a)-ovr(b)||a.id-b.id)){
    if(p.isP!==q.isP||p.ftmp||p.injOut>0||p.fMulti>G.year||p.fCtY>G.year||
       p.fjD!=null&&G.day-p.fjD<21||aiImportPending(id,p.id))continue;
    const h=seasonTotal(p,G.year,'1군');
    if(h&&(p.isP?h.outs>=90&&pRate(h).era<=4:h.pa>=120&&bRate(h).ops>=.800))continue;
    if((aiFoSwap(id,p,false,true,q)||aiImportRunIn(id,p,q,h))&&aiImportInSeason(id,p,q)===q)return p.id;
  }
  return null;
}
