/* A final market report is a decision, not permission to sign before the GM replies. */
function faFinalSnapshot(p,mk,day){const F=G.fa,o=F.offers[p.id];return {tid:G.user,day,round:mk.round,state:'pending',turn:0,bid:{annual:o.annual,years:o.years},bids:Object.entries(F.ai?.[p.id]||{}).filter(([,b])=>b.annual<=vetValue(p,b.years)).map(([tid,b])=>({tid:+tid,annual:b.annual,years:b.years}))};}
function faFinalRecord(id){const F=G.fa,p=G.players[id],mk=F?.mk?.[id];if(WORLD_BUILD||G.unemp||!F||F.closed||!p||p.team!=null||!(F.pool||[]).includes(+id)||!mk)return null;let q=mk.final;const legacy=!q&&!!F.offers?.[id]&&mk.need>0&&mk.round>=mk.need&&!F.neg?.[id]?.closed;if(legacy)q=faFinalSnapshot(p,mk,G.day);if(!q||q.tid!==G.user||q.state!=='pending')return null;{const n=F.neg?.[id];if(!F.offers?.[id]&&(n?.closed||n?.fold>G.day||faOutBlocked(G.user,p)))return null;}return {p,mk,q,legacy};}
/* cafe 11-28 (괴즐케사): signing the last allowed outside FA withdraws every other outside offer (faSignRun cap fill). A pending final reply for one of them then had no offer to keep and no way to bid (cap), so only 영입 포기 moved the day. With no offer and the cap full the reply is void: no block, and faFinalSettle lets the player decide among the bids he had, as after a drop */
/* cafe 11-26 (총체적난국): grace/fold or a breakdown deleted our offer while a final reply was pending -> no offer to keep and no new offer allowed until the fold ends, so it must not block the day (the market goes on without us; after the fold the reply is asked again) */
function faFinalWait(){if(WORLD_BUILD||G.unemp||!G.fa||G.fa.closed)return null;for(const id of G.fa.pool||[]){const x=faFinalRecord(id);if(x)return x;}return null;}
function faFinalBlock(){const x=faFinalWait();return x?`${x.p.name} FA 최종 입찰에 답해주세요. 현재 제안 확정·조건 수정·영입 포기 중 결정해야 진행할 수 있습니다.`:'';}
function faFinalArm(p,mk,day){const F=G.fa,n=F?.neg?.[p.id];if(WORLD_BUILD||G.unemp||p.team!=null||!F?.offers?.[p.id]||n?.closed)return false;if(mk.final?.tid===G.user)return mk.final.state==='pending';mk.final=faFinalSnapshot(p,mk,day);mk.done=false;return true;}
const faFinalActionRev=q=>q?.actionRev??q?.turn??0;
function faFinalAnswer(id,choice,rev){const x=faFinalRecord(+id);if(!x)return '이미 답했거나 지금 구단에 유효한 최종 입찰이 아닙니다.';if(rev!=null&&rev!==faFinalActionRev(x.q))return '제안 또는 경쟁 조건이 바뀌었습니다. 현재 협상실에서 다시 답해주세요.';if(!['keep','drop'].includes(choice))return '현재 제안 확정 또는 영입 포기를 선택하세요.';const F=G.fa,o=F.offers[id];
  if(choice==='keep'){if(!o)return '현재 제안이 없습니다. 조건을 제시하거나 영입 포기를 선택하세요.';const n=F.neg?.[id];if(n?.closed)return '협상이 결렬되어 현재 조건을 확정할 수 없습니다. 결렬 안내를 확인하거나 영입 포기를 선택하세요.';const why=faUserBlock(x.p,{tid:G.user,...o});if(why)return why;if(x.legacy)x.mk.final=x.q;if(faFinalCounter(x,o))return `${x.p.name}에게 경쟁 구단의 추가 입찰이 들어왔습니다. 새 보고를 확인하고 다시 입찰하거나 현재 조건을 유지하거나 영입을 포기하세요. 답변 전에는 진행되지 않습니다.`;}
  if(x.legacy)x.mk.final=x.q;let warn='';if(choice==='keep'){const mo=faFinalMine(x.p,G.day),S=mo?faMkStand(x.p,mo,x.q.bids):null;if(S&&!S.ahead&&S.best)warn=` 다만 지금 조건으로는 ${tname(S.best.tid)} 조건(${S.best.years}년 연 ${money(S.best.annual)})에 밀려 그쪽과 계약하게 됩니다.${faMkLower(x.p,mo,x.q)} 조건을 올리시려면 내일이 되기 전에 협상실에서 다시 제안해 주십시오.`;}x.q.state=choice;x.q.answered=G.day;delete x.mk.fin;if(choice==='drop'){delete F.offers[id];if(F.neg?.[id])delete F.neg[id].cutO;}if(x.mk.ll&&x.mk.ll.tid===G.user){x.mk.llEnd=choice==='drop'?'단장이 영입 포기를 선택했습니다.':'단장이 현재 제안을 최종 입찰로 확정했습니다.';delete x.mk.ll;}x.mk.done=true;return choice==='keep'?`${x.p.name}의 현재 제안을 최종 입찰로 확정했습니다. 다른 구단 조건과 비교해 결정합니다.${o?.rej?' 선수가 거절한 조건을 유지하므로 사인을 보장하지 않습니다.':warn}`:`${x.p.name} 영입을 포기하고 제안을 거뒀습니다.`;}
/* The old save may already contain a still-open last-look invitation. Require a reply before skipping its deadline. */
function faLastLookWait(){if(WORLD_BUILD||G.unemp||!G.fa||G.fa.closed)return null;for(const id of G.fa.pool||[]){const p=G.players[id],mk=G.fa.mk?.[id],ll=mk?.ll;if(p&&p.team==null&&ll&&ll.tid===G.user&&G.day<=ll.until&&!G.fa.neg?.[id]?.closed&&(G.fa.offers?.[id]||!faOutBlocked(G.user,p)))return {p,mk,ll};}return null;}
function faDecisionBlock(){const why=faFinalBlock();if(why)return why;const x=faLastLookWait();return x?`${x.p.name}의 마지막 계약 제안에 답해주세요. 수락하거나 영입 포기를 선택해야 진행할 수 있습니다.`:'';}
function faLastLookDrop(id,expected){const blocked=agLastLookBlock(id,expected);if(blocked)return blocked;const F=G.fa,p=G.players[id],mk=F.mk[id];if(mk.ll.tid!==G.user)return '이미 끝났거나 이전 구단의 제안입니다.';/* Do not mutate current talks from a stale mail action. */{const n=F?.neg?.[id];if(n)delete n.cutO;}if(faFinalRecord(id))return faFinalAnswer(id,'drop');delete F.offers[id];mk.llEnd='단장이 영입 포기를 선택했습니다.';delete mk.ll;mk.done=true;return `${p.name}의 마지막 계약 제안을 거절하고 영입을 포기했습니다.`;}

/* Final competitors are the ones the GM actually saw. New daily AI bidding must not overtake the explicit final reply. */
function faFinalSettle(p,day,closing=false){const mk=G.fa?.mk?.[p.id],q=mk?.final;if(WORLD_BUILD||G.unemp||!q||q.tid!==G.user)return false;if(q.state==='pending'){const n=G.fa.neg?.[p.id];if(!G.fa.offers[p.id]&&n?.closed){q.state='drop';q.answered=day;q.auto='closed';} /* 12-06m market review: our talks broke down (offer deleted, 21_block_agents): no reply can come, so the player decides among the other bids as usual */ else{if(G.fa.offers[p.id]||!faOutBlocked(G.user,p))return true;q.state='drop';q.answered=day;q.auto='cap';}}if(!['keep','drop'].includes(q.state))return false;const mo=q.state==='keep'?faFinalMine(p,day):null,offers=[...(mo?[mo]:[]),...(q.bids||[]).map(o=>({...o}))],S=mo?faMkStand(p,mo,q.bids):null,lw=S&&!S.ahead&&S.best?faMkLostTxt(p,mo,S.best,q):'';if(offers.length){if(closing)faSign(p,offers);else faTrySign(p,offers,1);}q.state=p.team!=null?'settled':'failed';q.finished=day;if(p.team!=null)faMkSigned(p,day,!!G.fa.neg?.[p.id],S&&S.best&&p.team===S.best.tid?lw:'');else faMkNote(p,mk,day,faMkWhy(p));return true;} /* cafe 12-15: the final reply always ends in a told result */
function faFinalReopen(id){const mk=G.fa?.mk?.[id],q=mk?.final;if(q&&q.tid===G.user&&['keep','drop','failed'].includes(q.state)){q.actionRev=faFinalActionRev(q)+1;q.state='pending';delete q.answered;mk.done=false;}}

/* One explicit user raise earns one real rival response. An unchanged bid is
   an informed decision to stop raising, never an excuse for a hidden new bid. */
function faFinalCounter(x,o){const p=x.p,F=G.fa,q=x.q,previous=q.bid;if(o.rej||!previous||offScore(o)<=offScore(previous)+.001)return false;
  faPruneAi(p.id);const before=new Map(Object.entries(F.ai[p.id]||{}).map(([tid,b])=>[+tid,b.annual]));faBidUp(p,1,true);
  const bids=Object.entries(F.ai[p.id]||{}).filter(([tid,b])=>faAiOk(+tid,p,b)).map(([tid,b])=>({tid:+tid,annual:b.annual,years:b.years})),mine={tid:G.user,...o};
  q.bid={annual:o.annual,years:o.years};q.bids=bids;const changed=bids.filter(b=>b.annual>(before.get(b.tid)||0)&&faScore(p,b)>faScore(p,mine));if(!changed.length)return false;
  q.actionRev=faFinalActionRev(q)+1;q.turn=(q.turn||0)+1;q.reported=G.day;delete q.answered;x.mk.done=false;if(x.mk.ll?.tid===G.user){x.mk.llEnd='추가 입찰을 제출해 이전 마지막 계약 제안은 끝났습니다. 새 경쟁 보고를 확인해 주세요.';delete x.mk.ll;}
  const n=F.neg?.[p.id];if(n){ctReset(n);n.counter=null;n.log.push({d:G.day,w:'시장',t:`추가 입찰 ${q.turn}: 경쟁 구단이 조건을 올렸습니다. 단장의 답변을 기다립니다.`});}
  const body=`${p.name} 건 추가 입찰 보고입니다.\n우리 제안: ${o.years}년 연 ${money(o.annual)}\n\n경쟁 구단이 실제 평가액·자금·상한 안에서 조건을 올렸습니다.\n${changed.sort((a,b)=>faScore(p,b)-faScore(p,a)).map(b=>`${tname(b.tid)}: ${b.years}년 연 ${money(b.annual)}`).join('\n')}\n\n조건을 올려 다시 입찰하거나, 현재 조건으로 경쟁을 마무리하거나, 영입을 포기할 수 있습니다. 새 조건에 답하기 전에는 날짜와 계약이 넘어가지 않습니다.`;
  const ag=agNeg(p),rev=faFinalActionRev(q);mail(ag.self?p.name:`${ag.name} 에이전트`,`${p.name} 건: 경쟁 구단 추가 입찰 ${q.turn}`,body,{imp:true,kind:'FA',ref:p.id,acts:[{l:'추가 입찰·조건 확인',a:'faOpen',v:p.id},{l:'현재 조건 유지·경쟁 마무리',a:'faFinalKeep',v:p.id+':'+rev},{l:'영입 포기',a:'faFinalDrop',v:p.id+':'+rev}]});return true;}

/* Legacy completed rounds and first bids made after a report still get an
   explicit reply; read-only blocker/UI calls never mutate old saves. */
function faFinalOnOffer(p,mk,previous){if(!mk||!mk.need||mk.round<mk.need)return;
  const q=mk.final,o=G.fa?.offers?.[p.id];
  if(q?.tid===G.user){
    // The published rival round and the action bound to the current bid are independent.
    if(q.state==='pending'&&previous!==o&&(o?.annual!==previous?.annual||o?.years!==previous?.years||!!o?.rej!==!!previous?.rej||
        JSON.stringify(o?.terms??null)!==JSON.stringify(previous?.terms??null)))q.actionRev=faFinalActionRev(q)+1;
    return;
  }
  if(faFinalArm(p,mk,G.day))mk.final.bid={annual:previous?.annual||0,years:previous?.years||G.fa.offers[p.id].years};}

function faFinalWithdraw(id){id=+id;{const n=G.fa?.neg?.[id];if(n)delete n.cutO;}if(faFinalRecord(id))return faFinalAnswer(id,'drop');const mk=G.fa?.mk?.[id];if(mk?.ll?.tid===G.user&&!agLastLookBlock(id))return faLastLookDrop(id);if(G.fa?.offers)delete G.fa.offers[id];return '제안을 거둬들였습니다.';}

/* cafe 12-15 (폰세형 그립다): the agent said "이 선이면 이야기가 됩니다", every report said our offer was best, and two months later the
   player was still unsigned with no word. After the report rounds the decision rode only on the daily signing roll, which the raise market
   holds at 0 for 3 days after any club's opening/raise (faRzPr), and a final reply that could not sign left no message at all.
   Now a finished market check has a decision date: FA_MK_DECIDE days after the last report (or the final reply) the player decides among
   the live offers on its own seeded stream (main R() unchanged), and if he still does not sign, the agent says why in the talk log and mail.
   Same rule for every club. Old saves: the date is read from the last report in the talk log, so a long-stuck talk decides on the next day. */
const FA_MK_DECIDE=7;
function faMkFin(p,mk,day){ if(mk.fin!=null)return mk.fin; const n=G.fa&&G.fa.neg&&G.fa.neg[p.id], tag=`시장 보고 ${mk.need}/${mk.need}`; let d=null; for(const l of (n&&n.log)||[])if(String(l.t||'').startsWith(tag))d=l.d; if(mk.final&&mk.final.answered!=null)d=Math.max(d??mk.final.answered,mk.final.answered); return mk.fin=d??day; }
function faMkDue(p,mk,day){ if(WORLD_BUILD>0||!p||p.team!=null||!mk||!mk.done||!(mk.need>0)||mk.round<mk.need||(mk.ll&&day<=mk.ll.until)||faFinalRecord(p.id))return false; return day>=faMkFin(p,mk,day)+FA_MK_DECIDE; }
/* why our standing offer did not end in a contract (''=no offer of ours to explain) */
function faMkWhy(p){ const F=G.fa, o=F&&F.offers&&F.offers[p.id], n=F&&F.neg&&F.neg[p.id]; if(!o||G.unemp)return '';
  const ask=`지금 요구는 ${p.ask.years}년 연 ${money(p.ask.annual)}입니다.`, c=n&&n.counter?` 역제안은 ${n.counter.terms?termsTxt(n.counter.terms,true):`${n.counter.years}년 연 ${money(n.counter.annual)}`}입니다.`:'';
  if(n&&n.closed)return '협상이 결렬된 상태라 걸어 두신 제안으로는 계약할 수 없습니다.';
  const why=faUserBlock(p,{tid:G.user,...o}); if(why)return `단장님 제안은 지금 그대로는 계약할 수 없습니다. ${why}`;
  if(o.rej)return `선수가 이미 거절한 조건이라 사인하지 않았습니다. ${ask}${c} 조건을 올려 다시 제안해 주십시오.`;
  return `선수가 아직 사인하지 않았습니다. ${ask}${c}`; }
function faMkLog(p,day,t){ const ag=agNeg(p), n=negOf(p.id); n.log.push({d:day,w:ag.self?'선수':'에이전트',t}); if(n.log.length>24)n.log.splice(0,n.log.length-24); return ag; }
/* conclusion in the talk log and mail, once per distinct reason */
function faMkNote(p,mk,day,t){ if(!t||G.unemp||WORLD_BUILD>0||!mk||mk.cnK===t)return; mk.cnK=t; const ag=faMkLog(p,day,`결론: ${t}`);
  mail(ag.self?p.name:`${ag.name} 에이전트`,`${p.name} 건: 시장 확인 뒤 결론`,`${ag.self?'':`${ag.firm} ${ag.name}입니다. `}${p.name} 건은 시장 확인(${mk.round}/${mk.need}라운드)을 마쳤습니다.\n\n${t}`,{imp:true,kind:'FA',ref:p.id,acts:[{l:'협상실 열기',a:'faOpen',v:p.id}]}); }
function faMkSigned(p,day,had,why){ if(!had||G.unemp||p.team==null)return; faMkLog(p,day,p.team===G.user?'결론: 단장님 제안으로 계약했습니다.':`결론: ${tname(p.team)}와(과) 계약했습니다.${why?' '+why:''}`); }
/* cafe 12-15b (폰세형 그립다, 2nd): the 3/3 report said our offer was best, the GM then pressed '요구대로 채우기' (which rebuilt the
   offer at the current ask: fewer years / less money than the reported one) and confirmed it, and the player signed with the rival he had
   been comparing all along, with no word why. One standing check now serves the market report (42_agents agShopTick0), the final reply
   and both decisions (final settle, decision date): faScore, ties go to us. The final reply says when the confirmed terms now lose,
   and the conclusion names the rival, the score reason and a drop from the reported terms. No RNG */
function faMkStand(p,mine,rivals){ const L=(rivals||[]).filter(o=>o&&o!==mine&&!(o.tid===G.user&&!o.auto)); const best=faBestOf(p,L)||null; const sm=mine?faScore(p,mine):-1, sb=best?faScore(p,best):-1; return {best,sm,sb,ahead:!!mine&&sm>0&&(!best||sm>=sb)}; }
/* our offer as the final settle counts it */
function faFinalMine(p,day){ const m=G.fa&&G.fa.offers&&G.fa.offers[p.id]; return m&&(!m.rej||day>=faDL()&&m.annual>=freeAsk(p))?{tid:G.user,...m}:null; }
function faMkLower(p,mine,q){ const b=q&&q.bid; if(!mine||!b||!(b.annual>0))return ''; return faScore(p,mine)<faScore(p,{tid:G.user,annual:b.annual,years:b.years}) ? ` 시장 보고 때 걸어 두신 조건(${b.years}년 연 ${money(b.annual)})보다 지금 조건(${mine.years}년 연 ${money(mine.annual)})이 낮습니다.` : ''; }
function faMkLostTxt(p,mine,best,q){ return `${tname(best.tid)} 조건(${best.years}년 연 ${money(best.annual)})이 선수 평가에서 앞섰습니다.${faLostWhy(p,mine,best)||''}${faMkLower(p,mine,q)}`; }
/* live offers right now (faDayRun0's list is taken before the roll, which may withdraw ours) */
function faMkOffers(p){ const F=G.fa, id=p.id; faPruneAi(id); const L=Object.entries(F.ai[id]||{}).map(([tid,o])=>faAiQuote(tid,o)); if(!G.unemp&&faOfferLive(id)){ const u=F.offers[id]; L.unshift({tid:G.user,annual:u.annual,years:u.years,...(u.terms?{terms:u.terms}:{})}); } return L; } /* ours first: a tie goes to us, as in the report (faMkStand >=) */
/* the decision date: called after the day's ordinary roll (which keeps its main R() draw) */
function faMkSettle(p,mk,day,hold){ if(hold||!faMkDue(p,mk,day))return; /* outbid today (faObHold): we get the day to answer, as for every decision */ const had=!!(G.fa.neg&&G.fa.neg[p.id]&&!G.unemp);
  let lw=''; withRng(rngHash('faMkDue',G.year,p.id,day),()=>{ const offers=faMkOffers(p), mo=offers.find(o=>o.tid===G.user&&!o.auto), S=mo?faMkStand(p,mo,offers):null; lw=S&&!S.ahead&&S.best?faMkLostTxt(p,mo,S.best,mk.final&&mk.final.tid===G.user?mk.final:null):''; if(offers.length)faSign(p,offers); if(!(S&&S.best&&p.team===S.best.tid))lw=''; });
  if(p.team!=null){ faMkSigned(p,day,had,lw); return; }
  faMkNote(p,mk,day,faMkWhy(p)); }
/* weekly ask moves (faWeek) are told in the talk of any player we are negotiating with */
function faAskSnap(){ const F=G.fa, S={}; if(WORLD_BUILD>0||G.unemp||!F||!F.neg)return S; for(const id of F.pool||[]){ const p=G.players[id]; if(p&&p.team==null&&p.ask&&F.neg[id])S[id]=[p.ask.annual,p.ask.years]; } return S; }
function faAskNote(S){ const F=G.fa; for(const id of Object.keys(S)){ const p=G.players[id], [a,y]=S[id]; if(!p||p.team!=null||!p.ask||p.ask.annual===a&&p.ask.years===y)continue;
  const up=p.ask.annual>a, nb=Object.keys(F.ai[id]||{}).filter(k=>+k!==p.faFrom).length;
  const why=up?(nb>=2?'다른 구단 여러 곳이 제안해 몸값이 올랐습니다.':'비슷한 FA가 줄고 구단들의 빈자리가 남아 시장가가 올랐습니다.'):p.ask.annual<a?'찾는 구단이 적어 요구를 낮췄습니다.':'시즌이 다가와 계약 기간 요구를 줄였습니다.';
  faMkLog(p,G.day,`요구 변경: ${y}년 연 ${money(a)} → ${p.ask.years}년 연 ${money(p.ask.annual)}. ${why}`); } }
