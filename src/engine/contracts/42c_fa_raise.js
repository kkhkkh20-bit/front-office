/* ===== FA raise market (owner 11-26: FM-like, player-centred bidding) =====
 The player's agent runs the market. Clubs first register interest; a club only makes an opening price once the ask is within its own valuation
 (or its owner wants the player badly and has waited). The first real offer starts the bidding: clubs that are behind raise over the following days
 (at most one raise per club every 2 days, never above their own valuation), the player does not sign while raises are still coming in, and urgent
 agents may set a deadline. Rival offers are relayed to us when we registered interest or bid; agents leak to the press; fans react when a home
 star leaves or a big name arrives. Same rules for AI clubs and us (only the inbox/news is user-facing).
 Gate: F.rzV===1, set when the market is created outside buildWorld after the first processed day (G.aiTruth). buildWorld keeps the old path, so a
 new-game world is unchanged. Randomness: main R() calls in faDayRun stay where they were; every new draw runs under withRng(rngHash(...)).
 State G.fa.rz: it[pid][tid]={d,w,wd,rd,out,u} interest (u: ours), st[pid] first real offer day, lr[pid] last raise {d,tid,a,y}, n[pid] raises,
 dl[pid] agent deadline, log[pid] market messages, rl[pid] last relay day, mp[pid] press leak done, uo[pid] our last seen offer score, pt pitched ids. */
function faRzOn(){ const F=G.fa; return !(WORLD_BUILD>0)&&!!F&&F.rzV===1&&!F.closed; }
function faRzS(){ const F=G.fa; const Z=F.rz=F.rz||{}; for(const k of ['it','st','lr','n','dl','log','rl','mp','uo'])Z[k]=Z[k]||{}; Z.pt=Z.pt||[]; return Z; }
function faRzInit(){ const F=G.fa; if(!F||WORLD_BUILD>0||!G.aiTruth||F.rzV!=null)return; F.rzV=1; faRzS(); }
/* Old save with a winter in progress: move it onto the raise market. Existing bids stay bids, our live offers and starred FAs become our interest. Idempotent, no RNG */
function faRzMigrate(){ const F=G.fa; if(!F||F.closed||F.rzV!=null||!Array.isArray(F.pool)||!F.ai)return 0; F.rzV=1; const Z=faRzS(); let n=0;
  for(const id of F.pool){ const p=G.players[id]; if(!p||p.team!=null)continue; const I=Z.it[id]=Z.it[id]||{};
    for(const k of Object.keys(F.ai[id]||{})){ if(!I[k]){ I[k]={d:G.day}; n++; } }
    if(!G.unemp&&G.user!=null&&(F.offers&&F.offers[id]||(G.shortlist||[]).includes(+id))&&!I[G.user]){ I[G.user]={d:G.day,u:1}; n++; }
    if(Object.keys(F.ai[id]||{}).length||F.offers&&F.offers[id])Z.st[id]=G.day; }
  return n; }
/* ---- Ask: about 5-10억 per expected WAR (owner 11-26), by age, injury record and positional scarcity ---- */
function faRzInjN(p){ const d0=G.day-3*365; return (p.injHist||[]).filter(h=>Number.isFinite(h.d)&&h.d>=d0&&(h.days||0)>=10).length; }
/* positional scarcity like faSD (clubs whose starter he would replace vs similar FAs left), but without the ask-based room check so the ask never feeds on itself */
function faRzScar(p){ const sl=pSlot(p); const d=G.teams.filter(t=>t.id!==ME()&&t.id!==p.faFrom&&!t.indie&&t.cash>-3000&&needScore(t.id,p)>0&&((faRanks(t.id)[sl]||{}).rank||0)>=4).length; return clamp(1+.06*(d-(faSupply(p)+1)),.9,1.2); }
function faRzPerWar(p){ const a=p.age, af=a<=27?1.2:a<=29?1.1:a<=30?1:a<=31?.92:a<=33?.85:a<=34?.78:.7;
  const n=faRzInjN(p), jf=n===0?1.04:n===1?1:n===2?.92:.84;
  let sf=1; try{ sf=faRzScar(p); }catch(e){} const sl=pSlot(p); sf*=sl==='C'||sl==='SS'?1.05:sl==='SP'?1.03:1;
  return clamp(750*af*jf*sf,500,1000)*ecoIdx(sponSeason()); }
/* the WAR price weighs 60% against the market price (mktPrice: what clubs would pay), kept within 75-135% of the market so thin records do not explode */
function faRzAskAdj(p,mkt){ if(p.foreign||p.team!=null||!faRzOn()||!(G.fa.pool||[]).includes(p.id))return mkt; const e=faExpWar(p); if(e==null)return mkt;
  return clamp(e*faRzPerWar(p)*.6+mkt*.4,mkt*.75,mkt*1.35); }
/* ---- Club valuation: normal/easy read the player through their scouts (fixed error per club/winter/player); hard after the first day sees the truth ---- */
function faRzW(t,p,rec){
  // A new signing, departure or compensation pick can close or reopen the job
  // on the same day. Honor a legacy quote on its issue date.
  const live=aiRecruitOn(t.id), stamp=G.mvN||0;
  if(rec&&rec.wd!=null&&G.day-rec.wd<7&&(!live||rec.wmv===stamp||rec.wmv==null&&rec.wd===G.day))
    return aiStarValue(t,p,rec,Math.min(rec.w,salCeil(),vetValue(p,rec.y??p.ask.years)));
  const quote={};
  let w=faWorth(t,p,rec?.y,quote); if(!(HARD()&&G.aiTruth)){ const sd=clamp(.05*(t.scoutSd||6)/6,.025,.09); w*=1+clamp(hn('rzW'+t.id+':'+(G.fa.y0??G.year),p.id),-2,2)*sd; }
  w=Math.min(round5(w),vetValue(p,rec?.y??p.ask.years),salCeil()); if(rec){ rec.w=w; rec.wd=G.day; if(live){rec.wmv=stamp;rec.wFit=quote.fit||0;} }
  return aiStarValue(t,p,rec,w);
}

function faRzEq(o,y){ return offScore(o)/(1+.06*(y-1)); } /* annual at y years worth the same as offer o (offScore) */
function faRzLog(id,t){ const Z=faRzS(); const L=Z.log[id]=Z.log[id]||[]; L.push({d:G.day,t}); if(L.length>8)L.splice(0,L.length-8); }
function faRzUserIn(p){ if(G.unemp||G.user==null)return false; const Z=faRzS(), I=Z.it[p.id]||{}; return !!I[G.user]||faOfferLive(p.id)||p.faFrom===G.user; }
function faRzBest(p,ex){ const F=G.fa, ai=F.ai[p.id]||{}; const L=Object.entries(ai).filter(([k,o])=>o&&+k!==ex).map(([k,o])=>faAiQuote(k,o)); if(ex!==G.user&&!G.unemp&&faOfferLive(p.id)){ const u=F.offers[p.id]; L.push({tid:G.user,annual:u.terms?u.terms.annual+Math.round((u.terms.bonus||0)/Math.max(1,u.years||1)):u.annual,years:u.years}); }
  let b=null; for(const o of L)if(!b||offScore(o)>offScore(b))b=o; return b; }
/* interest registration by an AI club (faDayRun interest roll passed): the bid it computed becomes its private plan, nothing public yet */
function faRzInterest(p,t,B,day){ const Z=faRzS(); const I=Z.it[p.id]=Z.it[p.id]||{}; if(I[t.id])return; I[t.id]={d:day,y:B.years,a:B.annual}; faRzW(t,p,I[t.id]); }
function faRzOfferSet(p,t,a,y,day,kind,ev){ const F=G.fa, ai=F.ai[p.id]||(F.ai[p.id]={}); const prev=ai[t.id], years=Math.max(prev?.years||0,y); const o={annual:Math.min(round5(a),salCeil(),vetValue(p,years)),years}; if(prev&&(prev.terms||offScore(o)<=offScore(prev)))return false; if(!faAiCapOk(t.id,p,o)||!aiFaBidFunds(t.id,p,o,true))return false;
  ai[t.id]=prev?{...prev,...o}:o;
  aiHoldPayment(t.id,p,ai[t.id]); if(delegateAiOffice&&t.id===G.user)ai[t.id].auto=true; const B=ai[t.id];
  if(!prev){ const r=offScore(B)/(faWantFor(p,t.id)*.97); agOfferRel(agentOf(p),r,t.id,p.name,p.id); if(r<1){ B.rounds=1; B.d0=day; } }
  const Z=faRzS(); if(Z.st[p.id]==null)Z.st[p.id]=day; if(kind==='raise'){ Z.n[p.id]=(Z.n[p.id]||0)+1; Z.lr[p.id]={d:day,tid:t.id,a:B.annual,y:B.years}; } else if(!Z.lr[p.id]||Z.lr[p.id].d<day)Z.lr[p.id]={d:day,tid:t.id,a:B.annual,y:B.years,o:1};
  faRzLog(p.id,`${tname(t.id)} ${kind==='raise'?'조건 올림':'첫 제시'}: ${faRzVague(B)}`); ev.push({tid:t.id,a:B.annual,y:B.years,kind}); return true; }
// At the end of an auction the best offer may be only one salary step
// below our ceiling. A contender can still bid that last step. Check both
// budgets before making a smaller raise, including the compensation bill.
const aiFaNextStep=eq=>(Math.floor((eq+1e-7)/5)+1)*5;
function aiFaCounter(t,p,best,y,W,chase){
  const eq=faRzEq(best,y), step=rnd(1.02,1.06);
  if(!chase)return eq*step;
  return aiFaCounterPrice(t,p,eq,y,W,eq*(step+.02));
}
function aiFaCounterPrice(t,p,eq,y,W,wanted){
  const high=Math.floor(Math.min(W,salCeil(),vetValue(p,y))/5)*5;
  const first=aiFaNextStep(eq);
  if(first>high)return Infinity;
  const bid=Math.min(high,Math.max(first,round5(wanted)));
  const canPay=annual=>{
    const offer={annual,years:y};
    return faAiCapOk(t.id,p,offer)&&aiFaBidFunds(t.id,p,offer);
  };
  if(canPay(bid))return bid;
  // If even the smallest increase is unfunded, the longer term can still
  // compete at a lower annual cost. Check both budgets again at that term.
  return first<bid&&canPay(first)?first:Infinity;
}
// A three-year bidder can lose to a four-year offer despite valuing the
// player more per year. Match at most one extra year if the rival and the
// player both want that term. Never cut our annual amount to win on length.
function aiFaMatchTerm(t,p,best,y,W){
  const years=y+1;
  if(p.age+years-1>34||years>(p.age<=29?5:4)||!(best.years>=years&&p.ask?.years>=years)||
     !aiFaChase(t,p,years))return null;
  const prev=G.fa.ai[p.id]?.[t.id];
  const annual=Math.max(prev?.annual||0,aiFaNextStep(faRzEq(best,years)));
  if(annual>Math.min(W,salCeil(),vetValue(p,years)))return null;
  const offer={annual,years};
  return faAiOk(t.id,p,offer,true)?offer:null;
}
function aiFaRaise(t,p,best,y,W,chase,chance,rec,day,ev){
  let annual=aiFaCounter(t,p,best,y,W,chase), years=y;
  if(annual>W){
    const longer=chase&&aiFaMatchTerm(t,p,best,y,W);
    if(!longer){
      if(!rec.out){
        rec.out=1;
        const msg=G.fa.ai[p.id]?.[t.id]?'더 올리지 않음':chase?'조건 한도에 도달':'관심 접음(평가액 초과)';
        faRzLog(p.id,tname(t.id)+': '+msg);
      }
      return;
    }
    ({annual,years}=longer);
  }
  if(R()>=(chase?1:chance))return;
  const prev=G.fa.ai[p.id]?.[t.id], repeat=prev&&aiRecruitOn(t.id);
  if(repeat){
    if(offScore(prev)>=faWantFor(p,t.id)*.97)ctReset(prev);
    const gate=ctGate(prev,ctRoundsMax(agentOf(p)));
    if(gate){if(gate!=='cool')ctFold(prev);return;}
  }
  if(!faRzOfferSet(p,t,annual,years,day,'raise',ev))return;
  if(repeat)ctStep(G.fa.ai[p.id][t.id]);
  rec.rd=day;
  if(chase){rec.y=years;delete rec.out;}
}
// The agent's report can also revise an existing offer. A paper raise that
// cannot be funded would erase a valid standing bid at the next pruning.
function aiFaReportRaise(t,p,prev,best,amount,term,day){
  const Z=faRzS(), I=Z.it[p.id]||(Z.it[p.id]={});
  const rec=I[t.id]||{d:day,y:prev.years};
  if(rec.rd!=null&&day-rec.rd<2)return;
  const W=faRzW(t,p,rec), y=prev.years;
  let bid;
  if(aiFaChase(t,p,y)){
    const annual=aiFaCounterPrice(t,p,faRzEq(best,y),y,W,amount);
    bid=annual<=W?{annual,years:y}:aiFaMatchTerm(t,p,best,y,W);
  }else{
    const limit=Math.floor(Math.min(salCeil(),W,vetValue(p,term))/5)*5;
    bid={annual:Math.min(amount,limit),years:term};
  }
  if(!bid||bid.annual<prev.annual||offScore(bid)<=offScore(prev)||!faAiOk(t.id,p,bid,true))return;
  if(!faRzOfferSet(p,t,bid.annual,bid.years,day,'raise',[]))return;
  ctStep(G.fa.ai[p.id][t.id]);
  rec.y=bid.years;rec.rd=day;delete rec.out;
  I[t.id]=rec;
}
/* daily step per unsigned FA (after the interest rolls): openings, raises, agent deadline, relay to us, press leaks */
function faRzDaily(p,day){ const F=G.fa, Z=faRzS(), id=p.id; if(p.foreign)return; const ai=F.ai[id]||(F.ai[id]={}); const I=Z.it[id]=Z.it[id]||{}; const U=G.unemp?null:G.user; const ev=[];
  for(const k of Object.keys(I)){ if(+k===U)continue; if(!ai[k]&&!faAiOk(+k,p,null))delete I[k]; } /* clubs that can no longer sign him drop out */
  { const uo=U!=null&&faOfferLive(id)?F.offers[id]:null, us=uo?offScore(uo):0; if(uo&&us>(Z.uo[id]||0)+1e-6){ if(Z.uo[id]!=null||Z.st[id]!=null){ Z.lr[id]={d:day,tid:U,a:uo.annual,y:uo.years}; } if(Z.st[id]==null)Z.st[id]=day; if(!I[U])I[U]={d:day,u:1}; } if(uo)Z.uo[id]=us; else delete Z.uo[id]; } /* our own raise also gives rivals two days to answer */
  withRng(rngHash('faRz',id,day),()=>{
    const ag=agentOf(p), sty=ag?ag.style:'self',grade=aiCoreGrade(p);
    const run=(k,offer,fn)=>{
      if(+k!==U)return fn();
      if(faDelegateBid(p,offer))return withRng(rngHash('delegateFaRaise',G.year,day,id,U,!!ai[k]),()=>withDelegateAiOffice(fn));
    };
    for(const k of Object.keys(I))if(!ai[k])run(k,I[k],()=>{ const t=team(+k); if(!t)return; const rec=I[k],best=faRzBest(p,+k);
      const y=clamp(rec.y||p.ask.years,1,6), chase=aiFaChase(t,p,y);
      if((!best||!chase)&&aiStarPursuit(t,p,rec,null,best,grade,day,ev))return;
      const W=faRzW(t,p,rec), tg=faTgt(t,p);
      if(!best){ const gap=p.ask.annual/Math.max(1,W), wait=day-rec.d; let pr=gap<=1?.5:gap<=1.1?.25:gap<=1.25&&wait>=10?.12:0; if(tg)pr+=gap<=1.35?.2:0; /* the ask is above what we think he is worth: wait for it to fall */
        if(chase&&gap<=1.1)pr=Math.max(pr,chase>=.13?1:.85);
        if(pr>0&&R()<pr){ const a=gap<=1?Math.max(W*rnd(.8,.9),Math.min(W,p.ask.annual*rnd(.92,1))):W*rnd(.86,.94); faRzOfferSet(p,t,a,y,day,'open',ev); } } /* opening price: near the ask, never under 80% of the club's own value (old bid rule), never above it; under a high ask it leaves room to raise */
      else aiFaRaise(t,p,best,y,W,chase,tg?.8:.6,rec,day,ev);
    });
    for(const k of Object.keys(ai))run(k,ai[k],()=>{ const t=team(+k), o=ai[k]; if(!t||!o)return; const best=faRzBest(p,+k); if(!best||offScore(o)>=offScore(best))return;
      const rec=I[k]||(I[k]={d:day}); if(rec.rd!=null&&day-rec.rd<2||o.terms||o.fold>day)return;
      const chase=aiFaChase(t,p,o.years);
      if(!chase&&aiStarPursuit(t,p,rec,o,best,grade,day,ev))return;
      const W=faRzW(t,p,rec);
      aiFaRaise(t,p,best,o.years,W,chase,faTgt(t,p)?.95:sty==='auction'?.85:.75,rec,day,ev);
    }); /* owner 11-27: clubs still willing answer sooner, so the market stays a bidding war while it ends earlier */
    const live=Object.keys(ai).length+(U!=null&&faOfferLive(id)?1:0);
    if(Z.dl[id]==null&&Z.st[id]!=null&&live>=1&&(sty==='hard'||sty==='fast'||agTier(p)==='star'&&sty==='auction')&&R()<.25){ Z.dl[id]=day+ri(4,7); faRzLog(id,`에이전트: ${dsh(Z.dl[id])}까지 최종 조건을 받겠다`); if(U!=null&&faRzUserIn(p))faRzTell(p,`${p.name} 건: ${dsh(Z.dl[id])}까지 답을 주십시오`,`${p.name} 측은 ${dsh(Z.dl[id])}까지 들어온 조건 가운데 가장 나은 곳과 계약하겠다고 합니다. 그 전에 조건을 올리거나 더하실지 정해 주십시오.${faRzStand(p)}`,true); }
    if(ev.length&&U!=null&&faRzUserIn(p))faRzRelay(p,ev);
    if(ev.some(e=>e.kind==='raise')&&U!=null&&faRzUserIn(p)&&!Z.mp[id]&&R()<(sty==='auction'||sty==='hard'?.45:.25))faRzPress(p,ev.filter(e=>e.kind==='raise').slice(-1)[0]); }); }
/* 12-05b playtest: the rival the player actually prefers (faScore: money x club appeal, home, agent), not the richest offer. The agent's 앞섭니다/밀립니다 and our raise use it; AI raises keep faRzBest. No RNG */
function faRzTop(p){ const ai=(G.fa&&G.fa.ai&&G.fa.ai[p.id])||{}; return faBestOf(p,Object.entries(ai).filter(([k,o])=>o&&+k!==G.user).map(([k,o])=>({tid:+k,annual:o.annual,years:o.years})).filter(o=>faAiOk(o.tid,p,o))); }
function faRzStand(p){ const F=G.fa, uo=faOfferLive(p.id)?F.offers[p.id]:null; if(!uo)return ''; const rv=faRzTop(p); if(!rv)return ' 지금은 단장님 제안이 가장 좋습니다.'; const mine={tid:G.user,annual:uo.annual,years:uo.years,...(uo.terms?{terms:uo.terms}:{})}; return faScore(p,mine)>=faScore(p,rv)?' 지금은 단장님 제안이 앞섭니다.':' 지금은 단장님 제안이 밀립니다.'; }
function faRzTell(p,subj,body,imp){ const ag=agNeg(p); const Z=faRzS(); Z.rl[p.id]=G.day; mail(ag.self?p.name:`${ag.name} 에이전트`,subj,body,{imp:!!imp,kind:'FA',ref:p.id,acts:[{l:'조건 올리기',a:'faRaise',v:p.id},{l:'협상실 열기',a:'faOpen',v:p.id},{l:'포기',a:'faQuit',v:p.id}]}); }
/* the agent relays a rival opening/raise: "○○ 구단이 연 X억 4년을 제시했습니다" (club named when the agent trusts us, rel>=40) */
function faRzRelay(p,ev){ const F=G.fa, Z=faRzS(), id=p.id; if(Z.rl[id]===G.day)return; const sl=(G.shortlist||[]).includes(id)||mreqOpen('fa').some(r=>r.data&&r.data.pid===id); if(!F.warned||!F.warned[id]){ if(!faOfferLive(id)&&(sl||p.faFrom===G.user))return; } /* the first rival offer is already announced by the existing FA warning */
  const e=ev[ev.length-1], ag=agNeg(p), named=ag.self||agRel(ag)>=40, who=named?tname(e.tid):'한 구단';
  const t=`${who}이(가) 연 ${money(e.a)} ${e.y}년을 제시했습니다.`; const live=faOfferLive(id);
  faRzTell(p,`${p.name} 건: ${named?tshort(e.tid):'다른 구단'} ${e.kind==='raise'?'조건 올림':'제시'}`,`${t}${faRzStand(p)}${Z.dl[id]!=null?` 결정 기한은 ${dsh(Z.dl[id])}입니다.`:''}\n\n조건을 올리시겠습니까, 계약금·옵션·기간·주전 보장을 더하시겠습니까, 아니면 물러나시겠습니까?`,live&&faRzStand(p).includes('밀립니다'));
  const n=G.fa.neg&&G.fa.neg[id]; if(n){ n.log=n.log||[]; n.log.push({d:G.day,w:ag.self?'선수':'에이전트',t}); } }
/* press leak (언론 플레이): the agent tells reporters about the rival raise to push us */
function faRzPress(p,e){ const Z=faRzS(); Z.mp[p.id]=1; const U=G.user, own=p.faFrom===U; const ttl=own?`${p.name} 측 "${tshort(U)} 성의 부족"…${tshort(e.tid)} 조건 올려`:`${p.name} 영입 경쟁 과열…${tshort(e.tid)} 조건 올려, ${tshort(U)}도 저울질`;
  news('FA',ttl,`${p.name}의 에이전트가 기자들에게 ${tname(e.tid)}이(가) 조건을 올렸다고 흘렸습니다(${faRzVague({annual:e.a,years:e.y})}). ${own?`${tshort(U)} 팬들 사이에서 잔류 협상을 서두르라는 목소리가 나옵니다.`:`${tshort(U)}이(가) 조건을 더 올릴지 관심이 쏠립니다.`}`,own?-1:0,{fanW:.5,ref:p.id,tid:U}); faRzLog(p.id,'에이전트가 언론에 경쟁 조건을 흘렸다'); }
/* signing roll: no decision while raises are still coming in (2 days after the first offer / last raise); a deadline forces it; a quiet market decides a bit faster */
const FA_RZ_WIN=3; /* owner 11-27 keep bidding: 3 days without a decision after the first offer / last raise (was 2) */
function faRzPr(p,day,pr){ const Z=faRzS(), id=p.id; if(Z.dl[id]!=null&&day>=Z.dl[id])return 1; const st=Z.st[id]; if(st==null)return pr; if(day-st<FA_RZ_WIN)return 0; const lr=Z.lr[id]; if(lr&&day-lr.d<FA_RZ_WIN)return 0; const n=Object.keys(G.fa.ai[id]||{}).length+(faOfferLive(id)?1:0); return Math.min(1,pr+(n>=2?.2:.1)); } /* once the raises stop the player decides sooner, sooner still when several clubs bid */
function faRzDlDue(id,day){ const Z=G.fa&&G.fa.rz; return !!(faRzOn()&&Z&&Z.dl&&Z.dl[id]!=null&&day>=Z.dl[id]); }
function faRzQuiet(id){ const Z=G.fa&&G.fa.rz; return !!(faRzOn()&&Z&&Z.rl&&Z.rl[id]===G.day); }
/* weekly: interest from two or more clubs slows the dry-market ask cut (.9 -> .92) */
function faRzCut(id){ if(!faRzOn())return .9; const I=(faRzS().it[id])||{}; return Object.keys(I).length>=2?.92:.9; }
/* agents sometimes pitch first: once a week one agent who trusts us (rel>=45) offers a player nobody has bid on yet and who fits a need of ours */
function faRzPitch(){ if(!faRzOn()||G.unemp||G.user==null)return; const F=G.fa, Z=faRzS(); withRng(rngHash('faRzPitch',F.y0,G.day),()=>{ if(R()>=.5)return;
  const C=F.pool.map(i=>G.players[i]).filter(p=>p&&p.team==null&&!p.foreign&&p.faFrom!==G.user&&!Z.pt.includes(p.id)&&!Object.keys(F.ai[p.id]||{}).length&&!(Z.it[p.id]||{})[G.user]&&!F.offers[p.id]&&ovr(p)>=48&&hasAgent(p)&&agRel(agentOf(p))>=45&&!faOutBlocked(G.user,p)&&needScore(G.user,p)>0).sort((a,b)=>ovr(b)-ovr(a));
  const p=C[0]; if(!p)return; Z.pt.push(p.id); const ag=agentOf(p); faRzLog(p.id,'에이전트가 먼저 영입을 권함');
  mail(`${ag.name} 에이전트`,`${p.name} 영입을 제안드립니다`,`${ag.firm} ${ag.name}입니다. ${p.name}(${posLabel(p)}, ${p.age}세)이 단장님 구단과 잘 맞는다고 봅니다. 지금 요구는 ${p.ask.years}년 연 ${money(p.ask.annual)}입니다. 관심이 있으시면 먼저 말씀해 주십시오.`,{kind:'FA',ref:p.id,acts:[{l:'관심 등록',a:'faInt',v:p.id},{l:'협상실 열기',a:'faOpen',v:p.id}]}); }); }
/* ---- user actions (UI: 관심 등록 / 제시 / 조건 올리기 / 포기; 조건 추가 opens the negotiation window) ---- */
function faRzInt(id){ const F=G.fa, p=G.players[id]; if(!F||F.closed||!p||p.team!=null||G.unemp||!p.ask||!(F.pool||[]).includes(p.id))return '이미 계약했거나 협상할 수 없는 선수입니다.'; const Z=faRzS(), I=Z.it[id]=Z.it[id]||{}; const SL=G.shortlist=G.shortlist||[];
  if(I[G.user]&&!faOfferLive(id)){ delete I[G.user]; const i=SL.indexOf(id); if(i>=0)SL.splice(i,1); faRzLog(id,'우리 구단: 관심 철회'); return `${p.name}에 대한 관심을 거둬들였습니다.`; }
  I[G.user]={d:G.day,u:1}; if(!SL.includes(id))SL.push(id); faRzLog(id,'우리 구단: 관심 등록'); const ag=agNeg(p), n=Object.keys(I).length-1;
  return `${ag.self?p.name:`${ag.name} 에이전트`}: 관심 감사합니다. 지금 요구는 ${p.ask.years}년 연 ${money(p.ask.annual)}입니다.${n?` 다른 구단 ${n}곳도 관심을 보이고 있습니다.`:''} 다른 구단이 제시하면 바로 알려 드리겠습니다.`; }
/* opening price: a feeler a little under the ask (the agent answers through the normal negotiation) */
function faRzOpenO(p){ return {annual:Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),round5(Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),p.ask.annual*.92))),years:p.ask.years}; }
/* raise: beat the best rival offer (agMatchOffer), else +5% on our offer, else the ask itself */
function faRzRaiseO(id){ const p=G.players[id], F=G.fa; if(!p)return null; const uo=F.offers[id]; const rv=faRzTop(p); const mine=uo&&!uo.rej?{tid:G.user,annual:uo.annual,years:uo.years,...(uo.terms?{terms:uo.terms}:{})}:null;
  if(rv&&(!mine||faScore(p,mine)<faScore(p,rv))){ const m=agMatchOffer(id); if(m)return {annual:m.annual,years:m.years}; }
  if(uo)return {annual:round5(Math.max(uo.annual*1.05,uo.annual+5)),years:uo.years}; return {annual:p.ask.annual,years:p.ask.years}; }
function faRzAct(id,k){ const p=G.players[id]; if(!p||!G.fa||G.fa.closed||p.team!=null||G.unemp)return {msg:'이미 계약했거나 협상할 수 없는 선수입니다.'}; const o=k==='open'?faRzOpenO(p):faRzRaiseO(id); if(!o)return {msg:'제시할 수 없습니다.'};
  const why=faUserBlock(p,o); if(why)return {msg:`${k==='open'?'제시':'조건 올리기'}를 할 수 없습니다(${o.years}년 연 ${money(o.annual)}). ${why}`,owner:true,blocked:true}; /* cafe 11-27: the same gate as signing (faSignRun: FA cap, roster, funds incl. owner FA grant, cap approval) before anything is recorded */
  const F=G.fa, before=F.offers[id]; const r=faNegotiate(id,o); const cur=F.offers[id], placed=(!!cur&&cur!==before)||p.team===G.user; if(!placed)return r; /* a refused offer (funds, cap approval, closed talks, fold) leaves no '제시' line and no interest mark: it used to log one anyway (phantom offer) */
  const Z=faRzS(), I=Z.it[id]=Z.it[id]||{}; if(!I[G.user])I[G.user]={d:G.day,u:1}; faRzLog(id,`우리 구단 ${k==='open'?'첫 제시':'조건 올림'}: ${o.years}년 연 ${money(o.annual)}${cur&&cur.rej?' (선수 거절)':''}`); return r; }
/* why the panel's 제시 / 조건 올리기 cannot go through right now ('' = it can): same gate as faRzAct. No RNG, no state change */
function faRzBlock(id){ const p=G.players[id], F=G.fa; if(!p||!F||F.closed||p.team!=null||G.unemp)return {open:'',raise:''}; const one=o=>o?faUserBlock(p,o):''; return {open:one(faRzOpenO(p)),raise:one(faRzRaiseO(id))}; }
function faRzQuit(id){ const F=G.fa,p=G.players[id]; if(!p||!F)return '협상할 수 없는 선수입니다.'; const Z=faRzS(), I=Z.it[id]||{}; const had=!!F.offers?.[id], ll=F.mk?.[id]?.ll;
  const activeLastLook=!F.closed&&!G.unemp&&p.team==null&&(F.pool||[]).includes(p.id)&&ll?.tid===G.user&&G.day<=ll.until;
  /* A final reply may still block advancement after the live offer is gone. */
  let t=''; if(had||faFinalRecord(id)||activeLastLook)t=faFinalWithdraw(id)||''; delete I[G.user]; const SL=G.shortlist||[], i=SL.indexOf(id); if(i>=0)SL.splice(i,1); faRzLog(id,'우리 구단: 영입 포기');
  return `${p.name} 영입에서 물러났습니다.${t?' '+t:''}`; }
/* ---- view helpers ---- */
/* rival terms are only known roughly: "4년 60억대" */
function faRzVague(o){ const tot=o.annual*o.years, e=tot>=1000?Math.floor(tot/1000)*10:Math.floor(tot/100); return tot<100?`${o.years}년 1억 미만`:`${o.years}년 ${e}억대`; }
function faRzView(id){ const F=G.fa, p=G.players[id]; if(!F||!p||!F.rz)return null; const Z=faRzS(), I=Z.it[id]||{}, ai=F.ai[id]||{}, U=G.unemp?null:G.user;
  const clubs=[...new Set([...Object.keys(I),...Object.keys(ai)])].map(Number).filter(t=>t!==U&&team(t)).map(t=>({tid:t,st:ai[t]?(Z.lr[id]&&Z.lr[id].tid===t&&!Z.lr[id].o?'조건 올림':'제시'):I[t]&&I[t].out?'관망':'관심'})).sort((a,b)=>(a.st==='관심')-(b.st==='관심'));
  const best=faRzBest(p,-1); const dl=Z.dl[id]; const end=Math.min(dl??Infinity,faDL()); const us=U==null?null:faOfferLive(id)?'제시':F.offers[id]&&F.offers[id].rej?'거절됨':I[U]?'관심':null;
  return {clubs,best:best?faRzVague(best):null,bestTid:best?best.tid:null,dl,left:Math.max(0,end-G.day),us,raises:Z.n[id]||0,log:(Z.log[id]||[]).slice(-4).reverse(),live:Z.st[id]!=null}; }
/* ---- fans: a home star leaving (protest truck, petition, lower sentiment), a big name landing (buzz). AI clubs get the same story on the wire ---- */
function faRzStar(p,from){ return !p.foreign&&((p.fr&&p.fr.tid===from)||(p.pop||0)>=60||ovr(p)>=60); }
function faRzAfterSign(rec,p){ if(!faRzOn()||!rec||rec.snt)return; const U=G.unemp?null:G.user; const from=rec.from, to=rec.to; if(from===to)return;
  withRng(rngHash('faRzFan',p.id,G.day),()=>{
    if(U!=null&&from===U&&faRzStar(p,from)){ const fr=!!(p.fr&&p.fr.tid===from)||ovr(p)>=62; const nick=tnick(U);
      news('팬',`${p.name} 떠난다…${nick} 팬 "프런트 뭐 했나"`,`${tname(to)}과(와) ${rec.years}년 연 ${money(rec.annual)}에 계약한 ${p.name}을(를) 두고 팬 커뮤니티가 들끓고 있습니다. 잔류 협상을 놓친 프런트를 탓하는 글이 쏟아집니다.`,-3,{fanW:1.5,ref:p.id,tid:U});
      const sig=Math.round((fr?3000:1200)*(.8+R()*.6)/10)*10; news('팬',`"${p.name} 붙잡아라" 팬 청원 ${sig.toLocaleString()}명`,`${nick} 팬들이 온라인 청원을 열어 ${sig.toLocaleString()}명이 서명했습니다. 구단에 FA 협상 과정을 설명하라고 요구합니다.`,-1,{fanW:1,ref:p.id,tid:U});
      if(fr){ const S=truckState(); if(S.n<2&&G.day-S.last>=40){ S.n++; S.last=G.day; const t=team(U), where=`${t.city} 홈구장 앞`, line=R()<.5?`${p.name} 보낸 프런트, 팬심도 보냈다`:`프랜차이즈를 지키지 못한 프런트는 각성하라`; S.log.unshift({d:G.day,sev:2,who:'gm',line,where}); if(S.log.length>12)S.log.length=12;
        news('구단',`${tshort(U)} 팬, ${p.name} 이적에 트럭 시위…"${line}"`,`${tname(U)} 팬 ${Math.round(25+R()*30)}여 명이 돈을 모아 LED 전광판 트럭을 ${where}에 이틀 동안 세웠습니다. 전광판 문구: "${line}"`,-2,{fanW:1,ref:p.id,img:{k:'truck',line,where,tid:U,sev:2}}); try{ t.trust=clamp((t.trust??50)-2,0,100); }catch(e){} } } }
    else if(!rec.delegated&&U!=null&&to===U&&from!==U&&(ovr(p)>=58||rec.annual>=1200)){ news('팬',`${p.name} 온다…${tnick(U)} 팬 커뮤니티 들썩`,`${p.name} 영입 소식에 팬 커뮤니티 접속이 몰렸습니다. 유니폼 마킹 문의가 이어지고 시즌권 문의도 늘었다는 반응입니다.`,2,{fanW:1.5,ref:p.id,tid:U}); }
    if(from!==U&&team(from)&&faRzStar(p,from)&&(p.fr&&p.fr.tid===from||ovr(p)>=62))wire('FA',`${tshort(from)} 팬, ${p.name} 이적에 반발…트럭 시위`,{ref:p.id,tid:from}); }); }
