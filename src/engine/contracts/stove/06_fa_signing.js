/* FA 보상 기준 연봉: 직전 연봉 협상에서 요구액을 넘겨 올려 준 몫은 빼고(41_salary_talks salCompCap) */
function faCompBase(p){ return p.salCompCap&&p.salCompCap.y===G.year?Math.min(p.sal,p.salCompCap.a):p.sal; }
const FA_SIGN_RETRY=new WeakMap();
/* FA contract bookkeeping shared by the FA market (faSignRun) and unsigned-FA contracts (signFree with p.faLeft, review 12-05 #67/#68): FA contract flag, years,
   FA count and last FA year (requalification), and the external-FA count of this winter's market. No RNG */
function faContractBook(p,years){ const sy=faContractWinter(); p.yrs=years; p.cyrs=years; p.faC=true; p.ext=false; p.faN=faPriorN(p)+1; p.lastFA=sy; delete p.faRq; if(!WORLD_BUILD&&p.team!=null)p.faT={t:p.team,y:sy}; else delete p.faT; } /* faT: the club that signed him and the winter (16b tradeFaceNewFA); not written while the world is built (start world unchanged) */
function faOutAdd(tid){ if(G.fa){ G.fa.outN=G.fa.outN||{}; G.fa.outN[tid]=(G.fa.outN[tid]||0)+1; } }
function faSign(p,offers,meeting,force){if(!p||!G.fa||!(G.fa.pool||[]).includes(p.id))return;const C=_faPC,game=G,source=FO_RNG,signature=JSON.stringify([G.day,offers,meeting?.length?meeting:null,force||null]),book=FA_SIGN_RETRY.get(game)||new Map(),prior=book.get(p.id),values=prior&&prior.market===G.fa&&prior.source===source&&prior.signature===signature?prior.values.slice():[],undo=faSigningUndo(p,offers,meeting,force);let i=0;_faPC=null;
  FO_RNG=()=>{if(i<values.length)return values[i++];const v=(source||FO_RNG0)();values.push(v);i++;return v;};
  try{const r=faSignRun(p,offers,meeting,force),rec=(G.fa.results||[]).find(x=>x.id===p.id&&x.to===p.team);if(rec&&!(G.fa.pool||[]).includes(p.id)&&typeof champFundUse==='function')champFundUse(rec.to);book.delete(p.id);if(!book.size)FA_SIGN_RETRY.delete(game);return r;}
  catch(e){undo();worldReset();_chronGame=null;_chronIds=null;_chronSources=null;book.set(p.id,{market:G.fa,source,signature,values});FA_SIGN_RETRY.set(game,book);throw e;}
  finally{FO_RNG=source;if(C){C.k=null;_faPC=C;}}}  /* 계약 중에는 입찰 캐시를 끄고, 끝나면 비운다 */
/* 우리 제안이 지금 실제로 계약까지 갈 수 있는지: 사인 관문(faSignRun)과 같은 검사(외부 FA 한도·정원·계약 자금). 막히면 그 이유, 아니면 ''.
   시장 보고·우선 제안·라스트 룩·사인 관문이 같은 판정을 쓴다(제보 11-19: 보고는 '가장 좋다'인데 관문에서 말없이 빠져 계약도 안내도 없었다) */
function faUserBlock(p,o){ if(!p||!o||G.unemp)return ''; { const w=faWoWhy(p,G.user); if(w)return w; } if(faOutBlocked(G.user,p))return `외부 FA 영입 한도(${faCapN()}명)를 채웠습니다.`; if(faRosterFull(G.user))return rosterFullMsg(G.user); const f=faFundsCheck(p,o,G.user); if(f)return f.msg; const cc=faCapCheck(p,o); return cc&&!cc.ok?cc.msg:''; } /* 상한 결재까지 같은 판정(사인 관문의 faCapCheck): 제안 뒤 연봉 합계가 늘면 보고에서도 막힌 제안으로 본다 */
/* cafe 12-15b (폰세형 그립다, save checked): our own FA had demanded a trade (p.wantOut, 29e), so faScore is -1 for us and he never re-signs here.
   The agent still said '이 선이면 이야기가 됩니다', every report said our offer was best and the conclusion only said he had not signed yet.
   The rule stands (every club); now it is told: negotiation, market report, decision and conclusion all read it through faUserBlock. No RNG */
function faWoWhy(p,tid){ return p&&tid!=null&&p.faFrom===tid&&woActive(p,tid)?`${p.name}은(는) 트레이드를 요구했던 선수라 원소속 구단과는 다시 계약하지 않겠다고 합니다.`:''; }
function faSignRun(p,offers,meeting,force){ /* force: a meeting quote that already won this day's decision (faMeetFlush); signs if that club can still sign him */
  { const uo=G.unemp?null:offers.find(o=>o.tid===G.user&&!o.auto), why=uo?faUserBlock(p,uo):''; if(why){ offers=offers.filter(o=>o!==uo); if(G.fa.offers[p.id]){ delete G.fa.offers[p.id]; stop('FA',`${p.name} 측이 계약을 결정하는 날 우리 제안은 계약할 수 없는 상태여서 비교에서 빠졌고, 제안을 거둬들였습니다. ${why} 사정이 풀리면 협상실에서 다시 제안할 수 있습니다.`,p.id); } } } /* 막힌 우리 제안을 말없이 빼면 선수가 '제시함'으로 남아 기다리다 계약 실패로 끝났다(제보 11-19). AI 제안은 faPruneAi가 같은 검사로 정리한다 */
  if(force&&!((force.auto?faAiOk(force.tid,p,force):force.tid!==ME())&&!faOutBlocked(force.tid,p)&&!faRosterFull(force.tid)&&!faFundsCheck(p,force,force.tid)&&force.annual<=vetValue(p,force.years)&&(force.auto||faAiCapOk(force.tid,p,force)&&faAiOk(force.tid,p,force))))force=null; /* the club filled up since: the ordinary offers decide (same rule, this flush's stream). review9 12-12: checked before the empty-list return, so a still-eligible meeting winner signs even when every bidding club filled up meanwhile */
  offers=offers.filter(o=>!faOutBlocked(o.tid,p)&&!faRosterFull(o.tid)&&!faFundsCheck(p,o,o.tid)&&(o.auto?faDelegateCanBid(p)&&o.annual<=vetValue(p,o.years)&&withDelegateAiOffice(()=>faAiCapOk(o.tid,p,o)):o.tid===ME()||o.annual<=vetValue(p,o.years)&&faAiCapOk(o.tid,p,o))); if(!offers.length&&!force)return; /* 정식 선수가 꽉 찬 구단은 계약할 수 없다(검수 11-09r) */
  let capC=null; { const uo=G.unemp?null:offers.find(o=>o.tid===G.user&&!o.auto); if(uo){ capC=faCapCheck(p,uo); if(capC&&!capC.ok){ offers=offers.filter(o=>o!==uo); delete G.fa.offers[p.id]; stop('FA',`${p.name} 측이 우리 조건에 사인하려 했지만 구단주 결재가 나지 않아 제안을 거둬들였습니다. ${capC.msg}`,p.id); capC=null; if(!offers.length&&!force)return; } } } /* 사인 직전에 구단주가 그때 연봉 합계로 다시 본다: 여러 FA에게 동시에 낸 제안이 하나씩은 통과해도 합치면 한도를 넘는다(사용자 11-13) */
  let best=null,bs=-1; const shop=agShopN(p)>0; const ng=G.fa&&G.fa.neg&&G.fa.neg[p.id]; const U=ME();
  if(force){ best=force; offers=offers.filter(o=>o.tid!==force.tid).concat(force); meeting=null; } else /* 야인이면 G.user는 전 구단(이제 AI) 번호: 사용자 몫 처리·소식은 ME() 기준(검수 11-14) */
  for(const o of offers){ if(o.tid===U&&!o.auto&&ng&&ng.closed)continue;
    const sc=o.auto?withRng(rngHash('delegateFaScore',G.year,G.day,p.id,U),()=>withDelegateAiOffice(()=>faScore(p,o)*(shop?1:rnd(.96,1.04)))):faScore(p,o)*(shop?1:rnd(.96,1.04)); if(sc>bs){bs=sc;best=o;} } /* 대어는 시장 보고 결과대로 결정한다 */
  if(!best)best=offers.find(o=>o.tid!==U); if(!best)return; /* 우리와 협상을 접은 선수는 우리 제안만 남아 있어도 사인하지 않는다 */
  if(meeting?.length&&!WORLD_BUILD){
    // Keep the normal candidate rolls even when a meeting quote eventually wins.
    const quoted=new Set(offers.map(o=>o.tid));
    for(const o of meeting){
      if(quoted.has(o.tid))continue;
      const sc=faMeetingRoll(rngHash('faMeetScore',G.year,G.day,p.id,o.tid),
        ()=>faAiOk(o.tid,p,o)?faScore(p,o)*(shop?1:rnd(.96,1.04)):-1);
      if(sc>bs){bs=sc;best=o;}
    }
    if(!offers.includes(best)){ if(_faMeetQ){ _faMeetQ.push({id:p.id,offers:offers.slice(),best}); return; } offers.push(best); } /* review 7: applied after the day's normal market (faMeetFlush) */
  }
  const commit=()=>faSignCommit(p,offers,best,capC,ng,U);
  return best.auto?withRng(rngHash('delegateFaCommit',G.year,G.day,p.id,U),commit):commit();
}
function faSignCommit(p,offers,best,capC,ng,U){
  if(!(WORLD_BUILD>0)&&(best.tid!==U||best.auto)&&best.tid!==p.faFrom&&!best.snt){ const ru=Math.max(0,...offers.filter(o=>o.tid!==best.tid).map(o=>o.terms?o.terms.annual+Math.round((o.terms.bonus||0)/Math.max(1,o.years||1)):o.annual)); if(ru>best.annual){ const na=Math.min(Math.ceil(ru/5)*5,Math.max(best.annual,(best.auto?withDelegateAiOffice(()=>faWorth(team(best.tid),p,best.years)):faWorth(team(best.tid),p,best.years)))), o2={...best,annual:na}; if(na>best.annual&&(best.auto?withDelegateAiOffice(()=>faAiCapOk(best.tid,p,o2)):faAiCapOk(best.tid,p,o2))&&!faFundsCheck(p,o2,best.tid))best=o2; } } /* cafe 11-23: an outside AI club that wins on fit (agent, appeal) still matches the runner-up's money up to its own worth, so the price reflects the competition. The home club keeps its home discount (the player chose to stay for less: faScore home factor, 11-09r). No RNG */
  // Freeze the funded split while the player is still a free agent. His old
  // salary, the club's depth chart and the payroll all change on assignment.
  const payment=best.auto?withDelegateAiOffice(()=>aiFaPayment(p,best)):
    best.tid!==U?aiFaPayment(p,best):null;
  // A December quote can survive a January minimum-salary increase. The
  // funding check and payroll already use the floor. Record that same deal.
  // QC 12-18: a November deal is for next season, so the floor is that season's minimum.
  const minS=WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(sponSeason()));
  if(payment&&!best.terms&&best.annual<minS&&
     (best.auto?withDelegateAiOffice(()=>aiRecruitOn(best.tid)):aiRecruitOn(best.tid)))
    best={...best,annual:minS};
  const lostWhy=(()=>{ const mine=G.unemp?null:offers.find(o=>o.tid===G.user); return mine&&best.tid!==G.user&&!(ng&&ng.closed)?faLostWhy(p,mine,best):''; })(); /* 소속을 바꾸기 전에(구단 매력은 그때 선수단으로 본다) */
  try{ agDealAdd(p,best.tid,best.annual); if(p.ask0&&best.annual<p.ask0*.8)p.agBad=G.year; const ag=agentOf(p); agRelAdd(ag,5,`${p.name} 계약`,best.tid); agMemSet(ag,best.tid,'ok',p.id); for(const o of offers)if(o.tid!==best.tid)agRelAdd(ag,1,`${p.name} 끝까지 경쟁`,o.tid); }catch(e){} /* 계약한 구단 +5, 끝까지 제안한 구단 +1: 사용자·AI 같은 규칙 */
  try{ const L=domLead(); if(L&&best.tid!==L.tid&&(p.faFrom===L.tid||offers.some(o=>o.tid===L.tid))&&domFaMul(team(best.tid),p)>1)domLog('outbid',p.id); }catch(e){} /* 독주 구단의 FA·노린 FA를 경쟁 구단이 가져감 */
  { const X=postCapOut(best.tid,sponSeason()); if(X.amt>0)(G.capPostX=G.capPostX||[]).push({tid:best.tid,s:X.s,pid:p.id,pend:X.list}); } /* 포스팅 신청 선수를 뺀 결재로 데려온 FA: 무산되면 그 시즌 초과 면제(capPostAllow) */
  let ht=null; try{ ht=homeTie(p,best.tid); }catch(e){} try{ relNegOut(p,best.tid,ht?'home':'ok',best.annual,best.years); }catch(e){} /* 12-03 person graph (84c) */ const from=p.faFrom; p.team=best.tid; p.sal=Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),best.annual); faContractBook(p,best.years); try{ woFaLeft(p,from,best.tid); }catch(e){} /* 같은 겨울 계약은 1월에 해도 그 시즌 회차 */ p.faPrevGrade=p.faGrade;
  termsClear(p); { const per=period(); p.faTrY=per==='season'||per==='post'?G.year+1:sponSeason(); } /* 다음 시즌 개막까지 트레이드 금지(faSignLock) */ const BT=best.tid===U&&best.terms?best.terms:null; if(BT){ p.sal=Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),BT.annual); termsApply(p,BT,'fa',ctSeason()); } else if(best.tid!==U||best.auto){ const terms=()=>{ aiFaBonus(p,best,payment); aiNtcGive(p,best.years); try{ sqSignFix(p,'fa',best.years); }catch(e){} try{ ctwAiProm(p,best.tid,best.years); }catch(e){} }; if(best.auto)withDelegateAiOffice(terms); else terms(); } /* AI grants the status promise the player asks (30b_squad_status) */ /* 야인 때 전 구단 계약도 AI처럼 계약금으로 나눈다 */
  const rec={id:p.id,name:p.name,from,to:best.tid,annual:BT?BT.annual+Math.round((BT.bonus||0)/best.years):best.annual,years:best.years,grade:p.faGrade,kind:p.ask0&&best.annual<p.ask0*.6?'cheap':'sign',day:G.day,ask0:p.ask0||null,...(best.auto?{delegated:true}:{}),...(BT?{terms:BT}:{})};
  { const bn=p.ctB&&p.ctB.sy===ctSeason()?(p.ctB.b||0):0, tx=bn>0?`${best.years}년 총액 ${money(p.sal*best.years+bn)}(계약금 ${money(bn)} · 연봉 ${money(p.sal)})`:`${best.years}년 연 ${money(p.sal)}`; story(p,`${best.tid===from?'FA 잔류':'FA 이적'} · ${tname(best.tid)} ${tx}`,'move'); } /* 계약금으로 나눈 계약은 총액도 적는다: 연봉만 적으면 우리 제안보다 훨씬 싸게 간 것처럼 보였다(제보 11-19) */
  if(best.tid!==from){ try{ gmInc(best.tid,'fa'); if(rec.annual*best.years>=6000)gmInc(best.tid,'faBig'); }catch(e){} /* 단장 프로필: 외부 FA, 총액 60억 이상은 대형 */ faOutAdd(best.tid);
    if(best.tid===G.user&&!G.unemp&&faOutN(G.user)>=faCapN()){ const gone=Object.keys(G.fa.offers).map(Number).filter(x=>x!==p.id&&G.players[x]&&G.players[x].faFrom!==G.user); gone.forEach(x=>delete G.fa.offers[x]); /* 외부 FA 한도를 채웠다: 남은 외부 FA 제안은 효력이 없다 */
      if(gone.length)stop('FA',`외부 FA 영입 한도(${faCapN()}명)를 채웠습니다. 다른 구단 FA에게 낸 제안 ${gone.length}건(${gone.map(x=>G.players[x].name).join(', ')})은 효력이 없어 거둬들였습니다. 우리 FA 잔류 협상은 계속할 수 있습니다.`); }
    if(best.snt)sntAfter(p,from,best,rec); /* sign-and-trade (09c): no FA compensation, small cash to the home club, trade record and lock */
    else try{ compStart(p,from,best.tid,rec); }catch(e){ console.error('FA 보상 시작 실패',e); } /* 목록에 들어간 건은 compDaily가 마무리한다 */
  }
  if(best.tid!==from)try{ if(best.auto)withDelegateAiOffice(()=>homeReturn(p,best.tid,ht)); else homeReturn(p,best.tid,ht); }catch(e){} /* 고향 팀 귀향(11-09d) */
  if(capC&&best.tid===U)capOwnerOk(capC,`FA ${p.name} 계약`);
  const uo0=G.fa.offers[p.id]; const userOffered=!!uo0; const whyLost=!uo0?'':uo0.rej?' 우리 제안은 선수가 이미 거절한 조건이었습니다.':faOutBlocked(G.user,p)?` 우리 구단은 외부 FA 영입 한도(${faCapN()}명)를 채워 계약할 수 없었습니다.`:lostWhy||' 우리 제안은 밀렸습니다.';
  delete G.fa.offers[p.id]; G.fa.pool=G.fa.pool.filter(x=>x!==p.id); G.fa.results.unshift(rec); if(!best.auto)prFA(rec); try{ faRzAfterSign(rec,p); }catch(e){} try{ if(!best.auto&&rec.to===U&&from!==U&&rec.annual>=700)ivRequest('fa_sign',{pid:p.id}); else if(from===U&&rec.to!==U&&rec.annual>=500)ivRequest('fa_lost',{pid:p.id}); }catch(e){} if(rec.snt)mvLog('트레이드',p,from,rec.to,`사인 앤 트레이드 · ${ctRecShort(rec)} · ${mvTradeNote(rec.to,from,rec.snt.ret)}`,rec.annual*rec.years,mvTr()); else mvLog('FA',p,from,rec.to,`${from===rec.to?'잔류 ':''}${ctRecShort(rec)}`,rec.terms?ctRecMoney(rec).tot:rec.annual*rec.years);
  const tx=rec.terms?`${termsTxt(rec.terms,true)} · ${ctRecMoney(rec).txt}`:`${rec.years}년 연 ${money(rec.annual)}`;
  const prevU=!G.unemp&&G.fa&&G.fa.prevU!=null&&from===G.fa.prevU&&from!==U&&rec.to!==from; /* 이직·경질 전 맡았던 구단의 FA: 보상은 그 구단 몫이라 '우리 제안이 밀렸다'로만 알리지 않는다(사용자 제보 11-14) */
  const t=rec.snt?sntTxt(p,rec):rec.to===U?(from===U?`${p.name}와(과) 잔류 계약했습니다. ${tx}.`:`FA ${p.name}을(를) 영입했습니다. ${tx}.${rec.compPlayer?` 보상선수로 ${rec.compPlayer}이(가) 떠났습니다.`:''}${rec.compCash?` 보상금 ${money(rec.compCash)}.`:''}`)
    :prevU?`전 소속 구단 FA ${p.name}(${rec.grade}등급)이(가) ${tname(rec.to)}와(과) 계약했습니다(${rec.years}년 연 ${money(rec.annual)}). 보상(${rec.compPlayer?`보상선수 ${rec.compPlayer}, `:''}${rec.compCash?`보상금 ${money(rec.compCash)}`:'보상선수 또는 보상금'})은 원소속 ${tname(from)}이(가) 받습니다.${userOffered?whyLost:''}`
    :from===U?`${p.name}이(가) ${tname(rec.to)}와(과) 계약했습니다(${rec.years}년 연 ${money(rec.annual)}).${rec.compPlayer?` 보상선수로 ${rec.compPlayer}을(를) 받았습니다.`:''}${rec.compCash?` ${rec.grade}등급 보상금 ${money(rec.compCash)}을(를) 받았습니다(결산에 반영).`:''}`
    :`${tname(rec.to)}이(가) FA ${p.name}(${p.faGrade}등급)을 ${rec.years}년 연 ${money(rec.annual)}에 잡았습니다.${whyLost}`;
  if(rec.to===U)addLog(t);
  if(rec.to===U||from===U||userOffered||prevU)stop('FA',t,p.id); else if(rec.snt)wire('트레이드',t,{ref:p.id,tid:rec.to}); else if(rec.grade!=='C'||rec.annual>=500)wire('FA',t,{ref:p.id,tid:rec.to});
  if(!rec.snt)teamMeetingSigning('fa',p,rec.to);
  delete p.faFrom; delete p.ask; milLate(p,p.team);
}
/* AI 제안이 지금도 유효한가: 영입 한도·정원·샐러리캡·관심(faInterest가 0이면 새로 입찰하지 않을 구단)을 다시 본다(검수 11-08: 계약할 수 없는 구단의 제안이 몸값을 올리고 마감 때 계약까지 됨) */
function faAiOk(tid,p,o,planning=false){ if(tid===ME()){
  const interest=G.fa?.rz?.it?.[p.id]?.[tid];
  return faDelegateBid(p,o||interest)?withDelegateAiOffice(()=>faAiOk(tid,p,o)):false;
} /* 전임 단장의 AI 제안은 우리 구단 이름으로 남지 않는다 */ return (!o||o.annual<=vetValue(p,o.years))&&!faOutBlocked(tid,p)&&!faRosterFull(tid)&&(o?.leg||faInterest(team(tid),p)>0)&&faAiCapOk(tid,p,o)&&(!o||(planning?aiFaBidFunds(tid,p,o):!faFundsCheck(p,o,tid))); }
function faPruneAi(id){
  const F=G.fa, ai=F?.ai?.[id], p=G.players[id];
  if(!ai||!p)return;
  for(const k of Object.keys(ai)){
    const tid=+k, o=ai[k];
    if(!faAiOk(tid,p,o)){ delete ai[k]; continue; }
    // Don't keep bidding starter money for a job we have already filled.
    // Leave renewals, user offers and final negotiations alone.
    const rec=F.rz?.it?.[id]?.[k];
    if(!o||!rec||!aiRecruitOn(tid)||tid===G.user&&!G.unemp||tid===p.faFrom||p.foreign||
       !faRzOn()||F.mk?.[id]?.final||rec.wmv===(G.mvN||0))continue;
    const worth=faMeetingRoll(rngHash('faReview',G.day,tid,id),()=>faRzW(team(tid),p,rec));
    if(o.annual>Math.max(MIN_SAL*3,worth*1.25)&&aiFaFit(tid,p).wins<.2)delete ai[k];
  }
}
/* 이미 닫힌 옛 FA 시장에 고립된 미계약 선수 복구: 은퇴 추첨 없이 무적 시장에 한 번만 편입한다. */
function faClosedFix(){ const F=G.fa; if(!F||!F.closed||!Array.isArray(F.pool))return 0; let n=0; const keep=[];
  for(const id of F.pool){ const p=G.players[id]; if(!p||p.team!=null)continue; if(p.foreign||p.prospect||p.ovsWait){ keep.push(id); continue; }
    const from=p.faFrom, fl=!(WORLD_BUILD>0)&&from!=null&&team(from)&&p.faGrade?{from,g:p.faGrade,prev:p.faPrevSal??p.sal??0,d0:G.day,ask0:(p.ask&&p.ask.annual)||0,fr:faFringe(p)?1:0}:null; /* review 13 (12-02, #46): keep proven unsigned-FA rights (club, grade, compensation salary, last ask) like faClose; no evidence -> ordinary free agent. No RNG */
    toFree(p,'FA 미계약 · 무적 시장 복구'); if(fl){ if(!(fl.ask0>0))fl.ask0=freeAsk(p); p.faLeft=fl; } if(F.offers)delete F.offers[id]; if(F.ai)delete F.ai[id]; n++; }
  F.pool=keep; return n; }
/* 1-25 close: a rejected offer of ours still signs when it beats what the player would really get instead (cafe 11-22 follow-up).
   With AI bids on the table faSign simply compares ours with them; otherwise the fallback in faClose order: the home cheap re-sign, the payroll-floor club's deal, else the free-agent ask. No randomness */
function faCloseFloorOk(p,uo,aiN,cheapOk,low,floorDeal){ if(aiN)return true; const sU=faScore(p,{tid:G.user,...uo}); if(cheapOk)return sU>=faScore(p,{tid:p.faFrom,annual:low,years:p.age<=28?2:1}); const fd=floorDeal(); return fd?sU>=faScore(p,fd):uo.annual>=freeAsk(p); }
function faClose(){ if(faDecisionBlock())return;
  const F=G.fa; if(!F)return; if(F.closed){ faClosedFix(); return; } let cheap=0, gone=0, floorN=0;
  for(const id of F.pool)faPruneAi(id);
  for(const id of [...F.pool]){ const p=G.players[id]; if(!p||p.team!=null)continue;if(faFinalSettle(p,G.day,true)&&p.team!=null)continue;
    faPruneAi(id); /* 앞선 계약으로 정원이 찬 구단의 제안은 선수마다 다시 정리(검수 11-09r) */ const ai=F.ai[id]||{}; const offers=Object.entries(ai).map(([tid,o])=>faAiQuote(tid,o)).filter(o=>!faOutBlocked(o.tid,p));
    const from=p.faFrom, H=faHomeCheap(p), low=H.low;
    const mk=agMk(p); const ready=!mk||mk.done||mk.round>=mk.need&&(!mk.ll||G.day>mk.ll.until); if(mk&&ready)mk.done=true;
    { const n=G.unemp||F.offers[id]?null:F.neg&&F.neg[id]; if(n&&n.cutO&&!faOutBlocked(G.user,p)){ n.closed=false; ctReset(n); delete n.fold; n.counter=null; n.mood=Math.max(n.mood,45); F.offers[id]={...n.cutO,rej:true}; delete n.cutO; } } /* a broken-off talk's last offer gets the same close look as a rejected one (cafe 11-22 follow-up) */
    const cheapOk=ready&&H.ok;
    const floorDeal=()=>{ const fl=floorOf(G.year); const lt=G.teams.filter(x=>(x.id!==ME()||faDelegateCanBid(p))&&x.id!==from&&capPay(x.id)<fl&&rosterN(x.id)<ROSTER_MAX&&!faOutBlocked(x.id,p)).sort((a,b)=>capPay(a.id)-capPay(b.id))[0]; return ready&&lt&&(p.age<=35||!WORLD_BUILD&&!retireVetRule(p))&&ovr(p)>=42?{tid:lt.id,annual:round5(Math.max(low,Math.min(p.ask.annual,(fl-capPay(lt.id))*.6))),years:p.age<=31?2:1,...(lt.id===ME()?{auto:true}:{})}:null; }; /* 연봉 하한을 채워야 하는 구단의 마감 계약(아래) */
    { const uo=G.unemp?null:F.offers[id]; if(uo&&!faOutBlocked(G.user,p)&&(!uo.rej||(WORLD_BUILD?faScore(p,{tid:G.user,...uo})>=faScore(p,{tid:from,annual:low,years:p.age<=28?2:1}):faCloseFloorOk(p,uo,offers.length,cheapOk,low,floorDeal))))offers.push(Object.assign({tid:G.user},uo)); } /* rejected user terms still sign at close if they beat the real fallback: the home cheap deal when it exists, else the free-agent ask (cafe 11-22) */ /* 선수가 거절한 조건은 마감 때도 계약되지 않는다. 다만 원소속 구단 헐값 계약(아래)보다 나은 제안을 두고 더 나쁜 조건으로 가지는 않는다(제보 11-19) */
    if(ready&&offers.length){
      if(offers.every(o=>o.auto))withRng(rngHash('delegateFaClose',F.y0,id),()=>faSign(p,offers));
      else faSign(p,offers); if(p.team!=null)continue; } /* 정원·결재 등으로 계약하지 못하면 미계약 후속 처리까지 진행한다. */
    /* 원소속 AI 구단이 쓸모를 인정하면 헐값 계약으로 붙잡는다(실제 2025년 하주석 1년 1억1천만원 등). 20대는 1+1처럼 2년으로 묶는 경우가 많다 */
    if(cheapOk){ faSign(p,[{tid:from,annual:low,years:p.age<=28?2:1}]); if(p.team===from){ const r=F.results[0]; if(r&&r.id===p.id){ r.kind='cheap'; } cheap++; wire('FA',`${p.name}, 원소속 ${tname(from)}와(과) ${p.yrs}년 연 ${money(low)} 헐값 계약`,{tid:from,ref:p.id}); continue; } }
    if(ready&&from===ME()&&faDelegateCanBid(p)){
      const own=withDelegateAiOffice(()=>faHomeCheap(p));
      if(own.ok)withRng(rngHash('delegateFaHomeClose',F.y0,id),()=>faSign(p,[{tid:from,annual:own.low,years:own.years,auto:true}]));
      if(p.team===from){ F.results[0].kind='cheap'; cheap++; continue; }
    }
    /* 연봉 하한에 못 미치는 구단은 남은 FA로 채운다 */
    { const fd=floorDeal(); if(fd){ if(fd.auto)withRng(rngHash('delegateFaFloor',F.y0,id),()=>faSign(p,[fd])); else faSign(p,[fd]); if(p.team===fd.tid){ floorN++; continue; } } }
    if(!(WORLD_BUILD>0)&&from!==ME()&&sntClose(p))continue; /* cafe 11-23: sign-and-trade before the player goes unsigned (09c). AI home club only; our FA needs our answer (sntYes). The agent's market check (ready) is about comparing offers, and this player has none */
    /* 카페 11-23 마인2라: 우리 제안이 있었는데 계약 없이 은퇴·무적이 되면 까닭을 알린다(난수 없음) */
    { const uo=G.unemp?null:F.offers[id]; if(uo){ const fa=freeAsk(p), why=faOutBlocked(G.user,p)?`이번 겨울 외부 FA 영입 한도(${faCapN()}명)를 채웠습니다.`:!ready?'선수가 시장 확인을 끝내지 못한 채 시장이 닫혔습니다.':uo.rej&&uo.annual<fa?`선수가 이미 거절한 조건(${uo.years}년 연 ${money(uo.annual)})이었고, 마감 때 받아들일 최소 조건(연 ${money(fa)})에도 못 미쳤습니다.`:(faUserBlock(p,{tid:G.user,...uo})||'계약 조건을 맞추지 못했습니다.');
      stop('FA',`${p.name}에게 제안해 두었지만 FA 시장이 닫힐 때까지 계약하지 못했습니다. ${why} ${p.name}은(는) ${(p.age<=35||!retireVetRule(p))&&ovr(p)>=33?(WORLD_BUILD?'무적 선수로 남습니다(선수 시장에서 다시 영입할 수 있습니다).':'미계약 FA로 남습니다. 시장에서 다시 영입할 수 있고, 다른 구단 출신이면 보상금 규정이 그대로 적용됩니다.'):'은퇴합니다.'}`,id); } }
    /* 아무도 찾지 않은 선수: 유니폼을 벗는다 */
    F.pool=F.pool.filter(x=>x!==id);
    p.agBad=G.year; /* 미계약은 나쁜 협상: 다음 겨울에 에이전트를 바꾸기도 한다 */ if((p.age<=35||!retireVetRule(p))&&ovr(p)>=33){ const fl=WORLD_BUILD?null:{from,g:p.faGrade||'C',prev:p.faPrevSal??p.sal??0,d0:G.day,ask0:(p.ask&&p.ask.annual)||0,fr:faFringe(p)?1:0}; /* fr: 1군 언저리 미계약 FA(30세 이상은 한 시즌 넘게 못 구하면 은퇴, freeYear) */ mvLog('FA 미계약',p,from,null,fl?'FA 시장 종료 · 미계약 FA':'FA 시장 종료 · 무적 선수'); /* 저니맨(11-20 사용자): 36세 이상도 은퇴 기준에 안 걸리면 무적 선수로 다른 구단을 기다리고, 아무도 데려가지 않으면 새해에 은퇴한다(freeYear) */ toFree(p,fl?'FA 미계약':'FA 미계약 · 무적 선수'); if(fl){ if(!(fl.ask0>0))fl.ask0=freeAsk(p); /* review 13 (12-02, #45): keep his last market ask (4.7 became 8.5 at close); the ordinary floor only when he had none */ p.faLeft=fl; wire('FA',`${p.name}(${p.age}세)은(는) 계약하지 못한 채 미계약 FA로 남습니다. 데려가는 구단은 ${tshort(from)}에 ${fl.g}등급 보상금을 냅니다.`,{tid:from,ref:p.id}); } /* owner 11-26 (real KBO): an unsigned FA stays an FA, grade compensation still applies; the ask falls over time (faLeft, 44_free_agents) */ gone++; continue; } /* 2년 동안 다른 구단을 기다린다 */
    wire('FA',`${p.name}(${p.age}세)이(가) 새 팀을 찾지 못하고 은퇴했습니다.`,{ref:p.id}); if(from===ME())note('FA',`우리 구단 출신 FA ${p.name}이(가) 계약하지 못하고 은퇴했습니다.`);
    { let rec=null; try{ rec=retireRecord(p); }catch(e){} try{ p.team=from; obFromPlayer(p,rec); p.team=null; }catch(e){} } dropP(id); gone++; } /* 정상 은퇴와 같이 통산 기록·명예의 전당 심사 */
  F.closed=true; F.cheapN=cheap; F.retN=gone;
  note('FA',`FA 시장이 사실상 끝났습니다. 스프링캠프 전까지 계약하지 못한 선수 중 ${cheap}명은 원소속 구단과 헐값 계약했고, ${floorN?`${floorN}명은 연봉 하한을 채워야 하는 구단과 계약했고, `:''}${gone}명은 무적 선수로 남거나 은퇴했습니다. 무적 선수는 풀린 해 다음 해까지(두 번째 새해를 맞기 전) 계약하지 못하면 은퇴합니다.`); }
/* 1월 10일: 우리 구단 출신 미계약 FA가 있으면 알린다 */
function faUnsignedNote(){ const F=G.fa; if(!F||F.closed)return; const L=F.pool.map(id=>G.players[id]).filter(p=>p&&p.team==null&&p.faFrom===ME()); if(!L.length)return;
  stop('FA',`우리 구단 출신 미계약 FA ${L.length}명: ${L.map(p=>`${p.name}(요구 ${p.ask.years}년 연 ${money(p.ask.annual)})`).join(', ')}. 스프링캠프 전날(1월 24일)까지 계약하지 못하면 원소속 구단이 헐값에 다시 잡거나 연봉 하한을 채워야 하는 구단이 데려갈 수 있습니다. 그마저 없으면 35세 이하로 기량이 남은 선수는 무적 선수로 남고(2년 안에 계약하지 못하면 은퇴), 나머지는 은퇴합니다. 잡으려면 FA 시장에서 제안하세요.`); }
