function combineLine(p){
  const r=combineOf()?.rows[p.id];
  const value=r?.absent?'불참':r?r.max!=null?`${r.max}/${r.avg} km/h`:`타구 ${r.exit} km/h`:'—';
  const test=!G.unemp&&combineTests(G.user)[p.id];
  return `<button class="lnk cb-link" data-a="combinePick" data-v="${p.id}">${esc(value)}</button>${test?`<small class="cb-status ${test.result?'good':'muted'}">${test.result?'개인 테스트 완료':'개인 테스트 예약'}</small>`:''}`;
}
function combineCard(id,r,school){
  const p=G.players[id], t=!school&&!G.unemp&&combineTests(G.user)[id], v=(n,unit)=>n==null?'—':`${n}${unit}`;
  const data=[['최고 구속',v(r.max,' km/h')],['평균 구속',v(r.avg,' km/h')],
    ['60m',v(r.run?.toFixed(2),'초')],['홈→1루',v(r.first?.toFixed(2),'초')],
    ['송구',v(r.arm,' km/h')],['타구속도',v(r.exit,' km/h')],
    ['체격',[v(r.ht,' cm'),v(r.wt,' kg')].join(' / ')]];
  return `<article class="cb-card"><div class="row between cb-name"><div><b>${esc(r.name)}</b> <small class="muted">${esc(schNm(r.school))}${p?' · '+esc(posLabel(p)):''}</small></div>
    ${t?.result?'<b class="good small">개인 테스트 완료</b>':t?`<b class="small muted">${dmd(t.due)} 테스트 예약</b>`:!school&&!G.unemp&&combineWindow()&&combineEligible(p)?`<button class="btn small" data-a="combineBook" data-v="${id}">개인 테스트</button>`:''}</div>
    ${r.nodata?'<p class="small muted">공개 측정 기록 없음</p>':r.absent?`<p class="small muted">불참 · ${esc(r.absent)}</p>`:`<dl class="cb-data">${data.map(([k,x])=>`<div><dt>${k}</dt><dd>${x}</dd></div>`).join('')}</dl>`}
    ${t?.result?`<p class="small cb-result">${esc(t.result.who)} · ${esc(t.result.text)} <span class="muted">· 스카우트 평가 폭 감소</span></p>`:''}</article>`;
}
function combineView(school){
  const S=combineOf();
  if(!S)return `<section class="card cb-view"><h2 class="sec">드래프트 컴바인</h2><p class="small muted">${combineDay()==null?'공개 일정이 정해지면 이곳에 표시합니다.':dmd(combineDay())+'에 리그 공통 측정치를 공개합니다.'}</p></section>`;
  const own0=!school&&!G.unemp;
  if(S.none&&!Object.keys(S.rows||{}).length&&own0&&combineWindow()){ /* QC 12-18 #3: no public record, but personal tests stay bookable in the window */
    const L=draftBoardPool().filter(combineEligible).map(p=>[String(p.id),{name:p.name,school:p.school||'',col:!!p.college,nodata:1}]);
    const PG=pager('cb-draft',L,8);
    return `<section class="card cb-view"><div class="row between cb-head"><div><h2 class="sec">드래프트 컴바인</h2>
    <div class="small">${dmd(S.day)} 컴바인 기록 없음 · 공개 측정치 없이 개인 테스트만 예약할 수 있습니다</div></div>
    <b class="small">개인 테스트 ${Object.keys(combineTests(G.user)).length}/${combineLimit(G.user)}회</b></div>
    <p class="small muted">개인 테스트는 1회 ${money(COMBINE_COST)}과 스카우트 하루를 사용합니다. 실시한 날 보고서를 갱신합니다. 신청 마감 ${dmd(G.cal.draft-2)}.</p>
    <div class="cb-grid">${PG.items.map(([id,r])=>combineCard(id,r,school)).join('')||'<p class="small muted">참가 대상 선수가 없습니다.</p>'}</div>${PG.bar}</section>`;
  }
  if(S.none&&!Object.keys(S.rows||{}).length)return `<section class="card cb-view"><h2 class="sec">${school?'우리 학교 컴바인':'드래프트 컴바인'}</h2><p class="small muted">${dmd(S.day)} 컴바인 기록 없음 · 이 시즌 공개 측정치는 저장되지 않았습니다.</p></section>`; /* review9 12-12: legacy save opened after the combine day */
  const L=Object.entries(S.rows).filter(([,r])=>!school||r.school===school&&!r.col);
  const key=school?'cb-hs:'+school:'cb-draft';
  if(!school&&UI.combineFocus!=null){
    const i=L.findIndex(([id])=>+id===UI.combineFocus);
    if(i>0)L.unshift(...L.splice(i,1));
  }
  const PG=pager(key,L,school?6:8), n=L.filter(([,r])=>!r.absent).length;
  const own=!school&&!G.unemp;
  return `<section class="card cb-view"><div class="row between cb-head"><div><h2 class="sec">${school?'우리 학교 컴바인':'드래프트 컴바인'}</h2>
    <p class="small muted">${dmd(S.day)} 공개 · 측정 ${n}명 · 불참 ${L.length-n}명</p></div>
    ${own?`<b class="small">개인 테스트 ${Object.keys(combineTests(G.user)).length}/${combineLimit(G.user)}회</b>`:''}</div>
    <p class="small muted">${own?`개인 테스트는 1회 ${money(COMBINE_COST)}과 스카우트 하루를 사용합니다. 실시한 날 보고서를 갱신합니다.`:'드래프트 참가 선수의 리그 공통 측정치입니다.'}</p>
    <div class="cb-grid">${PG.items.map(([id,r])=>combineCard(id,r,school)).join('')||'<p class="small muted">참가 대상 선수가 없습니다.</p>'}</div>${PG.bar}</section>`;
}
