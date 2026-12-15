/* Factors are pre-normalization inputs to the game engine. f is the rating fit in [-1, 1]. */
const TRAIT_TEXT={
  first:['초구부터 적극적으로 침','0볼 0스트라이크에서 존 안 스윙 배수 ×1.40, 존 밖 ×1.25. 볼넷 목표 ×0.95, 홈런 목표 ×1.025.'],
  cut:['파울로 버티며 공을 오래 봄','0볼 0스트라이크에서 존 안 스윙 배수 ×0.90, 존 밖 ×0.85. 파울 보정 +0.06, 볼넷 목표 ×1.05, 삼진 목표 ×0.98.'],
  pull:['타구를 당겨 치는 편','기본 타구 판정의 당겨치기 +7%p, 밀어치기 −7%p. 물리 타구의 선호 각도 항은 +6°. 어퍼스윙과 함께 홈런 목표 ×1.04.'],
  oppo:['타구를 반대 방향으로 밀어 침','기본 타구 판정의 밀어치기 +7%p, 당겨치기 −7%p. 물리 타구의 선호 각도 항은 −6°. 레벨스윙과 함께 인플레이 안타 목표 +0.2%p.'],
  bunt:['번트를 안정적으로 댐','희생·기습번트 판정값에서 0.045를 뺍니다. 희생번트 성공 경계는 4.5%p 유리해지며, 기습번트는 타자·수비에 따라 달라집니다.'],
  run:['기회가 나면 한 베이스 더 뜀','강제 진루가 아닌 송구 승부에서 유리하다고 판단할 확률에 +2.5%p, 불리해도 뛰는 시도율에 +4.5%p를 더합니다.'],
  slide:['2루에서 병살 연결을 몸으로 막음','2루 포스 병살이 될 판정의 18%를 포스 아웃 하나로 바꿉니다. 병살 시도도 슬라이딩 부상에 노출되며, 슬라이딩 부상 위험은 ×1.04입니다.'],
  steal:['기회가 오면 도루를 시도함','2아웃 전 자동 도루 시도율에 감독의 스몰볼 성향에 따라 ×1.26~1.42. 도루 금지·선수별 금지나 적극 지시가 있으면 이 배수를 적용하지 않습니다.'],
  dive:['몸을 날려 먼 타구까지 잡으려 함','물리 수비의 범위 +2.5점과 포구 −1.5점. 기본 실책 위험 ×1.08, 충돌 부상 위험 ×1.25. 다이빙 아웃당 경기 피로 +0.18(최대 +1.5).'],
  arm:['외야에서 강한 송구로 진루를 막음','외야 물리 송구에 어깨 보정 +3점. 해당 수비수의 송구를 상대로 추가 진루 판단 −2.5%p, 외야 수비 처리 실책 보정 ×1.12.'],
  upper:['공을 퍼 올려 장타를 노림','타구 발사각 +2.5°, 기본 땅볼 비중 −3%p(상·하한 적용). 홈런 목표 1+0.10f배, 삼진 ×1.05, 인플레이 안타 −0.4%p. 당겨치기와 함께 홈런 목표 추가 ×1.04.'],
  level:['수평 스윙으로 타구를 낮게 보냄','발사각 −1.5°, 기본 땅볼 비중 +1.8%p(상·하한 적용). 홈런 목표 ×0.92, 삼진 1−0.04f배, 인플레이 안타 +0.4f%p. 밀어치기와 함께 인플레이 안타 +0.2%p.'],
  contact:['힘보다 배트에 맞히는 것을 우선함','삼진 목표 0.92−0.04f배, 홈런 ×0.94, 인플레이 안타 +0.3f%p.'],
  free:['공이 오면 과감하게 스윙함','2스트라이크 전 존 안팎의 스윙 확률 ×1.06. 삼진 목표 ×1.08, 볼넷 ×0.88, 홈런 1+0.06f배.'],
  eye:['볼을 골라 출루하려 함','존 밖 스윙 확률 1−0.06f배. 볼넷 목표 1+0.08f배, 삼진 1−0.02f배.'],
  spray:['타구를 여러 방향으로 보냄','인플레이 안타 목표에 +0.3f%p. 당겨치기·밀어치기 특성과 함께 배정되지 않습니다.'],
  buntPref:['작전이 열려 있으면 먼저 번트를 댐','감독의 자동 희생번트 시도율 ×1.60. 최종 시도율 상한은 90%이며 번트 금지 지시가 우선입니다.'],
  headfirst:['1루에 헤드퍼스트로 들어감','인플레이 안타 목표 +0.15f%p. 내야 땅볼 단타의 45%, 아웃의 20%를 슬라이딩으로 기록합니다. 한 번당 기본 부상 위험 0.4%에 피로와 구단 보정을 적용합니다.'],
  argue:['삼진 판정에 자주 항의함','1군에서 삼진 뒤 16%로 항의합니다. 그중 8%에서 교체 가능한 벤치 선수가 있으면 퇴장합니다. 정규시즌 퇴장 시 본인 사기 −2, 해당 라인업 동료 −0.5.'],
  tagup:['뜬공 뒤 태그업을 과감히 시도함','태그업 상황에서 유리하다고 판단할 확률 +4%p, 불리해도 뛰는 시도율 +5%p.'],
  iron:['연속 출장에도 체력을 잘 유지함','타자가 수비나 타순에 들어가 출전할 때 경기 피로 계산에서 1.2점을 뺍니다. 이후 원정·출전 형태 배수를 적용합니다.'],
  block:['포수로서 낮고 빠지는 공을 잘 막음','포수로 수비할 때 폭투 판정 ×0.85, 포일 판정 ×0.75.'],
  cthrow:['빠른 포수 송구로 도루를 견제함','포수 도루 저지용 송구 +4점. 도루 시도 배수에서 0.048(하한·상한 적용), 성공 확률 보정에서 2.4%p를 뺍니다.'],
  gbp:['타자가 땅볼을 치도록 유도함','상대 홈런 목표 ×0.95. 발사각 −1.5°, 기본 땅볼 비중 +1.8%p(상·하한 적용).'],
  fbp:['뜬공을 많이 허용하는 투구를 함','상대 홈런 목표 ×1.04. 발사각 +1.5°, 기본 땅볼 비중 −1.8%p(상·하한 적용).'],
  nibble:['스트라이크 존 구석을 노림','존 안 투구 중 바깥 테두리 절반에 58%를 던집니다. 상대 볼넷 목표 1.08−0.04f배, 홈런 목표 0.94−0.03f배.'],
  attack:['스트라이크로 타자와 정면 승부함','존 안 투구 중 가운데 절반에 58%를 던집니다. 상대 볼넷 목표 ×0.90, 홈런 목표 1.06−0.06f배.'],
  workhorse:['투구 수가 늘어도 힘을 아낌','투구 수가 체력에 따른 기준을 넘을 때 붙는 투구 피로 페널티 ×0.85.'],
  pickoff:['주자를 베이스에 묶어 둠','상대 도루 시도 배수 ×0.80. 1루에만 주자가 있을 때 견제사 확률 ×1.25.'],
  mix:['구종을 섞어 타순이 돌아도 버팀','아홉 타자 이상 상대했을 때 타순 반복으로 생기는 불이익 ×0.75.'],
  kArtist:['결정구로 삼진을 잡으려 함','상대 삼진 목표에 1+0.04f배.'],
  guess:['노린 공에 강하게 스윙함','2스트라이크 전 존 안 스윙 입력 ×1.15. 볼 우세 카운트 접촉 품질 +0.08, 2스트라이크에서 그 외 카운트는 −0.06. 삼진 목표 1.06−0.03f배, 홈런 1+0.10f배, 볼넷 ×0.95.'],
  take:['2스트라이크 전에는 공을 더 지켜봄','2스트라이크 전 존 안 스윙 입력 ×0.80, 존 밖 ×0.85. 볼넷 목표 1+0.08f배, 삼진 ×1.03.'],
  rattle:['큰 리드로 투수의 집중을 흐트러뜨림','1루에만 있을 때 본인의 견제사 위험 ×1.50. 1·2루에 있으면 투수 멘탈에 따른 m(0.4~1.7)에 비례해 타자 볼넷 목표 +4m%, 삼진 −3m%, 홈런 +2m%.'],
  homeThrow:['외야에서 홈 승부를 우선함','외야 송구를 상대로 주자의 홈 진루 판단 −3f%p. 강견 과시와 함께 추가 −2%p, 홈 이외 진루 판단 +3%p.'],
  hiball:['2스트라이크에서 높은 직구를 더 자주 요구함','포수일 때 2스트라이크에서 직구 계열 선택 가중치 ×1.40. 그중 약 ⅔를 높은 쪽으로 유도합니다. 상대 삼진과 홈런 목표는 각각 ×1.03.'],
  outside:['바깥쪽 공으로 승부하도록 유도함','포수일 때 몸에 맞는 공을 제외한 투구의 약 ⅔를 바깥쪽으로 유도합니다. 인플레이 안타 목표 −0.24%p. 상대 홈런 목표 ×0.95, 볼넷 ×1.04.'],
  weakspot:['타자가 약한 구종을 더 자주 요구함','포수일 때 직구·변화구·오프스피드 중 상대가 약한 구종의 선택 비중을 높입니다. 인플레이 안타 목표 −0.30%p. 상대 삼진 목표 ×1.03, 홈런 ×0.97.'],
  chatter:['타자에게 말을 걸어 집중을 흐트러뜨림','포수일 때 상대의 존 밖 스윙 입력 ×1.05. 타자 멘탈에 따른 m(0.4~1.7)에 비례해 삼진 목표 +2m%, 볼넷 −2m%.'],
  fbPref:['직구 위주로 승부함','직구 계열 선택 가중치 ×1.50. 상대 볼넷 목표 ×0.96, 삼진 ×0.98, 홈런 1.03−0.05f배.']
};
const traitHiddenLabel=n=>`? 특성 ${n}개`;
function traitDescription(k,p){
  const [,effect]=TRAIT_TEXT[k], pos=PS_POS[k];
  const req=(PS_REQ[k]||[]).map(x=>PS_RL[x]).join('·')||'별도 기준 없음';
  const position=pos?.g||(PS_PIT[k]?'투수':k==='arm'||k==='homeThrow'?'외야수':k==='dive'?'수비로 출장하는 야수':'야수 포지션 공통');
  const fit=effect.includes('f배')||/[0-9]f%/.test(effect)||effect.includes('f%p');
  const support=fit?` 필요 능력 평균이 52점이면 f=0, 37점 이하면 −1, 67점 이상이면 +1입니다.${p&&traitOwn(p,ME())?' 이 선수의 f는 '+psFit(p,k).toFixed(2)+'입니다.':''}`:'';
  const plan=PS_PLAN[k]||'별도 운영 방침 궁합 없음';
  return `<p class="trait-effect">${esc(effect+support)}</p><dl class="trait-guide"><div><dt>필요 능력</dt><dd>${req}</dd></div><div><dt>잘 맞는 자리</dt><dd>${position}${pos?.b?' · 덜 맞는 자리 '+pos.b:''}</dd></div><div><dt>운영 방침</dt><dd>${esc(plan)}</dd></div>${PS_SYN[k]?'<div><dt>조합</dt><dd>'+esc(PS_SYN[k])+'</dd></div>':''}</dl>`;
}
function traitPlayerBody(p){
  const tid=ME(), view=traitVisibility(p,tid);
  const rows=view.styles.map(k=>{
    const key='play-style:'+p.id+':'+k;
    return `<details class="trait-line" data-k="${key}"${UI.open[key]?' open':''}><summary>${TRAIT_TEXT[k][0]}</summary>${traitDescription(k,p)}<button type="button" class="lnk trait-book-go" data-a="traitBookGo" data-v="${k}">특성 도감에서 보기</button></details>`;
  }).join('');
  const reports=traitLearned(p,tid).filter(r=>r.s!=='club').slice().reverse();
  const history=(p.styHistory||[]).filter(r=>traitOwn(p,tid)||r.tid===tid).slice().reverse();
  return `<header><h3>특성</h3><button type="button" class="tc-i" data-a="traitBookGo" data-v="${view.styles[0]||''}">특성 도감</button></header><div class="trait-body">
    ${rows}${view.hidden?`<p>${traitHiddenLabel(view.hidden)}</p>`:rows?'':'<p>두드러진 특성 없음</p>'}
    ${reports.length?`<details class="trait-log" data-k="trait-reports:${p.id}"${UI.open['trait-reports:'+p.id]?' open':''}><summary>특성 관찰 보고</summary><ul>${reports.map(r=>`<li>${dsh(r.d)} · ${TRAIT_SOURCE[r.s]} · ${TRAIT_TEXT[r.k][0]}</li>`).join('')}</ul></details>`:''}
    ${history.length?`<details class="trait-log"><summary>특성 이력</summary><ul>${history.map(r=>`<li>${r.y}년 · ${r.g?'습득':'소실'} · ${TRAIT_TEXT[r.k][0]}. ${esc(TRAIT_STORIES[r.c])}</li>`).join('')}</ul></details>`:''}
  </div>`;
}
function traitPlayerBox(p,cls=''){
  return `<section class="card traits-player ${cls}" aria-label="선수 특성">${traitPlayerBody(p)}</section>`;
}
function traitRosterPreview(p){
  const {styles,hidden}=traitVisibility(p,ME());
  const unknown=hidden?traitHiddenLabel(hidden):'';
  if(!styles.length)return unknown||'—';
  const full=[...styles.map(k=>TRAIT_TEXT[k][0]),...(unknown?[unknown]:[])];
  return `<details class="trait-preview"><summary title="${esc(full.join(' · '))}">${styles.slice(0,2).map(k=>esc(PLAY_STYLE[k].l)).join(' · ')}${styles.length>2?' +'+(styles.length-2):''}${unknown?' · '+unknown:''}</summary><ul>${full.map(s=>`<li>${esc(s)}</li>`).join('')}</ul></details>`;
}
function traitBoardBadge(p){
  const {styles,hidden}=traitVisibility(p,ME());
  if(!styles.length)return hidden?`<span class="trait-badge">${traitHiddenLabel(hidden)}</span>`:'';
  const [k,...rest]=styles;
  return `<span class="trait-badge" title="${esc(TRAIT_TEXT[k][0])}"><span class="trait-badge-label">${esc(PLAY_STYLE[k].l)}</span>${rest.length?'<span>+'+rest.length+'</span>':''}</span>`;
}
function traitBook(){
  const tid=ME(), entries=Object.fromEntries(Object.keys(PLAY_STYLE).map(k=>[k,{n:0,own:[]}]));
  for(const p of Object.values(G.players)){
    if(!p||p.team==null||p.prospect||!team(p.team))continue;
    for(const k of traitKnown(p,tid)){
      entries[k].n++;
      if(traitOwn(p,tid))entries[k].own.push(p);
    }
  }
  return `<section class="ws-own trait-book" aria-label="특성 도감"><div class="trait-book-heading"><h2>특성 도감</h2><p>다른 구단 선수는 발견한 특성만 리그 보유자 수에 포함합니다.</p></div>
    <div class="trait-book-body ui-scroll" role="region" aria-label="특성 목록" tabindex="0">${Object.entries(entries).map(([k,{n,own}])=>`<section class="card trait-book-card${UI.traitFocus===k?' on':''}" id="tb-${k}">
      <header><h3>${TRAIT_TEXT[k][0]}</h3><span>리그 ${n}명</span></header><div class="trait-body">${traitDescription(k)}
      <div class="trait-owners"><b>우리 구단 ${own.length}명</b>${own.map(p=>`<button type="button" class="lnk" data-a="player" data-v="${p.id}">${esc(p.name)}</button>`).join('')}</div></div>
    </section>`).join('')}</div></section>`;
}
function playStyleStats(p){
  const s=p?.playStyleStats; if(!s||s.y!==G.year||!traitOwn(p,ME())||pitchStatsHidden(s.y))return '';
  const rate=(a,b)=>b?Math.round((a||0)/b*100)+'%':'-';
  const rows=[['타석당 투구 수',s.pa?(s.pitches/s.pa).toFixed(2):'-'],['초구 타율',s.firstAB?fmt3((s.firstH||0)/s.firstAB):'-'],
    ['번트 성공',rate(s.buntOK,s.buntTry)],['추가 진루 시도',s.runTry||0],['추가 진루 시도율',rate(s.runTry,s.runChances)],['추가 진루 성공',s.runExtra||0],['추가 진루 주루사',s.runOut||0],
    ['병살 연결 차단',s.dpBreak||0],['태그업 진루 성공',s.tagSafe||0],['1루 헤드퍼스트 슬라이딩',s.hfSlide||0],['판정 항의',s.argue||0],['흔들기 견제사',s.pkOut||0],['홈 보살',s.homeOut||0],['퇴장',s.eject||0],['몸 날린 수비 아웃',s.diveOut||0],['강견 진루 억제',s.armHold||0],['외야 송구·처리 실책',s.armError||0]];
  return `<section class="play-style-stats"><h3>올해 플레이 기록</h3><dl>${rows.map(([l,v])=>`<div><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl><p class="small muted">1군 정규시즌에서 집계합니다. 초구 타율은 실제 첫 공에 끝난 공식 타수만 셉니다. 기회가 없던 비율은 -로 표시합니다.</p></section>`;
}
