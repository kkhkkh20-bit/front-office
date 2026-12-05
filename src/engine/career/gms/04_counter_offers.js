/* 역제안: 조금 모자랄 때 상대가 조건을 바꿔 다시 제시 */
/* 상대 단장의 역제안(사용자 거래 전용, AI끼리 거래는 쓰지 않는다): 우리 선수 더 얹기 · 자기 선수 하나 빼기 · 같은 자리 다른 선수 · 현금 · 지명권.
   보여 주는 안은 모두 그대로 수락하면 성사된다(tradeCtrOk: proposeTrade와 같은 검사와 evalTrade, 점검 11-17) */
function counterOffer(tid,give,get,cash,pk){ cash=Math.round(cash||0); pk=pkNorm(pk); const ev=(g,t,c,k)=>evalTrade(tid,g,t,c??cash,k||pk); /* 지명권도 넣어 계산(검수 11-06) */ const e=ev(give,get); const gap=e.need-e.gain; if(e.pkGate||gap<=0||gap>9)return []; /* 상위 지명권 관문은 값으로 풀 수 없다 */
  const U=team(G.user), T=team(tid), L=[]; const yng=['build','tight'].includes(planOf(T)); /* 유망주 수집·긴축 구단은 지명권·어린 선수를 먼저 부른다 */
  const mk=(c,why)=>({give:[...c.give],get:[...c.get],cash:c.cash??cash,pk:c.pk||pk,why});
  const okC=c=>tradeCtrOk(tid,c);
  /* 지명권: 우리가 가진 지명권 중 상대가 가장 덜 치는 한 장부터 */
  const pkC=()=>{ if(!get.length||(G.draft&&!G.draft.done))return null; try{ if(pk.y!==pkYear())return null; const H=pkHeldF(G.user).filter(k=>!pk.give.includes(k)).map(k=>({k,v:pkVal(T,k)})) /* 그다음 드래프트 지명권도(카페 11-18). 한도는 아래 pkCheck */.sort((a,b)=>a.v-b.v);
      for(const x of H){ const c=mk({give,get,pk:{give:[...pk.give,x.k],get:[...pk.get],y:pk.y}},`${pkName(x.k)} 지명권을 얹어 주시면 하겠습니다.`); if(!pkCheck(tid,give,get,c.pk)&&okC(c))return c; } }catch(e){} return null; };
  let P=null; if(yng){ P=pkC(); if(P)L.push(P); }
  /* 우리 선수 더 얹기: 우리에게 가장 덜 아까운 선수부터(거부권·육성·부상·값 없는 선수는 부르지 않는다) */
  { const A=domestic(G.user).filter(p=>tradeAddable(tid,give,p)&&tval(T,p,'in')>TRADE_ADD_MIN).map(p=>({p,c:tval(U,p,'out')})).sort((a,b)=>(yng?(a.p.age<=25?0:1)-(b.p.age<=25?0:1):0)||a.c-b.c);
    for(const x of A){ const c=mk({give:give.concat(x.p.id),get},`${x.p.name}(${posLabel(x.p)})도 함께 보내 주시면 받겠습니다.`); if(okC(c)){ L.push(c); break; } } }
  /* 자기 선수 하나 빼기: 가장 아끼는 선수부터 */
  if(get.length>1){ for(const id of [...get].sort((a,b)=>tval(T,G.players[b],'out')-tval(T,G.players[a],'out'))){ const ng=get.filter(x=>x!==id); const rest=ng.map(x=>G.players[x].name).join(', '); const c=mk({give,get:ng},`${G.players[id].name}은(는) 못 드립니다. ${rest}(이)라면 하겠습니다.`); if(okC(c)){ L.push(c); break; } } }
  /* 같은 자리 다른 선수 */
  if(get.length===1){ const p=G.players[get[0]]; const k=pSlot(p); const alt=domestic(tid).filter(q=>q.id!==p.id&&tradeEligible(q,{foreign:false,joinY:false,faLock:false,recent:false})&&pSlot(q)===k&&ovr(q)>=ovr(p)-8).sort((a,b)=>ovr(b)-ovr(a)).slice(0,6).map(q=>({q,c:mk({give,get:[q.id]},`${p.name} 대신 ${q.name}(${posLabel(q)})이면 됩니다.`)})).find(x=>okC(x.c)); if(alt)L.push(alt.c); }
  /* 현금은 기존 제시액을 포함한 총액으로 다시 평가한다. 5억·15억의 환율 경계와 받을 현금 감액도 같은 판정을 쓴다.
     경제성은 총액에 단조이므로 백만 원 정수 이분 탐색 후 최소 성사액에만 구단주·예산 검사를 한다. */
  { let lo=Math.max(cash+1,-Math.max(0,Math.floor(T.cash||0))), hi=get.length?Math.min(3000,Math.max(0,Math.floor(signFunds(G.user)))):0;
    if(lo<=hi&&ev(give,get,hi).ok){ while(lo<hi){ const mid=Math.floor((lo+hi)/2); if(ev(give,get,mid).ok)hi=mid; else lo=mid+1; }
      for(const tot of lo<0?[lo,0]:[lo]){ const add=tot-cash, c=mk({give,get,cash:tot},tot>0?`현금 ${money(cash>0?add:tot)}을(를) ${cash>0?'더 ':''}얹어 주시면 하겠습니다.`:`받으실 현금을 ${tot<0?money(-tot)+'(으)로 줄여':'없애'} 주시면 하겠습니다.`); if(okC(c)){ L.push(c); break; } }
    } }
  if(!yng){ P=pkC(); if(P)L.push(P); }
  const S=new Set(), out=L.filter(c=>{ const k=tsig(c.give,c.get,c.cash||0)+pkSig(c.pk); if(S.has(k))return false; S.add(k); return true; });
  return gmTrait(tid)==='hard'?out.slice(0,1):out.slice(0,3); }
const NEG_MONTH=4;
function negTurn(tid){ G.gmc=G.gmc||{}; const c=G.gmc[tid]||(G.gmc[tid]={}); const o=dobj(G.day); const mk=o.y*100+o.m; if(c.negM!==mk){ c.negM=mk; c.neg=0; } delete c.negDay; c.seen=c.seen||{}; for(const k in c.seen)if(c.seen[k]<G.day-30)delete c.seen[k]; return c; }
/* 맞대결: 오늘(쉬는 날이면 내일) 우리와 경기하는 구단은 경기장에서 만나므로 협상을 두 번 더 할 수 있다 */
function seriesOpp(){ return seriesOppOf(G.user); }
/* 그 구단의 맞대결 상대(오늘·다음 경기일, 연기 경기 포함). 우리 구단과 AI끼리 트레이드 간격 예외(tradeCool)가 같은 함수를 쓴다(AI 규칙 동등 11-19) */
function seriesOppOf(tid){ const c=G.cal; if(!c||!c.sched)return null; for(const d of [G.day,G.day+1]){ const m=(c.sched[d]||[]).find(x=>x.includes(tid)); if(m)return m[0]===tid?m[1]:m[0]; if(d===G.day){ const k=(G.makeup||[]).find(x=>x.y===G.year&&(x.h===tid||x.a===tid)); if(k)return k.h===tid?k.a:k.h; } } return null; } /* 다음 경기일에 치를 우리 연기 경기 상대도 맞대결(검수 11-09w) */ /* 오늘 다른 구단만 경기해도 우리 일정 기준으로 내일을 본다(검수 11-08c) */
function negInfo(tid){ const c=negTurn(tid); const free=seriesOpp()===tid; const o=dobj(G.day); const nx=o.m===12?1:o.m+1; const cap=negCap(tid); return {used:c.neg,cap:cap+(free?NEG_H2H:0),left:Math.max(0,cap+(free?NEG_H2H:0)-c.neg),free,next:`${nx}월 1일`}; } /* 맞대결 기간에는 경기장에서 만나 두 번 더(예전 무제한, 공략 방지) */
const NEG_H2H=2;
const tsig=(give,get,cash)=>[...give].sort((a,b)=>a-b).join(',')+'|'+[...get].sort((a,b)=>a-b).join(',')+(cash?'|c'+cash:''); /* 받는 현금(음수)도 조건으로 구분(검수 11-06) */
