// Optional extension for measure-longrun-1212.cjs. Adapt check-balance.cjs
// proR to the current founding draft and daily runner. Only replace the user
// seat's recommendations and bids. Keep all negotiation attempts, deadlines,
// rejections and stoppages. There are no forced signings or calendar skips.
// Set CLUB_AI_TRADES=1 to add a manual trade attempt every four weeks.
const clubUserTrading=process.env.CLUB_AI_TRADES==='1';
const clubUserYears=new Map();
function clubUserStats(){
  if(!clubUserYears.has(G.year))clubUserYears.set(G.year,{draft:0,imports:0,won:0,offers:0,teams:[],
    ...(clubUserTrading?{tradeBids:0,trades:0}:{})});
  return clubUserYears.get(G.year);
}
const clubUserBest=fdBest;
fdBest=function(tid,auto){
  if(WORLD_BUILD||tid!==G.user||G.fd?.picks[G.fd.cur]?.tid!==tid)return clubUserBest(tid,auto);
  const {c,cp,cap}=fdCtx(tid);
  let best=null, high=-Infinity;
  for(const id of G.fd.pool){
    const p=G.players[id];
    if(!p?.fdPool)continue;
    const s=fdSeenBy(tid,p), o=s.an*.6+s.sc*.4;
    const estimate=p.age<=25?o+.35*Math.max(0,s.pot-s.o):o-1.2*Math.max(0,p.age-31);
    const k=fdSlot(p), target=FD_TGT[k]||1, n=c[k]||0;
    let v=Math.pow(Math.max(0,estimate-34),1.7)*(n<target?1.3:n<target+2?.8:.4);
    if(cp+p.sal>cap)v*=.2;
    if(isAway(p))v*=.5;
    if(v>high){ best=id; high=v; }
  }
  if(best!=null)clubUserStats().draft++;
  return best;
};
function clubUserMarket(stats){
  const tid=G.user, F=G.fa;
  if(foreignOpen()&&fNeed(tid)){
    const list=(G.fmarket||[]).map(id=>G.players[id]).filter(q=>q&&q.team==null&&!q.fge&&
      fKnows(tid,q)&&!foreignCheck(tid,q)&&!(q.fneg?.cool>G.day))
      .map(q=>({q,v:fScout(q).mid})).filter(x=>x.v!=null).sort((a,b)=>b.v-a.v);
    let tries=0;
    for(const {q} of list){
      const need=fNeed(tid);
      if(!need||tries>=14)break;
      if(q.foreign!==need.kind||need.isP!=null&&need.isP!==q.isP||foreignCheck(tid,q))continue;
      const cap=foCap(q), g=Math.round(cap*.9/USD)*USD;
      tries++; stats.imports++;
      if(foOffer(q.id,g,cap-g,false).ok)stats.won++;
    }
  }
  if(!F||F.closed||G.day<F.openDay||capPay(tid)>=capOf(sponSeason())*.9)return;
  const list=F.pool.map(id=>G.players[id]).filter(q=>q&&q.team==null&&!q.foreign&&q.ask&&
    !faOutBlocked(tid,q)&&!F.offers?.[q.id]).map(q=>({q,v:scoutReport(q)?.cur})).filter(x=>x.v!=null);
  for(const {q} of list.sort((a,b)=>b.v-a.v)){
    const offer={annual:round5(q.ask.annual*1.05),years:q.ask.years};
    if(faFundsCheck(q,offer)||faCapCheck(q,offer)?.ok===false)continue;
    stats.offers++;
    faNegotiate(q.id,offer);
    break;
  }
}
// One ordinary offer per 28 days. Look for an upgrade rated poorly in the
// position table, use the public scout estimate, and consult the same noisy
// green light as tradeMood. Never redraw rejections or waive approval.
function clubUserTrades(stats){
  if(!tradeOpen()||stats.trades>=5||stats.quote!=null&&G.day-stats.quote<28)return;
  stats.quote=G.day;
  const tid=G.user, club=team(tid), mine=startersOf(tid), ranks=slotRanks(tid);
  const bench=domestic(tid).filter(p=>!mine.has(p.id)&&tradeEligible(p))
    .map(p=>({p,v:ovr(p)})).filter(x=>x.v>=43).sort((a,b)=>b.v-a.v).slice(0,12);
  if(!bench.length)return;
  const targets=G.teams.filter(t=>t.id!==tid).flatMap(t=>domestic(t.id))
    .filter(p=>tradeEligible(p)&&p.age<=33&&!tradeCool(p.team,[p.id]))
    .map(p=>{const r=ranks[pSlot(p)], value=scoutReport(p)?.cur;
      return {p,grade:(value??0)-(r?.v??100)+.4*((r?.rank??0)-5)-.6*Math.max(0,p.age-31)};})
    .filter(v=>v.grade>3).sort((a,b)=>b.grade-a.grade).slice(0,14);
  const cash=club.cash>=7000?[0,500]:[0], matches=[];
  rosterMemoOn();
  try{slotsHold(()=>{
    for(const {p:q,grade} of targets)for(const {p,v} of bench)for(const fee of cash){
      const give=[p.id], get=[q.id];
      const ev=evalTrade(q.team,give,get,fee,null);
      if(!(trMoodRead(q.team,ev).x>=3)||ev.pkGate||ev.capT?.hard)continue;
      if(!tradePreflight(q.team,give,get,fee,null,true,false,false).ok)continue;
      const price=Math.max(0,v-45)*.2+Math.max(0,26-p.age)*.45+fee/500;
      matches.push({tid:q.team,give,get,fee,score:grade-price});
    }
  });}finally{rosterMemoOff();}
  const m=matches.sort((a,b)=>b.score-a.score)[0];
  if(!m||m.score<=0)return;
  stats.tradeBids++;
  const reply=proposeTrade(m.tid,m.give,m.get,m.fee);
  if(reply.ok)stats.trades++;
}
const clubUserAdvance=advance;
advance=function(mode,...args){
  if(mode==='day'&&!WORLD_BUILD&&!G.unemp){
    for(const k of ['domfa','ownct','fhire'])if(autoOn(k))autoSet(k,false);
    const stats=clubUserStats();
    if(!stats.teams.includes(G.user))stats.teams.push(G.user);
    if(G.day===G.cal.open){
      stats.opening=G.user;
      stats.hard=HARD();
      stats.soft=SOFT();
    }
    if(stats.last==null||G.day-stats.last>=7||G.day===G.fa?.openDay&&stats.last!==G.day){
      stats.last=G.day;
      clubUserMarket(stats);
      if(clubUserTrading)clubUserTrades(stats);
    }
  }
  return clubUserAdvance.call(this,mode,...args);
};
function measurementSeason(){ return clubUserYears.get(G.year-1); }
