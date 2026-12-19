/* ===== Weekly training plan card (스태프·육성 > 훈련·육성) + mail buttons (engine: 76b_week_plan) ===== */
const TP_ST={prop:['코치진 안',''],ok:['승인','good'],adj:['조정','warn'],rej:['반려','warn'],ai:['코치진 안','']};
function tpCard(){ if(G.unemp)return ''; const P=tpPlan(G.user), on=G.tpMail!==0;
  const tog=`<button class="btn small" data-a="tpMailTog">${on?'훈련 계획 승인 요청 끄기':'훈련 계획 승인 요청 받기'}</button>`;
  if(!P)return `<section class="card tp-card"><div class="row between"><span class="eyebrow">주간 훈련 계획</span>${tog}</div><p class="small muted keep">정규시즌에는 매주 월요일 감독과 코치진이 일주일 훈련 계획(강도·중점)을 짜 옵니다. 승인하거나 강도만 조정하면 되고, 답하지 않으면 코치진 안대로 진행합니다. 다른 구단도 같은 방식입니다.${period()==='pre'?' 지금은 캠프·시범경기 기간이라 캠프 훈련 방향을 따릅니다.':''}</p></section>`;
  const st=TP_ST[P.st]||TP_ST.prop, Q=(G.tpReq||[]).filter(q=>q&&q.tid===G.user);
  const open=Q.filter(q=>q.st==='open'&&Object.hasOwn(TPX,q.k)&&G.players[q.pid]?.team===q.tid&&!(q.exp!=null&&Number.isFinite(+q.exp)&&G.day>+q.exp));
  const done=Q.filter(q=>q.st!=='open').slice(-3).reverse();
  const qn=q=>{ const p=G.players[q.pid]||G.arch?.[q.pid]; return p?.name?esc(p.name):'선수'; };
  const qa=q=>{ const p=G.players[q.pid], why=p.injOut>0?'부상 중이라':tpReqTrainWhy(p,q.k);
    return why?`<span class="small muted" title="${esc(why)}">승인할 수 없음</span>`:`<button class="btn small primary" data-a="tpReqAct" data-v="${q.id}:1">승인</button>`; };
  const QS={ok:'승인',no:'반려',auto:'코치진 판단(승인)',void:'취소'};
  return `<section class="card tp-card"><div class="row between"><span class="eyebrow">주간 훈련 계획 · ${dmd(P.d)}~${dmd(P.d+6)}</span>${tog}</div>
  <div class="row between"><b>${esc(tpName(P))}</b><span class="pill ${st[1]}">${st[0]}</span></div>
  <p class="small keep">${esc([P.fw,...(P.why||[])].join(' / '))}</p>
  <p class="small muted keep tipme">${esc(tpFx(P.i,P.f))} 경기력 보정: ${dmd(P.d+1)}~${dmd(P.d+7)} 경기.</p>${P.st!=='prop'&&P.st!=='ai'&&(P.i!==P.pi||P.f!==P.pf)?`<p class="small muted keep">코치진 안: ${esc(tpName({i:P.pi,f:P.pf}))}</p>`:''}
  <div class="seg trn-seg">${TPI.map((t,i)=>`<button data-a="tpAct" data-v="i${i}:${P.d}:${G.user}" class="${P.i===i?'on':''}">${t.l}${i===P.pi?'<i class="trn-rec">코치안</i>':''}${injLvTag(t.inj)}</button>`).join('')}</div>
  <div class="talk">${P.st==='prop'?`<button class="btn small primary" data-a="tpAct" data-v="ok:${P.d}:${G.user}">승인</button>`:''}${P.last&&(P.last.i!==P.i||P.last.f!==P.f)?`<button class="btn small" data-a="tpAct" data-v="rej:${P.d}:${G.user}">반려(지난주대로)</button>`:''}</div>
  ${open.length?`<div class="eyebrow">코치 요청</div>${open.map(q=>`<div class="row between tp-req"><span class="small"><b>${qn(q)}</b> ${esc(TPX[q.k].l)} · ${esc(q.t)}</span><span>${qa(q)} <button class="btn small" data-a="tpReqAct" data-v="${q.id}:0">반려</button></span></div>`).join('')}`:''}
  ${done.length?`<p class="small muted">최근 요청: ${done.map(q=>`${qn(q)} ${esc(TPX[q.k]?.l||'기록된 훈련 요청')} ${QS[q.st]||''}`).join(' · ')}</p>`:''}
  ${UI.tpMsg?`<div class="note">${esc(UI.tpMsg)}</div>`:''}</section>`; }
Object.assign(A,{ tpAct(v){ const [cmd,d,tid]=String(v).split(':'); const r=tid==null?'이전 형식의 훈련 메일입니다. 훈련·육성 화면에서 이번 주 계획을 확인하세요.':tpReview(cmd,d,tid); UI.tpMsg=r; UI.actRes=r; if(r)toast(r); save(); render(); },
  tpReqAct(v){ const [id,y]=String(v).split(':'); const r=tpReqPick(id,y==='1'); UI.tpMsg=r; UI.actRes=r; if(r)toast(r); save(); render(); },
  tpMailTog(){ G.tpMail=G.tpMail===0?1:0; UI.tpMsg=G.tpMail?'매주 훈련 계획 승인 요청을 받습니다.':'훈련 계획 승인 요청을 끕니다. 코치진 안대로 진행하고, 이 카드에서 언제든 바꿀 수 있습니다.'; save(); render(); } });
