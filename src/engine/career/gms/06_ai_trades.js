/* 다른 구단끼리 트레이드 */
/* AI가 얹을 현금: 받는 쪽(B) 눈에 모자란 값(gap)을 메울 만큼, 한 거래 20억·쓸 수 있는 현금 안에서(cashFor·cashVal과 같은 식) */
function aiCashTop(A,B,gap,outV,bench){ if(!(gap>0))return 0; const c=cashFor(B,gap,outV!=null?trCashCap(outV,bench):null); /* 우리와 같은 현금 한도: 내주는 값의 22%까지 */ if(!c)return 0; if(c>2000||c>(A.cash||0)-AI_CASH_BUF)return 0; return c; }
/* 그 자리 현재 기준값(가장 약한 주전/선발 5번째/불펜 4번째) */
function slotBase(tid,k){ const L=leagueSlots()[tid]; return k==='SP'?(L.SP.ps.length<5?30:Math.min(...L.SP.ps.map(spV))):k==='RP'?(L.RP.ps.length<4?30:Math.min(...L.RP.ps.map(penV))):L[k].v; }
const slotFits=(p,k)=>(k==='SP'||k==='RP')?pSlot(p)===k:(!p.isP&&(p.pos===k||subsOf(p).includes(k)));
/* AI 거래도 실제로 이동할 전체 묶음을 양쪽 구단의 공통 가치·자격 규칙으로 확인한다. 맞트레이드는 후보 선택만 달라진다. */
function aiTradePackage(A,B,give,get,cash,pk,legacyRecent=false){ cash=Math.round(cash||0); pk=pkNorm(pk); if(aiTradeReason(A,B,give.map(id=>G.players[id]),get.map(id=>G.players[id]),cash,pk)===null)return {ok:false}; return tradeLegal({from:A.id,to:B.id,give,get,cash,pk},{path:'ai',ntcAsk:true,legacyRecent}); }
/* trade-cadence 12-12 (perf, result-identical): the same TRADE_RULES.ai checks as aiTradePackage, run in the same order up to the seller's verdict (evalTo).
   bCut(b): after the seller accepts, return {ok:false} without running ownerAi/capAi/evalFrom when the caller would discard the package anyway
   (aiTradeTryRun: not better than the best package so far). bOnly: return the seller's verdict alone ({b} or {}), for searches that read only e.b (aiTradeCash).
   The skipped rules are read-only and draw no random numbers, so every caller's choice is unchanged. */
function aiTradePackageCut(A,B,give,get,cash,pk,bCut,bOnly){ cash=Math.round(cash||0); pk=pkNorm(pk); if(aiTradeReason(A,B,give.map(id=>G.players[id]),get.map(id=>G.players[id]),cash,pk)===null)return {ok:false};
  const deal={from:A.id,to:B.id,give,get,cash,pk}, c={path:'ai',ntcAsk:true,legacyRecent:true}, x={cash:deal.cash,pk:deal.pk,res:{ok:true}}, L=TRADE_RULES.ai, iE=L.indexOf('evalTo');
  for(let i=0;i<=iE;i++){ const r=TRADE_RULE[L[i]](deal,c,x); if(r)return bOnly?{b:r.b}:ysRoomAttach(r,x); }
  if(bOnly)return {b:x.b}; if(bCut&&bCut(x.b))return {ok:false,b:x.b};
  for(let i=iE+1;i<L.length;i++){ const r=TRADE_RULE[L[i]](deal,c,x); if(r)return ysRoomAttach(r,x); } return ysRoomAttach(x.res,x); } /* 검사 목록은 16b_trade_rules(TRADE_RULES.ai). 후보 고르기: 거부권 선수는 아직 물어볼 수 있으면 통과 */
/* 최종 확인: 거부권 선수에게 동의를 먼저 묻고(우리가 동의를 받아 오는 것과 같은 절차, ntcAskAI) 모든 관문을 다시 본다 */
function aiTradeFinal(A,B,give,get,cash,pk){
  for(const id of give)traitObserve(G.players[id],B.id,'trade');
  for(const id of get)traitObserve(G.players[id],A.id,'trade'); for(const id of give)if(!ntcAskAI(G.players[id],B.id))return {ok:false}; for(const id of get)if(!ntcAskAI(G.players[id],A.id))return {ok:false}; cash=Math.round(cash||0); pk=pkNorm(pk); return tradeLegal({from:A.id,to:B.id,give,get,cash,pk},{path:'ai'}); }
/* 모자란 현금은 현재 거래 전체를 다시 계산해 찾는다. 현금 가치는 구간별로 달라지며 추가 한도를 넘겨서는 채울 수 없다. */
function aiTradeCash(A,B,give,get){ const top=Math.min(2000,Math.floor((A.cash||0)-aiCashBuf(A,B))); if(top<=0)return null; const at=c=>aiTradePackage(A,B,give,get,c,null,true), atB=c=>aiTradePackageCut(A,B,give,get,c,null,null,true); /* the search reads only the seller's verdict (trade-cadence 12-12) */ let lo=0,hi=top, e=atB(hi); if(!e.b||!e.b.ok)return null; while(lo+1<hi){ const m=Math.floor((lo+hi)/2),q=atB(m); if(q.b&&q.b.ok)hi=m;else lo=m; } e=at(hi); return e.ok?{cash:hi,e}:null; }
/* AI끼리 거래에서 파는 쪽(B)이 더 받으려는 몫: 우리 구단과의 거래(evalTrade)와 같은 규칙. needBf는 주전을 내주고 빈 자리를 메우는 선수를 받을 때 */
function aiNeedB(B,p,vOut,bchB,relB,DX){ const nB0=trNeedAs(B,vOut,bchB,relB,bchB&&trMidOnly(B.id,[p.id])), dB=trDomBase(vOut,bchB)*DX.k; const lstB=!!p.aiListed, nBl=lstB?Math.min(nB0,p.aiUrg?-Math.min(.9,Math.max(0,vOut)*.3):-Math.min(.3,Math.max(0,vOut)*.12)):nB0;
  return {needB:nBl+(lstB?0:dB),needBf:(nBl>0?nBl*TR_TUNE.fitNeed:nBl)+(lstB?0:dB*TR_TUNE.fitDom)}; }
// Spend the same eight package searches on several actual upgrades. A seller's
// available backup is usually easier to buy than its best young regular.
function aiTradeSearch(A,board){
  const ctx=teamCtx(A), win=ctx.contend||ctx.shot, day=G.day+projBack();
  const budget=capOf(sponSeason()), year=dobj(day).y, starters=new Map(), cool=new Map();
  const plan=aiPayrollPlan(A), needs=aiPriorityNeeds(A,board);
  return (B,p)=>{
    if(!aiRecruitReady(p,day,A.id,year))return null;
    // Ordinary offers to a recent partner cannot proceed. Urgent listings
    // still get the exception in tradeCool, subject to the final package.
    if(rosterMemo(B.id,()=>!!tradeCool(B.id,null,0,null,A.id),cool)&&!tradeUrgent(B.id,p))return null;
    const fit=aiRecruitFit(board,p,seenDelta(A,p));
    if(fit.gain<(win?2:3)||fit.wins<.4)return null;
    const listed=p.aiListed, surplus=listed||!rosterMemo(B.id,()=>startersOf(B.id),starters).has(p.id);
    const rental=!p.extNext&&ctrlYears(p)<=1, old=p.age>=32;
    const funded=plan&&p.sal<=plan.room&&fit.wins>=.6?plan.push:0;
    const cost=ctx.money*(p.sal||0)/budget*(1-funded*.5);
    const gap=aiPriorityGain(needs,fit);
    const up=fit.wins*(listed?(p.aiUrg?1.45:1.3):surplus?1.2:1)
      -(rental&&!win?.45:0)-(old&&!win?.25:0)-cost*(win?5:9);
    if(up<=0)return null;
    // Spend a limited search on a real hole before a similar luxury upgrade.
    // A poor contract must first pass the ordinary value test above.
    return {B,p,k:fit.k,up:up+Math.min(.9,gap*.55),fit,gap};
  };
}
function aiTradeShortlist(A,cands,limit){
  // The best player in the league can absorb every visit to the market
  // without ever being for sale. Compare the two clubs' valuations first.
  const ranked=slotsHold(()=>cands.map(c=>{
    const out=tval(c.B,c.p,'out'), ask=Math.max(0,out)+tradeStarPrem(c.B,c.p,out), value=tval(A,c.p,'in'); /* 12-18: a club star's asking price includes the star premium evalTrade adds (16b) */
    const leverage=clamp((value+3)/(ask+3),.3,1.5);
    return {...c,score:value>0?c.up*leverage/(1+Math.max(0,ask-9)/14):0};
  }).filter(c=>c.score>0).sort((a,b)=>b.score-a.score||a.p.id-b.p.id));
  const focus=ranked.find(c=>c.gap>=.8&&c.score>=ranked[0].score*.65);
  if(focus&&focus!==ranked[0])ranked.unshift(...ranked.splice(ranked.indexOf(focus),1));
  const jobs=new Set(), first=[], rest=[];
  for(const c of ranked){
    if(jobs.has(c.k)||first.length>=Math.ceil(limit/2))rest.push(c);
    else{ first.push(c); jobs.add(c.k); }
  }
  return first.concat(rest).slice(0,limit);
}
// Keep inexpensive secondary pieces, but also try players who could cover
// the seller's asking price alone. The full rules still check both clubs.
function aiTradeCards(cards,price){
  if(cards.length<=22)return cards;
  const cheap=cards.slice(0,6);
  const cost=x=>Math.abs(x.b-price)+Math.max(0,x.a-x.b)*.6;
  const close=cards.slice(6).sort((x,y)=>cost(x)-cost(y)).slice(0,16);
  return cheap.concat(close).sort((x,y)=>x.b-y.b);
}
// Apply this only to a club shopping for an immediate upgrade. Salary dumps
// and sales for prospects still follow their own objectives. Re-run the whole
// lineup with the actual outgoing pieces before asking for player consent.
function aiTradeImproves(tid,send,receive){
  if(!aiRecruitOn(tid))return true;
  const before=aiTradeBoard(tid), day=G.day+projBack();
  const incoming=receive.map(id=>G.players[id]).filter(p=>p&&aiRecruitReady(p,day,tid));
  if(!incoming.length)return false;
  const after=aiRoleBoard(before.squad.filter(p=>!send.includes(p.id)).concat(incoming),tid);
  // Filling a different vacancy can leave the starter count unchanged even
  // though the club would have no eligible catcher left.
  const catcher=p=>!p.isP&&p.pos==='C';
  if(before.squad.some(catcher)&&!after.squad.some(catcher))return false;
  return after.core.size>=before.core.size&&after.total-before.total>=.2&&incoming.some(p=>after.core.has(p.id));
}
// Keep the legacy search window through package selection, then enforce the season lock.
function aiTradeTry(aid,o){ return slotsHold(()=>aiTradeTryRun(aid,o)); } /* 리그 자리표 열쇠는 한 번만(26_trade_ai slotsHold) */
function aiTradeTryRun(aid,o){ o=o||{}; const tc={}; (G.lgTrades||[]).filter(t=>t.y===G.year).forEach(t=>{ tc[t.a]=(tc[t.a]||0)+1; tc[t.b]=(tc[t.b]||0)+1; }); let teams=G.teams.filter(t=>t.id!==ME()&&(tc[t.id]||0)<5);
  /* 맞트레이드는 전력 상위 3개 구단을 빼고 한다: 중하위 구단끼리 빈자리를 메워 격차가 벌어지지 않게 */
  if(o.swap){ const TR=new Map(G.teams.map(t=>[t.id,teamRating(t.id)])); const top=new Set([...G.teams].sort((a,b)=>TR.get(b.id)-TR.get(a.id)).slice(0,3).map(t=>t.id)); teams=teams.filter(t=>!top.has(t.id)); } const buyers=teams.filter(t=>teamCtx(t).contend); const A=aid!=null?teams.find(t=>t.id===aid):pick(buyers.length?buyers:teams); if(!A)return false;
  const rk=slotRanks(A.id); const nd=PSLOTS.filter(k=>k!=='DH').map(k=>({k,r:rk[k].rank})).sort((a,b)=>b.r-a.r)[0]; if(!nd||nd.r<(o.swap?4:(gmHeat(A.id)>=.4?5:6)))return false;
  const k=nd.k; const base=slotBase(A.id,k); const bNeed={};
  const search=!o.swap&&aiRecruitOn(A.id)?aiTradeSearch(A,aiTradeBoard(A.id)):null;
  if(o.swap)for(const B of teams){ if(B.id===A.id)continue; const rB=slotRanks(B.id); const w=PSLOTS.filter(x=>x!=='DH'&&x!==k&&rB[x].rank>=3).sort((a,b)=>rB[b].rank-rB[a].rank)[0]; if(w)bNeed[B.id]={k:w,base:slotBase(B.id,w)}; }
  const cands=[]; for(const B of teams){ if(B.id===A.id||(o.partner!=null&&B.id!==o.partner)||(o.swap&&!bNeed[B.id]))continue; for(const p of domestic(B.id)){ if(!postOpenToTrade(p)||!tradeEligible(p,{foreign:false,joinY:false,ntc:false,recent:'legacy'})||!ntcAskable(p,A.id)||tradeStarOff(p,B))continue; /* 12-18: a star his club will not discuss this season (16b) */
      if(search){
        const c=search(B,p);
        if(c&&(rk[c.k].rank>=5||c.fit.wins>=1||p.aiListed))cands.push(c);
        continue;
      }
      if(k==='SP'||k==='RP'){ if(pSlot(p)!==k)continue; } else if(p.isP||(p.pos!==k&&!subsOf(p).includes(k)))continue;
      const up=slotGain(k,p)-base+(p.aiListed?(p.aiUrg?4:2.5):0); if(up>=(o.swap?2:3))cands.push({B,p,up}); } }
  const shortlist=search?aiTradeShortlist(A,cands,8):cands.sort((a,b)=>tradeStarLast(a.p,a.B)-tradeStarLast(b.p,b.B)||b.up-a.up).slice(0,8); /* 12-18: club stars last (16b tradeStarLast) */
  try{ for(const c of shortlist){ rosterMemoOn(); if(_rosM)_rosM.set('tvOK',1); /* 후보 평가(이적 전)는 명단이 바뀌지 않는다: 명단 거르기를 한 번만(성능 11-18). 실제 이적 직전에 끈다 */ const B=c.B, p=c.p; traitObserve(p,A.id,'scout'); const vOut=tval(B,p,'out'), vInA=tval(A,p,'in'); if(vInA<=0)continue;
    const DX=domTradeTax(B,A.id,startersOf(B.id).has(p.id)&&!p.aiListed,trBenchOnly(B.id,[p.id])); /* 비주전만 내주면 견제 웃돈 1/4(우리 구단과의 거래와 같은 식, 11-18) */ if(DX.refuse){ domLog('ref',B.id+':'+p.id); domRumor(B.id,A.id); continue; } if(DX.k>=.1)domLog('over',B.id+':'+p.id); /* 독주 견제(86b_dynasty) */
    if(relTradeRefuse(B.id,A.id))continue; /* 사이가 아주 나쁜 단장과는 거래하지 않는다(84b_person_rels) */ const relB=relAsRel(B.id,A.id), relA=relAsRel(A.id,B.id);
    /* 2대2: B의 블록 선수 한 명을 끼워 함께 받는 경우 */
    const extra=!o.swap&&R()<.3?domestic(B.id).find(q=>q.aiListed&&q.id!==p.id&&!tradeStarOff(q,B)&&tradeEligible(q,{foreign:false,joinY:false,ntc:false,recent:'legacy'})&&ntcAskable(q,A.id)):null; const gets=extra&&(!search||tval(A,extra,'in')>0)?[p,extra]:[p];
    const getIds=gets.map(q=>q.id);
    const cards=corePool(A.id,B.id).filter(q=>postOpenToTrade(q)&&tradeEligible(q,{foreign:false,joinY:false,ntc:false,recent:'legacy'})&&!tradeStarOff(q,A)).map(q=>({q,b:tval(B,q,'in'),a:tval(A,q,'out')})).filter(x=>x.b>.3&&(!o.swap||(slotFits(x.q,bNeed[B.id].k)&&slotGain(bNeed[B.id].k,x.q)-bNeed[B.id].base>=1))).sort((x,y)=>x.b-y.b);
    const pool=search?aiTradeCards(cards,vOut):cards.slice(0,22);
    if(pool.length&&WORLD_BUILD<=0)galTipWatch(A.id,B.id,p.id,getIds);
    if(search){
      const core=aiTradeBoard(A.id).core, prospects=trProsCoreH(A);
      for(const x of pool)x.keep=Math.max(0,x.a)*.08+(core.has(x.q.id)?1:0)+(prospects.has(x.q.id)?2:0);
    }
    let best=null,bo=1e9;
    const tryS=arr=>{
      const cost=arr.length*.5+(search?sum(arr.map(x=>x.keep)):0);
      if(cost>=bo)return;
      const send=arr.map(x=>x.q.id);
      const e=aiTradePackageCut(A,B,send,getIds,0,null,b=>!(b.gain-b.need+cost<bo));
      if(!e.ok||!aiTradeImproves(A.id,send,getIds)||o.swap&&!aiTradeImproves(B.id,getIds,send))return;
      const ob=e.b.gain-e.b.need+cost;
      if(ob<bo){ bo=ob; best=arr; }
    };
    for(let i=0;i<pool.length;i++){ tryS([pool[i]]); for(let j=i+1;j<pool.length;j++)tryS([pool[i],pool[j]]); }
    let cashC=0; if(!best&&!o.swap&&aiCashRich(A)){ for(const x of pool){ const z=aiTradeCash(A,B,[x.q.id],getIds); if(z&&(!best||z.cash<cashC)&&aiTradeImproves(A.id,[x.q.id],getIds)){best=[x];cashC=z.cash;} } }
    if(!best)continue;
    const give=best.map(x=>x.q.id);
    if([...give,...getIds].some(id=>recentTr(G.players[id])))return null;
    rosterMemoOff(); /* 동의 질문은 선수 상태(기분·동의)를 바꾸므로 명단 기억을 끄고 한다 */ const fe=aiTradeFinal(A,B,give,getIds,cashC); if(!fe.ok)continue;
    tradeApproveAI(fe,A.id,B.id); const reason=aiTradeReason(A,B,give.map(id=>G.players[id]),gets,cashC); const snap=tradeSnap([...gets.map(q=>q.id),...give]); tradeCashPay(A.id,B.id,cashC);
    gets.forEach(q=>{ tradeTerms(q,A.id); q.team=A.id; story(q,`트레이드로 ${tname(A.id)} 이적`,'move'); delete q.aiListed; delete q.aiWhy; delete q.aiUrg; }); give.forEach(id=>{ tradeTerms(G.players[id],B.id); /* 달성한 옵션은 원소속 구단이 지급(양쪽 같게, 검수 11-09v) */ G.players[id].team=B.id; story(G.players[id],`트레이드로 ${tname(B.id)} 이적`,'move'); delete G.players[id].aiListed; });
    G.lgTrades.unshift({y:G.year,d:G.day,a:A.id,b:B.id,ga:(A.gm||{}).id,gb:(B.gm||{}).id,ag:gets.map(q=>q.id),bg:give,an:gets.map(q=>q.name),bn:give.map(id=>G.players[id].name).concat(cashC?['현금 '+money(cashC)]:[]),snap,...(o.swap?{sw:1}:{}),...(cashC?{cash:cashC}:{})}); /* an·bn: 은퇴 뒤에도 이름을 보이게(검수 11-08d) */ { const tr=mvTr(); gets.forEach(q=>mvLog('트레이드',q,B.id,A.id,'',0,tr)); give.forEach(id=>mvLog('트레이드',G.players[id],A.id,B.id,'',0,tr)); } try{ relTradeLog(G.lgTrades[0]); }catch(e){} lgTrCap();
    wire('트레이드',`${tshort(A.id)}–${tshort(B.id)} ${gets.length}대${give.length} 트레이드. ${tshort(A.id)}은(는) ${gets.map(q=>`${q.name}(${posLabel(q)})`).join(', ')}을(를) 얻고 ${give.map(id=>G.players[id].name).join(', ')}을(를) 내줬습니다.${reason?` ${reason}을(를) 위한 제안입니다.`:o.swap?' 서로 약한 자리를 메우는 맞트레이드입니다.':gets.some(q=>q.aiWhy)?' 매물로 나와 있던 선수입니다.':''}`,{tid:A.id,ref:p.id});
    return true; } } finally { rosterMemoOff(); }
  return false; }
/* 창단 직후 보강 시장(AI끼리): 우승을 노리는 상위 4개 구단이 리빌딩 구단의 베테랑(29세 이상, 1군 주전감)을 유망주로 사 온다.
   창단 드래프트로 전력이 고르게 나뉜 리그에 실제처럼 강팀·약팀 차이를 만든다. 구단당 두 건까지 */
/* 운영 방향별 보강(o 없으면 창단 직후): 우승 도전 구단은 상한 95%까지 리빌딩 구단의 29세 이상 베테랑을, 내년 도전 구단은 26~30세 주전급을 사 온다.
   해마다 겨울(1월)과 트레이드 마감 전(6~7월)에 aiStanceBuy가 부른다. o.per: 구단당 건수, o.wantF: 파는 쪽이 받으려는 남은 가치 비율 */
function fdStrengthen(o){ o=o||{}; gmInit(); const U=ME(); const ai=G.teams.filter(t=>t.id!==U); const Rb=o.sellers||ai.filter(t=>t.mode==='rebuild'); if(!Rb.length)return 0;
  const C=o.buyers||(()=>{ const L=ai.filter(t=>t.mode!=='rebuild'), TR=new Map(L.map(t=>[t.id,teamRating(t.id)])); return L.sort((a,b)=>TR.get(b.id)-TR.get(a.id)).slice(0,4); })(); /* 정렬 전에 전력을 한 번씩만 */ let n=0;
  for(const A of C)for(let k=0;k<(o.per||2);k++){ const search=o.buyers&&aiRecruitOn(A.id)?aiTradeSearch(A,aiRecruitBoard(A.id)):null;
    const base=search?0:teamRating(A.id); const cands=[];
    // A team originally building for next year can be in the race in July.
    const racing=search&&period()==='season'&&G.day>=KD(6,15)&&teamCtx(A).contend;
    const nx=!racing&&stanceOf(A)==='next'&&o.buyers;
    const hotA=A.allIn===sponSeason()||despOf(A)>=.5||aiTitleShot(A); /* 올인·벼랑 끝: 상한을 넘기고, 1라운드 지명권도 내준다(86b_dynasty) */
    if(o.buyers&&(capPay(A.id)>capOf(sponSeason())*(hotA?aiCapCeil(A)-.02:.98)||lgTradeN(A.id)>=5||lgTradeN()>=20))break; /* 일반 AI 거래와 같은 한도: 구단당 5건, 리그 20건(검수 11-09w) */
    for(const B of Rb)for(const p of domestic(B.id)){
      if(o.buyers&&lgTradeN(B.id)>=5)break;
      if(!postOpenToTrade(p)||!tradeEligible(p,{foreign:false,joinY:false,ntc:false,recent:'legacy'})||!ntcAskable(p,A.id)||tradeStarOff(p,B))continue; /* 12-18 (16b) */
      if(search){
        if(nx?p.age<26||p.age>30||ovr(p)<52:p.age<27||ovr(p)<50)continue;
        const c=search(B,p);
        if(c&&c.fit.wins>=.55)cands.push(c);
        continue;
      }
      if(nx?p.age<26||p.age>30||ovr(p)<56:p.age<29||ovr(p)<54)continue;
      let d;
      try{ p.team=A.id; d=teamRating(A.id)-base; }finally{ p.team=B.id; }
      if(d>=.15)cands.push({B,p,d});
    }
    const shortlist=search?aiTradeShortlist(A,cands,6):cands.sort((x,y)=>tradeStarLast(x.p,x.B)-tradeStarLast(y.p,y.B)||y.d-x.d).slice(0,6); /* 12-18: club stars last (16b tradeStarLast) */
    let done=false;
    slotsHold(()=>{ /* trade-cadence 12-12 (perf, result-identical): one league-slot key for the whole price search, as in aiTradeTry (each tval/evalTrade otherwise rebuilt it from every player). A completed trade changes the key (mvN) */
    for(const best of shortlist){ /* 가장 도움 되는 선수부터, 값이 안 맞으면 다음 후보 */
    const {B,p}=best;
    const price=fdOfferPrice(A,B,p,o,nx,hotA);
    if(!price)continue;
    const {give,pay,pkGive,pkNm,cashC}=price;
    if(recentTr(p)||give.some(id=>recentTr(G.players[id])))break;
    const fe=aiTradeFinal(A,B,give,[p.id],cashC,{y:pkYear(),give:pkGive?[pkGive]:[],get:[]}); if(!fe.ok)continue; tradeApproveAI(fe,A.id,B.id);
    if(hotA&&o.buyers&&(pkGive||pay.some(x=>x.q.age<=24)))try{ domLog('allinBuy'); if(pkGive&&+pkGive.split(':')[0]===1)domLog('allinR1'); }catch(e){}
    const snap=tradeSnap([p.id,...give]); tradeCashPay(A.id,B.id,cashC); tradeTerms(p,A.id); p.team=A.id; story(p,`트레이드로 ${tname(A.id)} 이적`,'move'); delete p.aiListed; delete p.aiWhy; delete p.aiUrg;
    give.forEach(id=>{ const q=G.players[id]; tradeTerms(q,B.id); q.team=B.id; story(q,`트레이드로 ${tname(B.id)} 이적`,'move'); delete q.aiListed; });
    G.lgTrades.unshift({y:G.year,d:G.day,a:A.id,b:B.id,ga:(A.gm||{}).id,gb:(B.gm||{}).id,ag:[p.id],bg:give,an:[p.name],bn:give.map(id=>G.players[id].name).concat(pkNm?['지명권 '+pkNm]:[]).concat(cashC?['현금 '+money(cashC)]:[]),snap,...(cashC?{cash:cashC}:{}),...(pkGive?{pk:[pkGive],pky:pkYear()}:{}),...(o.buyers?{}:{fd:1}),...(o.why==='cash'?{cs:1}:{})}); if(pkGive)pkSet(pkGive,B.id); { const tr=mvTr(); mvLog('트레이드',p,B.id,A.id,'',0,tr); give.forEach(id=>mvLog('트레이드',G.players[id],A.id,B.id,'',0,tr)); } try{ relTradeLog(G.lgTrades[0]); }catch(e){} lgTrCap();
    wire('트레이드',`${tshort(A.id)}, ${o.why==='cash'?'재정난':B.mode==='rebuild'?'리빌딩':'상대'} ${tshort(B.id)}에서 ${p.name}(${posLabel(p)}, ${p.age}세) 영입: ${[...give.map(id=>G.players[id].name),...(pkNm?[pkNm+' 지명권']:[])].join(', ')} 내줌`,{tid:A.id,ref:p.id}); n++; done=true; break; } });
    if(!done)break; }
  return n; }
// Search a single candidate's packages against a fixed roster. Drop the
// same evaluation memo used by aiTradeTry before asking for consent or
// transferring anyone. Short-lived hypothetical team assignments used
// for the initial teamRating screen happen entirely outside this scope.
function fdOfferPrice(A,B,p,o,nx,hotA){
  const prior=_rosM;
  if(!prior&&!WORLD_BUILD){
    rosterMemoOn();
    _rosM.set('tvOK',1);
  }
  try{
    const preFA=!!o.buyers&&!WORLD_BUILD&&!p.extNext&&faSvc(p)-(p.svc||0)<=1; /* owner 11-26 (real cases): a pre-FA veteran walks next winter, so a rebuilding seller lets him go 20% cheaper (Kiwoom sold pre-FA players for picks), and only a true contender (win plan) pays full price for the rental; others value him 15% lower (KIA's 2022 Park Dong-won trade was judged an overpay for a pre-FA catcher) */ const vOut=tval(B,p,'out')*(preFA&&planOf(B)==='build'?.8:1), vin=tval(A,p,'in')*(preFA&&planOf(A)!=='win'?.85:1); const core=new Set(domestic(A.id).filter(q=>!q.ys).sort((a,b)=>ovr(b)-ovr(a)).slice(0,6).map(q=>q.id));
    /* 보강 후보는 운영 방향에 맞춰 찾되, 실제 이동은 아래 공통 최종 심사를 통과해야 한다. */
    if(relTradeRefuse(B.id,A.id))return null; /* 사이가 아주 나쁜 단장과는 거래하지 않는다(aiTradeTry와 같게, 84b_person_rels) */
    const bchB=trBenchOnly(B.id,[p.id]); const DX=domTradeTax(B,A.id,false,bchB); if(DX.k>=.1)domLog('over',B.id+':'+p.id); const want0=vOut*(nx?.6:o.wantF||.3)+1+trDomBase(vOut,bchB)*DX.k+tradeStarPrem(B,p); /* 12-18: plus the club-star premium evalTrade asks (16b) */ /* 독주 구단에는 리빌딩 구단도 비싸게 판다 */
    const want=Math.max(want0*.5,want0+relNeedAdj(B.id,A.id)), needA=Math.max(0,relNeedAdj(A.id,B.id)); /* 두 단장 사이 친분(tradeNeed와 같은 몫): 친하면 덜, 나쁘면 더 받으려 한다. 사는 쪽도 사이가 나쁘면 남는 거래만 */ const pool=domestic(A.id).filter(q=>tradeEligible(q,{foreign:false,joinY:false,ntc:false,recent:'legacy'})&&ntcAskable(q,B.id)&&q.age<=27&&!core.has(q.id)&&!tradeStarOff(q,A)).map(q=>({q,b:tval(B,q,'in'),a:tval(A,q,'out')})).filter(x=>x.b>.3).sort((x,y)=>x.b-y.b);
    let pay=null, pkGive=null;
    const improves=gv=>!o.buyers||aiTradeImproves(A.id,gv,[p.id]);
    const okP=(gv,pk,c)=>aiTradePackage(A,B,gv,[p.id],c||0,{y:pkYear(),give:pk?[pk]:[],get:[]},true).ok&&improves(gv);
    /* 유망주 수집 구단에 파는 쪽이면 지명권으로 값을 치른다(지명권만, 또는 어린 선수 한 명 + 지명권). 사는 쪽이 우승 도전이면 지명권을 싸게 보고 파는 쪽은 비싸게 봐서 거래가 선다. 1라운드는 특급(종합 60 이상)을 살 때만 */
    if(o.buyers&&planOf(B)==='build'&&!(G.draft&&!G.draft.done)&&R()<.7){ try{ const r1=L=>L.filter(k=>+k.split(':')[0]===1).length; const HB=pkHeld(B.id); const H=pkHeldF(A.id).filter(k=>{ const rd=+k.split(':')[0]; return rd<=4&&(rd>1||(ovr(p)>=(hotA?56:60)))&&!pkFutWhy(A.id,[k]); }).map(k=>({k,b:pkVal(B,k),a:pkVal(A,k)*pkKeep(A,k)*pkHoard(B.id,k)})) /* 그다음 드래프트 지명권도 같은 값·한도로(카페 11-18, 우리와 같은 pkFutWhy) */.sort((x,y)=>x.b-y.b);
        for(const x of H){ if(x.b>=want&&vin-x.a>=needA&&okP([],x.k)){ pay=[]; pkGive=x.k; break; } }
        if(!pkGive)for(const q of pool.slice(0,8)){ const x=H.find(x=>stackIn([q.b])+x.b>=want&&vin-q.a-x.a>=needA&&okP([q.q.id],x.k)); if(x){ pay=[q]; pkGive=x.k; break; } } }catch(e){ pay=null; pkGive=null; } }
    { let tries=0; for(let i=0;i<pool.length&&!pay&&tries<40;i++)for(const arr of [[pool[i]],...pool.slice(i+1).map(y=>[pool[i],y])]){ if(stackIn(arr.map(x=>x.b))<want)continue; if(vin-sum(arr.map(x=>x.a))<needA)continue; if(++tries>40)break; if(!okP(arr.map(x=>x.q.id)))continue; pay=arr; break; } } /* 대가는 파는 쪽이 실제로 받아들이는지(evalTrade, 최종 관문과 같은 aiTradePackage)로 고른다: want는 거르기용 하한일 뿐(#204 뒤 want만 맞춘 묶음이 최종 확인에서 늘 떨어져 보강이 0건이 됐다) */
    let cashC=0; if(!pay&&o.buyers&&(aiCashRich(A)||o.why==='cash')){ for(const q of [null,...pool.slice(0,8)]){ const qa=q?q.a:0; const z=aiTradeCash(A,B,q?[q.q.id]:[],[p.id]); const c=z&&z.cash; if(!c)continue; const ca=c/100*teamCtx(A).money*.9; if(vin-qa-ca<needA||!improves(q?[q.q.id]:[]))continue; pay=q?[q]:[]; cashC=c; break; } /* 모자란 현금도 파는 쪽 실제 판정으로(aiTradeCash 이분 탐색) */ } /* 현금 트레이드: 돈 많은 구단은 모자란 값을 현금으로 */
    if(!pay||(!pay.length&&!pkGive&&!cashC))return null; if(o.why==='cash'&&capPayAs(B.id,pay.map(x=>x.q.id),[p.id])<floorOf(sponSeason())*1.05)return null; /* owner 11-30: a cash sale never drops the seller under the salary floor (it would pay the floor levy or raise salaries back, aiFloorFix) */ const give=pay.map(x=>x.q.id); const pkNm=pkGive?pkName(pkGive):null; if(!tradeRosterFits(B.id,1,give.length)||capPayAs(A.id,[p.id],give)>capOf(G.year)*(hotA&&o.buyers?aiCapCeil(A):1))return null;
    return {give,pay,pkGive,pkNm,cashC};
  }finally{ _rosM=prior; }
}
/* 해마다 한 번씩(겨울 1월, 시즌 6월 15일~마감): 상한 여유가 있는 우승 도전·내년 도전 구단이 리빌딩 구단에서 전력을 사 온다. 리그 트레이드 한도(20건) 안에서 */
/* 유망주 수집·긴축 구단이 먼저 움직여 베테랑을 판다(여름 6월 15일~마감, 겨울 11월 중순~1월). 사 가는 쪽은 우승 도전·내년 도전·흥행 구단이고 값은 지명권이나 어린 선수로 받는다.
   한 주에 구단마다 22% 확률로 한 번, 리그 트레이드 한도(20건·구단당 5건) 안에서 */
function aiBuilderSell(){ const per=period(), o=dobj(G.day); const win=per==='season'?G.day>=KD(6,15)&&G.day<=tradeDL():(per==='off'||per==='pre')&&(o.m===1||o.m===12||(o.m===11&&o.d>=15)); if(!win||(G.draft&&!G.draft.done))return 0; let n=0, TR=null, mean=0;
  for(const B of G.teams){ if(B.id===ME()||!['build','tight'].includes(planOf(B))||lgTradeN(B.id)>=4||lgTradeN()>=18)continue; if(R()>=.22)continue;
    const cap=capOf(sponSeason()); if(!TR){ TR={}; for(const t of G.teams)TR[t.id]=teamRating(t.id); mean=avg(Object.values(TR)); } /* aiStanceBuy와 같은 평준화: 이미 리그 평균보다 크게 센 구단(+1.0)은 사 가지 않는다(검증 리그에서 한 구단이 12시즌 중 8번 1위) */
    const A=G.teams.filter(t=>t.id!==ME()&&t.id!==B.id&&['win','next','star'].includes(planOf(t))&&(t.cash||0)>-2000&&capPay(t.id)<cap*.96&&lgTradeN(t.id)<5&&TR[t.id]<mean+1).sort((a,b)=>(planOf(a)==='win'?0:1)-(planOf(b)==='win'?0:1)||capPay(a.id)-capPay(b.id)).slice(0,2);
    for(const a of A){ if(fdStrengthen({buyers:[a],sellers:[B],per:1,wantF:.4})){ n++; break; } } }
  return n; }
function aiStanceBuy(){ const per=period(), o=dobj(G.day); const win=per==='season'?G.day>=KD(6,15)&&G.day<=tradeDL():(per==='off'||per==='pre')&&o.m===1; if(!win)return 0;
  const key=G.year+(per==='season'?'s':'w'); if(G.aiBuyK===key)return 0; if((G.lgTrades||[]).filter(t=>t.y===G.year).length>=18)return 0;
  /* 12-17 (cafe: every winter buy landed on the first market day of January, 1월 3일): in the winter each buyer acts in its own January week
     (hash of club and year, weeks 1-4; the buyer list is fixed on the first call) and the payroll pass in its own week. Same buyers, prices and checks;
     the summer window and world build are unchanged. G.aiBuyW holds the winter's progress until every turn has run. */
  const spread=per!=='season'&&!WORLD_BUILD, wk=spread?Math.min(3,Math.floor((o.d-1)/7)):0, turn=id=>rngHash('stanceBuyW',G.year,id)%4;
  const S=spread?(G.aiBuyW&&G.aiBuyW.k===key?G.aiBuyW:(G.aiBuyW={k:key,done:[],bought:[]})):null; if(!spread)G.aiBuyK=key;
  const cap=capOf(sponSeason()); const TR={}; for(const t of G.teams)TR[t.id]=teamRating(t.id); const mean=avg(Object.values(TR)); /* 평준화(사용자 11-12): 이미 리그 평균보다 크게 센 구단(+1.0 이상)은 베테랑을 더 사 오지 않는다. 강팀이 해마다 더 강해져 승률 .700 시즌이 나오던 것 */
  /* 올인·벼랑 끝 구단(86b_dynasty)은 상한을 넘겨서라도 산다(대가는 세금·빚). 독주 구단은 여기서 더 사 오지 않는다 */
  const sy=sponSeason(), L=domLead(), hot=t=>t.allIn===sy||despOf(t)>=.5||aiTitleShot(t), wn=t=>aiWinLv(t)===2&&!(L&&L.tid===t.id); /* owner 11-26: a club in its title window (86_ai_plan) buys like it means it, still under the cap unless all-in */
  if(!S||!S.B)for(const t of G.teams)aiPayrollPrepare(t); /* once per window, as before (spread winter: on its first call) */
  let B=G.teams.filter(t=>t.id!==ME()&&t.mode!=='rebuild'&&(t.cash||0)>(hot(t)?-5000:-3000)&&capPay(t.id)<cap*(hot(t)?aiCapCeil(t)-.02:wn(t)?.98:.96)&&TR[t.id]<mean+(hot(t)&&!(L&&L.tid===t.id)?1.6:wn(t)?1.4:1)).sort((a,b)=>(hot(a)?0:1)-(hot(b)?0:1)||(wn(a)?0:1)-(wn(b)?0:1)||(stanceOf(a)==='win'?0:1)-(stanceOf(b)==='win'?0:1)||capPay(a.id)-capPay(b.id)).slice(0,3);
  if(S){ if(!S.B)S.B=B.map(t=>t.id); B=S.B.map(id=>team(id)).filter(t=>t&&!S.done.includes(t.id)&&turn(t.id)<=wk); }
  const bought=new Set(S?S.bought:[]);
  let n=0;
  for(const b of B){
    const count=fdStrengthen({buyers:[b],per:hot(b)||wn(b)?2:1,wantF:.45})||0;
    n+=count;
    if(count){ bought.add(b.id); if(S)S.bought.push(b.id); }
    if(S)S.done.push(b.id);
  }
  const payTurn=!S||(!S.pDone&&wk>=rngHash('stanceBuyP',G.year)%4);
  if(S&&payTurn)S.pDone=1;
  if(S&&S.pDone&&S.done.length>=S.B.length){ G.aiBuyK=key; delete G.aiBuyW; }
  if(!payTurn)return n;
  // There may be no rebuilding seller at all. Give clubs with unused money
  // another look at the whole market, using the usual eligibility and vetoes.
  const buyers=[];
  for(const t of G.teams){
    if(!aiRecruitOn(t.id)||bought.has(t.id)||t.mode==='rebuild'||L?.tid===t.id||lgTradeN(t.id)>=5)continue;
    const plan=aiPayrollPlan(t);
    if(plan?.push>=.5)buyers.push({t,room:plan.room});
  }
  for(const {t} of buyers.sort((a,b)=>b.room-a.room||a.t.id-b.t.id).slice(0,2)){
    if(lgTradeN()>=18)break;
    if(withRng(rngHash('payrollBuy',G.day,t.id),()=>aiTradeTry(t.id)))n++;
  }
  return n;
}
/* owner 11-30 (step 0, AI clubs not spending): money sat idle because broke clubs kept their paid regulars and rich clubs had nothing to buy.
   A cash-strapped club (aiStrapped: spendable < 0 and cash < 30억; teamCtx then weighs salary heavier and lowers its keep floors) sells a paid veteran to a club with money
   (aiFlush: cash >= 30억 and spendable >= 15억, win/next/star plan, payroll < 96% of the cap, not already far above the league). Same fdStrengthen search and final evalTrade gates as every AI deal.
   Winter (Dec-Feb) and the season from May 1 to the deadline, weekly 25% per strapped club, seeded per club/day (never the main R()). Off in world build. */
/* cash a buying AI club keeps after trade cash: 50억 normally (AI_CASH_BUF), 20억 when a club with money buys from a cash-strapped one (owner 11-30: rich clubs at 30-55억 could never add cash, so money never moved). Off in world build */
function aiCashBuf(A,B){ return !WORLD_BUILD&&aiFlush(A)&&aiStrapped(B)?2000:AI_CASH_BUF; }
/* owner 11-30: an AI club with a real title shot (top 2 from June 1 in the season, or in its title window over the winter, cash not negative, not the runaway leader)
   buys over the cap up to 106% like an all-in club, paying the luxury tax at settlement. Off in world build */
function aiTitleShot(t){ if(WORLD_BUILD||!t||t.id===ME()||t.indie||(t.cash||0)<0)return false; let L=null; try{ L=domLead(); }catch(e){} if(L&&L.tid===t.id)return false;
  if(period()==='season'){ const rk=capRaceRank(t.id); return rk>=1&&rk<=capRaceTop(); } /* two leagues (plan stage 4): the league leader only */ /* same cached ranking as the owner cap limit (13_roster capRaceRank) */
  try{ return aiWinLv(t)===2; }catch(e){ return false; } }
/* how far an all-in / title-race AI club buys over the cap: its owner's limit (capOwnerLim, up to 30% in a title race), never less than the old 6% */
function aiCapCeil(t){ return 1+Math.max(.06,capOwnerLim(t)); }
function aiStrapped(t){ return !!t&&!t.indie&&t.id!==ME()&&(t.cash||0)<3000&&spendable(t.id)<0; }
function aiFlush(t){ return !!t&&!t.indie&&t.id!==ME()&&(t.cash||0)>=3000&&spendable(t.id)>=1500; }
function aiCashSell(){ return runStepsSync(aiCashSellWork()); }
function* aiCashSellWork(){ if(WORLD_BUILD)return 0; const per=period(), o=dobj(G.day); const win=per==='season'?G.day>=KD(5,1)&&G.day<=tradeDL():(per==='off'||per==='pre')&&(o.m===12||o.m===1||o.m===2); if(!win||(G.draft&&!G.draft.done)||lgTradeN()>=18)return 0;
  const cap=capOf(sponSeason()); let n=0, TR=null, mean=0;
  for(const B of G.teams){ if(B.id===ME()||['build','tight'].includes(planOf(B))||lgTradeN(B.id)>=4||!aiStrapped(B))continue; if(!withRng(rngHash('cashSell',G.year,G.day,B.id),()=>R()<.25))continue;
    if(!TR){ TR={}; for(const t of G.teams)TR[t.id]=teamRating(t.id); mean=avg(Object.values(TR)); }
    const A=G.teams.filter(t=>t.id!==B.id&&['win','next','star'].includes(planOf(t))&&aiFlush(t)&&capPay(t.id)<cap*(aiTitleShot(t)?aiCapCeil(t)-.02:.96)&&lgTradeN(t.id)<5&&TR[t.id]<mean+(aiTitleShot(t)?2:1.5)).sort((a,b)=>signFunds(b.id)-signFunds(a.id)||a.id-b.id).slice(0,2);
    for(const a of A){ yield; if(withRng(rngHash('cashSellT',G.year,G.day,B.id,a.id),()=>fdStrengthen({buyers:[a],sellers:[B],per:1,wantF:.4,why:'cash'}))){ n++; break; } } }
  return n; }
/* 올해 AI끼리 거래 건수(tid 없으면 리그 전체) */
const lgTradeN=tid=>(G.lgTrades||[]).filter(t=>t.y===G.year&&(tid==null||t.a===tid||t.b===tid)).length;
function aiTradeWeekly(t,per,dl,base,options){
  const rk=slotRanks(t.id), weak=PSLOTS.filter(k=>k!=='DH'&&rk[k].rank>=8).length;
  let pr=base+gmHeat(t.id)*.1+Math.min(2,weak)*.03+(dl?.16:0);
  if(per!=='season')pr*=WORLD_BUILD?.75:.55; /* 12-18 (cafe: AI-AI trades all winter): off-season tries .75 -> .55 outside world build (same draw, lower bar) */
  if(R()>=pr)return null;
  return aiTradeTry(t.id,options);
}
function delegatedTradeWeek(per,dl,limit,base){
  if(!marketDelegated('aitrade')||lgTradeN()>=limit)return;
  const tid=G.user, t=team(tid);
  withRng(rngHash('delegateTrade',G.year,G.day,tid),()=>{
    const send=()=>{
      const n=lgTradeN(tid);
      const own=aiTradeWeekly(t,per,dl,base);
      if(own||lgTradeN()>=limit||n>=5)return own;
      const other=pick(G.teams.filter(x=>x.id!==tid&&lgTradeN(x.id)<5));
      return other?aiTradeWeekly(other,per,dl,base,{partner:tid}):false;
    };
    if(!withDelegateAiOffice(send))return;
    const r=G.lgTrades[0], home=r.a===tid, partner=home?r.b:r.a;
    if(!home&&r.b!==tid)return;
    const got=home?r.an:r.bn, gave=home?r.bn:r.an;
    for(const k in G.lineup)if(gave.length&&(home?r.bg:r.ag).includes(G.lineup[k]))delete G.lineup[k];
    mail('운영팀',`${tshort(partner)}와 위임 트레이드 성사`,`받은 선수: ${got.join(', ')}\n내준 선수와 조건: ${gave.join(', ')}`,{kind:'트레이드',imp:true});
  });
}
function marketWeek(){ return runStepsSync(marketWeekWork(false)); }
function* marketWeekWork(sliced){ if(!tradeOpen()||G.gameOver)return; gmInit(); const per=period(); const dl=per==='season'&&G.day>=KD(7,1);
  /* 다른 구단끼리 트레이드: 단장 게임답게 시장이 살아 있도록 한 해 15건 안팎(상한 20건, 구단당 5건). 필요한 구단, 압박받는 단장이 먼저 움직이고 마감 직전에 몰린다.
     한 구단이 몰아서 빨아들이지 않게 구단당 횟수는 묶어 둔다. 사용자와의 트레이드(aiOffer)는 따로 돈다 */
  const LGC=WORLD_BUILD?20:32, SWC=WORLD_BUILD?4:6, PB=WORLD_BUILD?.07:.10; /* owner 11-26: livelier AI-AI market outside world build (league cap 20->32, swaps per club 4->6, base weekly try 7%->10%) */
  { const n=(G.lgTrades||[]).filter(t=>t.y===G.year).length; if(n<LGC){ for(const t of G.teams){ if(sliced)yield; if(t.id===ME())continue; if(lgTradeN()>=LGC)break; /* 한 주에 여러 건이 나도 리그 상한을 넘지 않게(검수 11-09w) */ if(aiTradeWeekly(t,per,dl,PB)===false&&R()<.06){ const B=pick(G.teams.filter(x=>x.id!==ME()&&x.id!==t.id)); wire('루머',`${tshort(t.id)}, ${tshort(B.id)}에 트레이드를 제안했지만 조건이 맞지 않았다는 소식입니다.`,{tid:t.id}); } }
    /* 맞트레이드: 서로 약한 자리를 남는 자원으로 바꾼다(AI끼리 밀어주기). 가치가 비슷한 선수끼리라 전력 쏠림 없이 시장만 활발해진다 */
    let swN=0; for(const t of G.teams){ if(sliced)yield; if(lgTradeN()>=LGC)break; if(t.id===ME()||lgTradeN(t.id)>=SWC)continue; if(swN>=3)break; if(R()<(per==='season'?(dl?.2:.09):WORLD_BUILD?.06:.045)){ swN++; /* 12-18: off-season swaps .06 -> .045 outside world build */ aiTradeTry(t.id,{swap:1}); } /* 한 주 맞트레이드 시도 3번까지(코드 리뷰 11-13: 시도 한 번이 무겁다) */ } } }
  if(sliced)yield;
  try{ aiStanceBuy(); }catch(e){}
  if(sliced)yield;
  try{ aiBuilderSell(); }catch(e){}
  if(sliced)yield;
  try{ aiSalaryDump(); }catch(e){}
  if(sliced)yield;
  try{ if(sliced)yield* aiCashSellWork(); else aiCashSell(); }catch(e){} /* owner 11-30: broke clubs sell paid regulars to clubs with money */ /* owner 11-26: rebuilding clubs buy draft picks with cap room */
  try{ delegatedTradeWeek(per,dl,LGC,PB); }catch(e){ console.error(e); }
  if(G.unemp)return;
  const teams=G.teams.filter(t=>t.id!==ME()); const t=pick(teams); const n=teamNeeds(t.id);
  if(n.weak.length&&R()<.6)wire('루머',`${tfull(t)} ${gmOf(t.id).name} 단장, ${SLOTK[n.weak[0]]} 보강을 추진 중이라는 소문입니다.`,{tid:t.id});
  /* 운영 전략 소문: 다른 구단이 무엇을 모으는지 귀띔(난수 흐름을 건드리지 않게 날짜·구단 고정값) */
  { const t2=teams[Math.floor(u01('plr'+G.year,G.day)*teams.length)], pl=planOf(t2); const L={build:`${tshort(t2.id)} 단장이 "베테랑은 값만 맞으면 내준다. 지명권과 어린 선수를 달라"고 했다는 이야기가 돕니다.`,tight:`${tshort(t2.id)}이(가) 연봉 큰 선수를 받아 줄 구단을 찾는다는 소문입니다.`,win:`${tshort(t2.id)}이(가) 유망주를 내주더라도 주전급을 데려오려 한다는 소문입니다.`,star:`${tshort(t2.id)} 구단주가 이름값 있는 선수를 원한다는 이야기가 돕니다.`}[pl]; if(L&&u01('plq'+G.year,G.day+t2.id)<.3)wire('루머',L,{tid:t2.id}); }
  if(R()<.25)slotsHold(()=>{ const best=aiInterestPick(teams);
    if(best&&(WORLD_BUILD||!(((G.intM=G.intM||{})[best.p.id]??-1e9)>G.day-90)&&(G.intM[best.p.id]=G.day,true)))mail('운영팀',`${tfull(best.T)}, ${best.p.name}에 관심`,`${tfull(best.T)} ${gmOf(best.T.id).name} 단장이 ${best.p.name}(${posLabel(best.p)})에 관심을 보인다는 이야기가 들립니다. 시장 가치를 확인해 보세요.`,{kind:'트레이드',ref:best.p.id,face:best.p.id,acts:[{l:'시장 가치 보기',a:'findMine',v:best.p.id}]}); }); /* 읽기만 하는 평가 묶음: 리그 자리표를 한 번만(성능) */
}
/* "club X is interested in our player" rumor target: the user's player another club values most, among realistic targets only
   (owner 12-18: never a club icon or league face, 29h lgfRumorOk; world build keeps the old pick). No RNG */
function aiInterestPick(teams){ let best=null; const ok=WORLD_BUILD?null:(st=>{ const M=new Map(); return p=>{ if(!M.has(p.id))M.set(p.id,lgfRumorOk(p,st)); return M.get(p.id); }; })(startersOf(G.user));
  for(const T of teams){ for(const p of domestic(G.user)){ if(p.ys||(p.joinY>G.year)||ok&&!ok(p))continue; const v=tval(T,p,'in')-tradeNeed(T,0); if(v>=3&&(!best||v>best.v))best={T,p,v}; } }
  return best; }
function marketDaily(){ if(G.gameOver)return; gmInit(); const per=period(); try{ stOverCheck(); }catch(e){} try{ foDaily(); }catch(err){} try{ aiForeignDaily(); }catch(err){} try{ lgfFaBuzz(); }catch(err){} /* FA buzz for league faces / club icons (29h, owner 12-18) */ /* 기다려 준 기한이 지난 선수를 먼저 정리해야 약속(가장 적극적인 구단)과 결과가 맞는다 */
  if(per==='season'&&G.day===tradeDL()-(WORLD_BUILD?0:3)){ for(let i=0;i<2;i++){ try{ if((G.offers||[]).length<4)aiOffer(); }catch(e){} } } /* cafe 12-07: last-minute offers to our club came on deadline day itself and expired that night before we could answer; they now come 3 days earlier (world build unchanged) */
  if(per==='season'&&G.day===tradeDL()){ for(let i=0;i<3;i++)if((G.lgTrades||[]).filter(t=>t.y===G.year).length<(WORLD_BUILD?20:32))aiTradeTry(); /* 마감일 막판 거래 */  }
  if(per==='season')try{ aiDeadlinePush(); }catch(e){}
  jobsDaily(); }

/* owner 12-06 (dynasty pressure): deadline push by the standings, not only by plan. In the last 10 days before the trade deadline each AI club
   in the race (2nd-4th, within 8 games of first, not the runaway leader, cash and cap room as aiStanceBuy) tries once, on its own seeded day,
   to buy immediate help from clubs out of it (8th or lower, or 8+ games behind 5th) and from build/tight clubs outside the top 5. Same fdStrengthen path,
   prices and guards (per-club 5, league 20, domTradeTax, final evalTrade check). Seeded per club (main R() count unchanged); off in world build. */
/* deadline side of one standings row: 'buy' | 'sell' | 'in' (playoff place, not buying) | 'out'. Same judgment for every club (aiDeadlinePush skips only our club).
   One league: buy = 2nd-4th within 8 games of first; sell = 8th or lower, or 8+ games behind 5th; in = top 5.
   Two leagues (plan stage 4): by the club's own league. in = holds a playoff seed; buy = in, below the league's best record, 1-4 on the 10-club scale (raceEq r10) and within 8 games of the league leader;
   sell = out of the seeds and r10 8+ or 8+ games behind the league's last seed. A league 2nd/3rd club never sells. */
function dlSide(r,i,S){ const gbOf=(a,b)=>((a.w-b.w)+(b.l-a.l))/2, x=raceOn()&&raceInfo(r.tid)||null;
  if(x){ if(!x.in)return x.r10>=8||gbOf(raceCutRow(r.tid,S)||S[4],r)>=8?'sell':'out'; return x.idx>1&&x.r10<=4&&gbOf(raceLgRows(r.tid,S)[0],r)<=8?'buy':'in'; }
  if(i>=7||gbOf(S[4],r)>=8)return 'sell'; if(i>=1&&i<=3&&gbOf(S[0],r)<=8)return 'buy'; return i<5?'in':'out'; }
function aiDeadlinePush(){ if(WORLD_BUILD||period()!=='season')return 0; const dl=tradeDL(); if(!(G.day>=dl-10&&G.day<dl))return 0;
  const P=G.dlPush=G.dlPush&&G.dlPush.y===G.year?G.dlPush:{y:G.year,done:[]}; let S=null; try{ S=standingsNow(); }catch(e){ return 0; } if(!S||S.length<6)return 0;
  const top=S[0]; if(top.w+top.l<60)return 0;
  const L=(()=>{ try{ return domLead(); }catch(e){ return null; } })(), cap=capOf(sponSeason()), side=S.map((r,i)=>dlSide(r,i,S));
  const out=S.filter((r,i)=>r.tid!==ME()&&side[i]==='sell').map(r=>team(r.tid)).filter(Boolean);
  for(const t of G.teams){ const i=S.findIndex(r=>r.tid===t.id); if(t.id!==ME()&&i>=0&&side[i]==='out'&&!out.includes(t)&&['build','tight'].includes(planOf(t)))out.push(t); } /* a build/tight club still in a playoff place does not sell at the deadline */
  let n=0;
  for(const r of S.filter((r,i)=>side[i]==='buy')){ if(r.tid===ME()||P.done.includes(r.tid))continue; const A=team(r.tid); if(!A||(L&&L.tid===A.id))continue;
    const day=dl-1-Math.floor(withRng(rngHash('dlPush',G.year,A.id),()=>R())*10); if(G.day<day)continue; P.done.push(A.id);
    const hot=A.allIn===sponSeason()||despOf(A)>=.5||aiTitleShot(A);
    if((A.cash||0)<=(hot?-5000:-3000)||capPay(A.id)>=cap*(hot?aiCapCeil(A)-.02:.98)||lgTradeN(A.id)>=5||lgTradeN()>=20)continue;
    const sellers=out.filter(B=>B.id!==A.id); if(!sellers.length)continue;
    const k=withRng(rngHash('dlPushTrade',G.year,A.id),()=>fdStrengthen({buyers:[A],sellers,per:1,wantF:.4}))||0; /* 12-06d review: the push's own draws (pick branch, talks) are seeded too: main R() count as the parent */ if(k){ n+=k; dlPushEvent(A.id); } }
  return n; }
function dlPushEvent(tid){ return tid; } /* counting hook for tools (check-dynasty-1206) */
