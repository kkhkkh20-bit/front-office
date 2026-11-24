/* ---------- 스태프·육성 > 훈련·육성 > 리더십: 구단 내규(벌금) 카드 (93b_fines) ---------- */
function fineCard(){ if(G.unemp)return ''; const U=G.user, can=fineCanEdit(), pv=finePreview(U), F=(G.fineF||{})[U], H=((G.fineH||{})[U]||[]).slice(-1)[0];
  const rows=FINE_R.map(x=>{ const t=fineTier(U,x.k); return `<div class="fine-row"><div class="fine-l"><b>${esc(x.l)}</b><span class="small muted">${esc(x.d)}</span></div><span class="chips fine-t" role="group" aria-label="${esc(x.s)} 벌금">${FINE_TIER.map((l,i)=>`<button type="button" class="${t===i?'on':''}" aria-pressed="${t===i}" data-a="fineSet" data-v="${x.k}:${i}" ${can?'':'disabled'}>${l}${i?` ${fineWon(x.amt[i])}`:''}</button>`).join('')}</span></div>`; }).join('');
  const mul=v=>v===1?'그대로':`${Math.round((1-v)*100)}% 감소`;
  const fx=`<p class="small fine-fx">기강 +${pv.S} · 기강 사고 ${mul(pv.ch)} · 음주·SNS 물의 ${mul(pv.sc)} · 헤드퍼스트 시도 ${mul(pv.hf)}${pv.lean.length?` (잦은 선수 ${pv.lean.length}명)`:''} · 크게 불만 예상 ${pv.unhappy}명(2군 포함)</p>`;
  const log=F&&F.log&&F.log.length?`<div class="small fine-log">${F.log.slice(0,3).map(([d,pid,k,a,w])=>{ const p=G.players[pid]; return `<div><span class="muted">${dsh(d)}</span> ${p?`<button class="lnk" data-a="player" data-v="${pid}">${esc(p.name)}</button>`:'선수'} ${esc(w)} · ${fineWon(a)}</div>`; }).join('')}</div>`:'';
  const ai=G.teams.filter(t=>t.id!==U).map(t=>`<tr><td>${esc(tshort(t.id))}</td>${FINE_R.map(x=>`<td>${FINE_TIER[fineTier(t.id,x.k)]}</td>`).join('')}</tr>`).join('');
  return `<section class="card fine-card"><div class="row between"><h2 class="sec">구단 내규 · 벌금</h2><span class="pill ${can?'good':''}">${can?'시즌 전 설정':'개막 뒤 잠김'}</span></div>
    ${rows}
    <div class="row fine-pre">${[['none','내규 없음'],['rec','권장안(모두 낮음)'],['strict','엄격안(모두 높음)']].map(([v,l])=>`<button class="btn small" data-a="fineMail" data-v="${v}" ${can?'':'disabled'}>${l}</button>`).join('')}</div>
    ${fx}
    <p class="small">올 시즌 벌금 ${F&&F.y===G.year?F.n:0}건 · 선수단 기금 ${fineWon(F&&F.y===G.year?F.fund:0)}${F&&F.y===G.year&&F.hfA?` · 헤드퍼스트 ${F.hfA}회(부상 ${F.hfI||0})`:''}${H&&H.use>=0?` · 지난 기금(${H.y}) ${fineWon(H.fund)} → ${esc(FINE_USE[H.use][0])}`:''}${fineEqOn(U)?' · 슬라이딩 장비 효과 중':''}</p>${log}
    <details class="fine-more" data-k="fine-more"><summary>다른 구단 내규 · 실제 사례</summary><div class="tw"><table class="mst"><thead><tr><th>구단</th>${FINE_R.map(x=>`<th>${esc(x.s)}</th>`).join('')}</tr></thead><tbody>${ai}</tbody></table></div>
      <ul class="small muted">${FINE_R.map(x=>`<li>${esc(x.src)}</li>`).join('')}<li>엄격한 내규는 프로의식 낮은 선수·베테랑이 싫어합니다. 감독이 엄하면 덜 반발하고, 느슨한 감독과 엇갈리면 더 반발합니다. 걷은 벌금은 시즌 뒤 회식·기부·장비 가운데 쓰임새를 정합니다.</li></ul></details></section>`; }
Object.assign(A,{
  fineSet(v){ const [k,t]=String(v).split(':'); const r=fineSet(k,+t); if(r){ UI.actFail=true; UI.actRes=r; toast(r); } else { UI.actRes='내규를 바꿨습니다.'; save(); } render(); },
  fineMail(v){ const r=fineSetAll(v); if(r){ UI.actFail=true; UI.actRes=r; toast(r); } else { UI.actRes={none:'내규 없이 시즌을 치릅니다.',rec:'권장안(모두 낮음)으로 정했습니다.',strict:'엄격안(모두 높음)으로 정했습니다.'}[v]; toast(UI.actRes); save(); } render(); } });
GW.구단내규=['staff','lead'];
