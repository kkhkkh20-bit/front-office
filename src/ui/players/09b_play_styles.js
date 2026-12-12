/* Chips stay within the profile's existing scroll panes, including 390px sheets. */
function playStyleChips(p,rp){
  if(!p)return '';
  const v=playStylesVisible(p,rp,p.team===G.user&&!p.prospect&&!G.unemp);
  return `<div class="play-styles" aria-label="선수 특성"><b>특성</b>${v.styles.map(k=>`<details class="play-style" data-k="play-style:${p.id}:${k}"${UI.open['play-style:'+p.id+':'+k]?' open':''}><summary>${esc(PLAY_STYLE[k].l)}</summary><p>${esc(PLAY_STYLE[k].d)}</p>${playStyleGuideHtml(p,k,v.all)}</details>`).join('')}${v.all&&!v.styles.length?'<span class="muted">두드러진 특성 없음</span>':!v.all?'<span class="muted play-style-obs">'+(v.styles.length?'관찰한 특성만 표시':'특성 관찰 자료가 부족합니다')+'</span>':''}</div>`;
}
function playStyleStats(p){
  const s=p?.playStyleStats; if(!s||s.y!==G.year)return '';
  const rate=(a,b)=>b?Math.round((a||0)/b*100)+'%':'-';
  const rows=[['타석당 투구 수',s.pa?(s.pitches/s.pa).toFixed(2):'-'],['초구 타율',s.firstAB?fmt3((s.firstH||0)/s.firstAB):'-'],
    ['번트 성공',rate(s.buntOK,s.buntTry)],['추가 진루 시도',s.runTry||0],['추가 진루 시도율',rate(s.runTry,s.runChances)],['추가 진루 성공',s.runExtra||0],['추가 진루 주루사',s.runOut||0],
    ['병살 연결 차단',s.dpBreak||0],['태그업 진루 성공',s.tagSafe||0],['1루 헤드퍼스트 슬라이딩',s.hfSlide||0],['판정 항의',s.argue||0],['흔들기 견제사',s.pkOut||0],['홈 보살',s.homeOut||0],['퇴장',s.eject||0],['몸 날린 수비 아웃',s.diveOut||0],['강견 진루 억제',s.armHold||0],['외야 송구·처리 실책',s.armError||0]];
  return `<section class="play-style-stats"><h3>올해 플레이 기록</h3><dl>${rows.map(([l,v])=>`<div><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl><p class="small muted">업데이트 이후 1군 정규시즌 실제 경기에서 집계합니다. 기회가 없던 비율은 -로 표시합니다.</p></section>`;
}
/* Trait guide lines (required ratings, positions, plan fit, combos). Whether the ratings support it is shown only when every trait is visible (own club or full scouting). */
function playStyleGuideHtml(p,k,all){
  const L=playStyleGuide(k); if(all&&PS_REQ[k]){ const f=psFit(p,k); L.unshift(f>=.2?'지금 능력치로 효과를 잘 살립니다':f<=-.2?'지금 능력치로는 오히려 손해를 봅니다':'지금 능력치로는 효과가 크지 않습니다'); }
  return L.length?`<ul class="play-style-guide">${L.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'';
}
