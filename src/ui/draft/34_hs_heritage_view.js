const hs5Sign=v=>v>0?'+ '+v.toFixed(1):v<0?'− '+Math.abs(v).toFixed(1):'0';
function hs5PrestigeView(S){
  const n=S.n, last=hs5Years().find(y=>y<G.year), bits=hsPrestigeAll(true)[n];
  const prev=G.hs5?.years?.[last]?.prestige[n];
  const intake=G.hs5?.intake?.y===G.year?G.hs5.intake.schools[n]:null;
  const rows=HS5_PRESTIGE.map((label,i)=>{
    const cur=bits[i+1], delta=prev?+(cur-prev[i+1]).toFixed(1):0;
    return `<div class="fx-li"><b>${label}</b><span>${hs5Sign(cur)}${delta?` <small class="muted">(${hs5Sign(delta)})</small>`:''}</span></div>`;
  }).join('');
  const delta=prev?` · ${last}년 결산 대비 ${hs5Sign(bits[0]-prev[0])}`:'';
  const intakeText=intake?`<b>${intake[1].toFixed(1)}점</b> · ${intake[0]}명`:'올해 집계 기록 없음';
  return csec('명성과 신입생',`<p>학교 명성 <b>${bits[0]}/100</b> · ${hsPrestigeLbl(bits[0])}${delta}</p>
    <p>올해 신입생 평균 ${intakeText} <small class="muted">(고교 능력 척도)</small></p>
    <p class="small muted">기본 32점에 항목별 점수를 더합니다.${prev?' 괄호는 지난 결산 대비 변화입니다.':''}</p>${rows}
    <p class="small muted">명성이 높을수록 같은 권역의 신입생이 학교를 더 선호합니다. 방문 영입에서는 명성 20점 차이가 매력 1점 차이입니다. 선수마다 출전 기회·시설·회비와 경쟁 학교도 함께 반영합니다.</p>`);
}
function hs5SeasonView(n){
  const labels=Object.fromEntries(AM_TOURS().map(t=>[t.k,t.n]));
  const result=k=>k===1?'우승':k===2?'준우승':k+'강';
  const seasons=hs5SchoolSeason(n).map(h=>`<div class="hs5-season"><b>${h.y}년</b>
    ${h.rank?` · 전국 ${h.rank}위` : ''}${h.rank===1?' · 올해의 학교':''}
    ${h.mvp?`<p>올해의 선수 <b>${esc(h.mvp.n)}</b> · ${h.mvp.p?'평균자책점 '+h.mvp.rate.toFixed(2):'OPS '+fmt3(h.mvp.rate)}</p>`:''}
    <div class="small muted">${Object.entries(h.cups).map(([k,r])=>`${esc(labels[k]||k)} ${result(r)}`).join(' · ')}</div></div>`).join('');
  return csec('역대 대회·시즌 성적',`<div class="hs5-list" tabindex="0" aria-label="역대 대회·시즌 성적">${seasons||emptyState('보관된 대회·시즌 기록이 없습니다.')}</div>`);
}
function hs5FinalRankView(n){
  const year=G.hs5?.last, season=G.hs5?.years?.[year];
  if(!season)return csec('시즌 결산',emptyState('공식 시즌을 마치면 최종 순위와 올해의 수상자를 발표합니다.'));
  const rank=season.rank.slice(0,10).map(([school],i)=>`<div class="fx-li"><b>${i+1}위 ${school===n?esc(school):amLnkS(school)}</b><span>${i===0?'올해의 학교':''}</span></div>`).join('');
  const m=season.mvp;
  return csec(`${year}년 전국 최종 순위`,`${rank}${m?`<p>올해의 선수 <b>${esc(m.n)}</b> · ${esc(m.s)} · ${m.p?'평균자책점 '+m.rate.toFixed(2):'OPS '+fmt3(m.rate)}</p>`:''}`);
}
function hs5AlumniView(n){
  const L=hs5Alumni(n);
  const rows=L.map(a=>{
    const status=a.ret!=null?`${a.ret}년 은퇴`:a.overseas?`해외 현역 · ${a.abroad}`:a.team!=null?`현역 · ${tshort(a.team)}`:G.players[a.id]?'현역 · 무소속':'소속 미확인';
    const name=a.link||a.overseas?`<button class="lnk" data-a="${a.overseas?'ovlPlayer':'player'}" data-v="${esc(a.id)}">${esc(a.n)}</button>`:esc(a.n);
    const rec=[a.seasons?`${a.overseas?'해외 ':''}${a.seasons}시즌`:'',a.overseas?'':`WAR ${a.war.toFixed(1)}`,a.h?`${a.h}안타`:'',a.hr?`${a.hr}홈런`:'',a.w?`${a.w}승`:'',a.sv?`${a.sv}세이브`:''].filter(Boolean).join(' · ');
    return `<div class="hs5-season"><b>${name}</b> · ${esc(status)}<div class="small muted">${esc(rec||'경기 기록 집계 전')}</div></div>`;
  }).join('');
  return csec(`프로 졸업생 ${L.length}명`,`<div class="hs5-list" tabindex="0" aria-label="프로 졸업생">${rows||emptyState('출신 학교가 확인된 프로 선수가 없습니다.')}</div>`);
}
function hs5CoachView(S){
  const c=S.coach;
  const L=(c?[{n:c.name,from:S.hs5CoachSince??c.y0,sty:c.sty}]:[]).concat((S.hs5Coaches||[]).slice().reverse());
  const rows=L.map(x=>`<div class="fx-li"><b>${esc(x.n)}</b><span>${x.from??'미상'}–${x.to??'현재'} · ${esc(x.sty||'')}</span></div>`).join('');
  return csec('역대 감독',`<div class="hs5-list" tabindex="0" aria-label="역대 감독">${rows||emptyState('보관된 감독 기록이 없습니다.')}</div>`);
}
/* alumni and former head coaches coaching anywhere now (91f hwAlumniCoaches) */
function hs5AlumniCoachView(n){
  const L=typeof hwAlumniCoaches==='function'?hwAlumniCoaches(n):[];
  const rows=L.map(x=>`<div class="fx-li"><b>${esc(x.nm)}</b><span>${esc(x.job)}${x.k==='f'?' · 전 감독':''}</span></div>`).join('');
  return csec(`지도자가 된 동문 ${L.length}명${hq('이 학교를 나온 지도자와 이 학교 감독을 지내고 프로로 간 지도자가 지금 맡은 자리입니다. 전국 대회 상위권을 꾸준히 낸 고교 감독은 겨울에 프로 코치 후보로 나옵니다. 은퇴한 프로 코치가 야구부 자문을 맡기도 합니다. 동문이 감독·코치로 있는 프로 구단은 이 학교와의 친분이 \'안면 있음\' 아래로 내려가지 않습니다.','지도자가 된 동문')}`,`<div class="hs5-list" tabindex="0" aria-label="지도자가 된 동문">${rows||emptyState('지금 지도자로 일하는 동문이 없습니다.')}</div>`);
}
function hs5SchoolView(S,attrs){
  return `<section class="club-page-body ws-own sch-page hs5-page" ${attrs}><div class="club-profile-grid panel-flow">${hs5PrestigeView(S)}${hs5FinalRankView(S.n)}${hs5SeasonView(S.n)}${hs5AlumniView(S.n)}${hs5AlumniCoachView(S.n)}${hs5CoachView(S)}</div></section>`;
}
