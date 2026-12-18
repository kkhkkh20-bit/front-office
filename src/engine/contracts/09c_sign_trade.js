/* ===== Sign-and-trade (사인 앤 트레이드, owner request cafe 11-23) =====
 A FA who would otherwise go unsigned because outside clubs are deterred by the FA compensation (A/B grade) is signed by his home club
 and traded at once to a club that wants him. The buyer owes no compensation (no 보상선수·보상금); the home club gets a small cash return
 (a share of compensation or a starter-level market-value floor). It is one atomic faSign whose single offer carries `snt`: faSignRun skips compStart and calls sntAfter
 (cash, trade record, 30-day re-trade lock). Same rules for AI clubs and us:
 - AI home club: at market close, before the unsigned (무적) fallback (faClose -> sntClose).
 - our FA: an AI club asks by mail (sntMail, weekly from week 6); nothing happens without our answer (sntYes / sntNo).
 - an AI club's FA: we ask from the FA room (sntAsk). The AI home club agrees when the player is unlikely to sign with it
   (no club, home included, has an offer after SNT_DAY days), if the cash covers its opportunity cost and the player accepts the destination.
 Buyer choice: faInterest without the compensation factor (nc) >= SNT_IT, worth covers the price, roster/cap/cash room. Deterministic.
 No main RNG: faSign runs under withRng(rngHash('snt1123',...)). State: G.fa.snt[pid] (mail answers), G.fa.sntN (count); both per market. */
const SNT_IT=.3, SNT_RET=.25, SNT_DAY=21, SNT_MAIL=42;
function sntComp(p){ const ps=p.faPrevSal||p.sal||0; return p.faGrade==='A'?ps*2:p.faGrade==='B'?ps:ps*1.5; } /* same cost as faInterest compF */
function sntRet(p){ return round5(Math.max(sntComp(p)*SNT_RET, !WORLD_BUILD&&ovr(p)>=58?marketSal(ovr(p))*.4:0)); }
function sntHomeWhy(p,k){
  const t=team(p.faFrom);
  if(!t)return '원소속 구단을 찾을 수 없습니다.';
  if(k.ret<sntRet(p))return '원소속 구단이 선수 가치에 견줘 현금 대가가 부족하다고 판단했습니다.';
  const keep=faHomeOpening(p);
  if(keep&&needScore(t.id,p)>0&&faScore(p,{tid:t.id,...keep})>=faScore(p,k)*.9&&k.ret<keep.annual)
    return '원소속 구단은 이 선수에게 줄 자리가 있어 재계약을 우선합니다.';
  return '';
}
function sntPlayerWhy(p,k){
  const n=k.tid===ME()?G.fa?.neg?.[p.id]:null;
  if(n?.closed||n?.mood<30||relNoTalk(p,k.tid))return '선수가 이 구단과의 협상을 원하지 않습니다.';
  const floor=Math.max(faResv(p),Math.min(p.ask.annual,faWantFor(p,k.tid))*.9);
  if(k.annual<floor)return '선수가 연봉 조건을 받아들이지 않았습니다.';
  const appeal=faAppeal(p,k.tid,k);
  if(appeal.parts.filter(([l])=>l==='주전 기회'||l==='주전 약속 경쟁').some(([,v])=>v<=-.09)&&k.annual<p.ask.annual*1.15)
    return '선수가 새 구단에서 기대하는 출전 기회가 부족하다고 판단했습니다.';
  if(faScore(p,k)<floor*(1+.06*(k.years-1))*.8)return '선수가 구단과 계약 조건을 함께 검토한 뒤 이적을 거절했습니다.';
  return '';
}
function sntYears(p){ return Math.max(1,Math.min((p.ask&&p.ask.years)||1,p.age<=31?3:2)); }
function sntOk(p){ if(!WORLD_BUILD&&recentTr(p))return false; const F=G.fa, h=p&&p.faFrom!=null?team(p.faFrom):null; return !!(F&&!F.closed&&p&&p.team==null&&(F.pool||[]).includes(p.id)&&!p.foreign&&!p.prospect&&p.ask&&h&&!h.indie&&(p.faGrade==='A'||p.faGrade==='B')); }
/* price: the player's current ask or the buyer's worth, whichever is lower, never under his pride floor (faResv) */
function sntPrice(p,w){ return Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),round5(Math.max((WORLD_BUILD?MIN_SAL:Math.max(MIN_SAL,minSalOf(ctSeason()))),faResv(p),Math.min(p.ask.annual,w==null?p.ask.annual:w)))); }
/* best AI buyer (tid: only that club) */
function sntPick(p,tid){ if(!sntOk(p))return null; const from=p.faFrom, U=ME(), ret=sntRet(p); let best=null;
  for(const t of G.teams){ if(t.id===from||t.id===U||t.indie||(tid!=null&&t.id!==tid))continue; if(faOutBlocked(t.id,p)||faRosterFull(t.id))continue;
    const it=faInterest(t,p,true); if(it<SNT_IT)continue; const w=faWorth(t,p), an=sntPrice(p,w); if(an>w)continue;
    const o={tid:t.id,annual:an,years:sntYears(p)}; if(!faAiCapOk(t.id,p,o)||(t.cash||0)-ret<-2500||!WORLD_BUILD&&faFundsCheck(p,{...o,snt:{from,ret}},t.id))continue;
    const sc=it*w, k={...o,ret,sc}; if(!WORLD_BUILD&&(sntPlayerWhy(p,k)||(from!==ME()&&sntHomeWhy(p,k))))continue; if(!best||sc>best.sc)best=k; }
  return best; }
function sntExec(p,k){ if(!WORLD_BUILD&&recentTr(p))return false; const from=p.faFrom; if(!WORLD_BUILD&&(sntPlayerWhy(p,k)||(from!==ME()&&sntHomeWhy(p,k))))return false; withRng(rngHash('snt1123',G.year,G.day,p.id,k.tid),()=>faSign(p,[{tid:k.tid,annual:k.annual,years:k.years,snt:{from,ret:k.ret}}])); return p.team===k.tid; }
/* called by faSignRun once the player is on the buyer: cash to the home club, trade record, lock */
function sntAfter(p,from,best,rec){ const to=best.tid, ret=best.snt.ret||0, U=ME(); rec.kind='snt'; rec.snt={from,ret};
  tradeCashPay(to,from,ret); p.trDay=G.day; /* normal post-trade lock (recentTr) */ let snap=null; try{ snap=tradeSnap([p.id]); }catch(e){}
  if(to===U||from===U){ const other=to===U?from:to; let grade=null; try{ grade=to===U?tradeGrade(other,[],[p.id],ret,null):tradeGrade(other,[p.id],[],-ret,null); }catch(e){}
    (G.trades=G.trades||[]).push({y:G.year,d:G.day,with:other,gw:(team(other).gm||{}).id,give:to===U?[]:[p.name],get:to===U?[p.name]:[],diff:0,revealed:false,gi:to===U?[p.id]:[],go:to===U?[]:[p.id],snap,grade,me:U,...(ret?{cash:to===U?ret:-ret}:{}),snt:1}); }
  else { (G.lgTrades=G.lgTrades||[]).unshift({y:G.year,d:G.day,a:to,b:from,ga:(team(to).gm||{}).id,gb:(team(from).gm||{}).id,ag:[p.id],bg:[],an:[p.name],bn:ret?['현금 '+money(ret)]:[],snap,...(ret?{cash:ret}:{}),snt:1}); lgTrCap(); }
  if(G.fa)G.fa.sntN=(G.fa.sntN||0)+1; }
function sntTxt(p,rec){ const U=ME(), f=rec.snt.from, to=rec.to, c=money(rec.snt.ret), tx=`${rec.years}년 연 ${money(rec.annual)}`;
  if(to===U)return `사인 앤 트레이드: ${tname(f)}이(가) FA ${p.name}(${rec.grade}등급)과 ${tx}에 계약한 뒤 우리 구단으로 보냈습니다. 현금 ${c}을(를) 건넸고 FA 보상(보상선수·보상금)은 없습니다.`;
  if(f===U)return `사인 앤 트레이드: ${p.name}이(가) 우리 구단과 ${tx}에 계약한 뒤 ${tname(to)}(으)로 이적했습니다. 현금 ${c}을(를) 받았고 FA 보상은 없습니다.`;
  return `${tshort(f)}–${tshort(to)} 사인 앤 트레이드: FA ${p.name}(${rec.grade}등급)이(가) ${tshort(f)}와(과) ${tx}에 계약한 뒤 ${tshort(to)}(으)로 갑니다. ${tshort(f)}은(는) 현금 ${c}을(를) 받고, FA 보상은 없습니다.`; }
/* market close, AI home club */
function sntClose(p){ if(p.faFrom===ME())return false; const k=sntPick(p); return !!k&&sntExec(p,k); }
/* weekly from week 6: an AI club asks us for our unsigned A/B FA nobody bids on (3+ dry weeks) */
function sntMail(){ const F=G.fa; if(!F||F.closed||G.unemp)return; const U=G.user;
  for(const id of F.pool){ const p=G.players[id]; if(!p||p.team!=null||p.faFrom!==U||(F.snt&&F.snt[id])||((F.dry&&F.dry[id])||0)<3||!sntOk(p))continue; if(Object.keys(F.ai[id]||{}).length||faOfferLive(id))continue;
    const k=sntPick(p); if(!k)continue; (F.snt=F.snt||{})[id]={tid:k.tid,annual:k.annual,years:k.years,ret:k.ret,d:G.day,st:'ask'};
    mail(`${tshort(k.tid)} 단장`,`${p.name} 사인 앤 트레이드 제안`,`${tname(k.tid)}이(가) 우리 FA ${p.name}(${p.faGrade}등급)을 사인 앤 트레이드로 데려가고 싶어 합니다.\n\n조건: 우리 구단이 ${k.years}년 연 ${money(k.annual)}에 계약한 뒤 바로 ${tshort(k.tid)}(으)로 트레이드하고, 우리는 현금 ${money(k.ret)}을(를) 받습니다. FA 보상(보상선수·보상금)은 없습니다.\n\n지금 ${p.name}에게 들어온 제안이 없어, 거절하면 시장이 닫힐 때 무적 선수가 될 수 있습니다. 수락하면 그 날 조건으로 바로 처리합니다(FA 시장 마감 전까지).`,{kind:'FA',imp:true,acts:[{l:'수락',a:'sntYes',v:id},{l:'거절',a:'sntNo',v:id}]}); } }
function sntAsked(id){ const s=G.fa&&G.fa.snt&&G.fa.snt[id]; return !!(s&&s.st==='ask'&&!G.fa.closed); }
function sntAnswer(id,yes){ const F=G.fa, s=F&&F.snt&&F.snt[id], p=G.players[id]; if(!s||s.st!=='ask')return '이미 답했거나 끝난 사인 앤 트레이드 제안입니다.';
  if(G.unemp||!p||p.team!=null||p.faFrom!==G.user||F.closed){ s.st='gone'; return '이 사인 앤 트레이드 제안은 끝났습니다.'; }
  if(!yes){ s.st='no'; return `${tname(s.tid)}의 사인 앤 트레이드 제안을 거절했습니다.`; }
  const refusal=sntPlayerWhy(p,s); if(refusal){ s.st='gone'; return refusal; }
  const k=sntPick(p,s.tid); if(!k){ s.st='gone'; return `${tname(s.tid)}이(가) 지금은 ${p.name}을(를) 받을 수 없어 사인 앤 트레이드가 무산됐습니다.`; }
  if(!sntExec(p,k)){ s.st='gone'; return '계약 조건이 맞지 않아 사인 앤 트레이드가 무산됐습니다.'; } s.st='yes'; return `사인 앤 트레이드 성사: ${p.name} → ${tname(k.tid)} (${k.years}년 연 ${money(k.annual)}), 현금 ${money(k.ret)}을(를) 받았습니다.`; }
/* we ask an AI club for its unsigned A/B FA: same price rule (our side: his current ask), same return */
function sntUserTerms(p){ return {tid:G.user,annual:sntPrice(p),years:sntYears(p),ret:sntRet(p)}; }
function sntUserWhy(p){ const F=G.fa; if(G.unemp)return '단장으로 재임 중일 때만 할 수 있습니다.'; if(!F||F.closed||G.day<F.openDay)return 'FA 협상 기간이 아닙니다.';
  if(!sntOk(p)||p.faFrom===G.user)return '원소속 구단이 있는 다른 구단의 A·B등급 미계약 FA만 사인 앤 트레이드로 데려올 수 있습니다.';
  if(G.day-F.openDay<SNT_DAY)return `협상 시작 ${SNT_DAY}일 뒤부터 원소속 구단과 사인 앤 트레이드를 논의할 수 있습니다.`;
  if(Object.keys(F.ai[p.id]||{}).length)return '다른 구단(원소속 포함) 제안이 있는 선수라 원소속 구단이 사인 앤 트레이드에 응하지 않습니다.';
  const ng=F.neg&&F.neg[p.id]; if(ng&&ng.closed)return '우리와 협상을 접은 선수입니다.';
  const k=sntUserTerms(p), b=faUserBlock(p,{...k,snt:{from:p.faFrom,ret:k.ret}}); /* 실행(sntExec→faSignRun)과 같은 조건으로: 보상금 대신 현금 대가만 */ if(b)return b; if(k.ret>0&&(team(G.user).cash||0)<k.ret)return `원소속 구단에 줄 현금 ${money(k.ret)}이(가) 모자랍니다.`; return WORLD_BUILD?'':sntHomeWhy(p,k)||sntPlayerWhy(p,k); }
function sntAsk(id){ const p=G.players[id]; if(!p)return {ok:false,msg:'선수를 찾을 수 없습니다.'}; const why=sntUserWhy(p); if(why)return {ok:false,msg:why};
  const k=sntUserTerms(p), from=p.faFrom; if(!sntExec(p,k))return {ok:false,msg:'계약 조건이 맞지 않아 사인 앤 트레이드가 무산됐습니다.'};
  return {ok:true,msg:`사인 앤 트레이드 성사: ${tname(from)}이(가) ${p.name}과 ${k.years}년 연 ${money(k.annual)}에 계약해 우리 구단으로 보냈습니다. 현금 ${money(k.ret)}.`}; }
