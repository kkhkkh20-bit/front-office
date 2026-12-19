/* Describe situations and trade-offs here. Keep the simulation inputs in the engine. */
const TRAIT_TEXT={
  first:['초구부터 적극적으로 침','초구에 방망이가 자주 나갑니다. 홈런을 노릴 기회가 늘지만 볼넷은 줄어듭니다.'],
  cut:['파울로 버티며 공을 오래 봄','초구를 지켜보고 까다로운 공은 파울로 걷어내 투구 수를 늘립니다. 볼넷을 더 얻고 삼진을 덜 당합니다.'],
  pull:['타구를 당겨 치는 편','당겨 친 타구가 많아집니다. 상대가 그쪽으로 수비를 옮기면 안타가 될 타구도 잡힐 수 있습니다.'],
  oppo:['타구를 반대 방향으로 밀어 침','상대가 당겨치는 쪽에 수비를 몰아두면 반대쪽 빈 곳으로 안타를 노립니다.'],
  bunt:['번트를 안정적으로 댐','희생번트로 주자를 보내거나 기습번트로 출루할 가능성이 높아집니다.'],
  run:['기회가 나면 한 베이스 더 뜀','수비가 공을 던지는 사이에 다음 베이스를 노립니다. 아슬아슬한 상황에서도 뛰어 주루사 위험이 커집니다.'],
  slide:['2루에서 병살 연결을 몸으로 막음','2루에 몸을 던져 병살이 될 상황에서 타자 주자를 살려내기도 합니다. 슬라이딩 중 다칠 위험도 커집니다.'],
  steal:['기회가 오면 도루를 시도함','감독에게 맡기면 2아웃 전에 도루를 더 자주 시도합니다. 도루 금지나 적극 도루를 지시하면 그 지시를 따릅니다.'],
  dive:['몸을 날려 먼 타구까지 잡으려 함','수비 범위가 넓어지지만 공을 놓치거나 동료와 부딪혀 다칠 수 있습니다. 몸을 날려 아웃을 잡을수록 피로도 더 쌓입니다.'],
  arm:['외야에서 강한 송구로 진루를 막음','외야에서 강하게 던져 주자가 한 베이스 더 가기 어렵게 만듭니다. 무리한 송구로 실책이 나올 위험도 있습니다.'],
  upper:['공을 퍼 올려 장타를 노림','뜬공이 많아져 파워가 좋은 타자는 홈런을 노리기 쉽습니다. 대신 삼진이 늘고 인플레이 타구가 안타로 이어질 가능성은 줄어듭니다.'],
  level:['수평 스윙으로 타구를 낮게 보냄','낮고 빠른 타구를 노립니다. 컨택이 좋으면 삼진이 줄고 안타가 늘 수 있지만 홈런은 줄어듭니다.'],
  contact:['힘보다 배트에 맞히는 것을 우선함','삼진과 홈런이 모두 줄어듭니다. 컨택이 좋을수록 맞힌 공이 안타로 이어지기 쉽습니다.'],
  free:['공이 오면 과감하게 스윙함','2스트라이크 전에는 유인구에도 과감하게 방망이를 냅니다. 파워가 좋으면 홈런을 기대할 수 있지만 삼진이 늘고 볼넷이 줄어듭니다.'],
  eye:['볼을 골라 출루하려 함','선구안이 좋을수록 유인구를 잘 참아 볼넷을 더 얻고 삼진을 덜 당합니다.'],
  spray:['타구를 여러 방향으로 보냄','컨택이 좋으면 수비 사이로 안타를 만들어 내기 쉽습니다. 당겨치기나 밀어치기 특성과는 함께 가질 수 없습니다.'],
  buntPref:['작전이 열려 있으면 먼저 번트를 댐','감독의 판단에 맡기면 희생번트를 더 자주 시도합니다. 번트 금지 지시가 있으면 따릅니다.'],
  headfirst:['1루에 헤드퍼스트로 들어감','내야 땅볼 때 1루에 몸을 던집니다. 발이 빠르면 접전에서 살아나기 유리하지만 피로할수록 다칠 위험이 커집니다.'],
  argue:['삼진 판정에 자주 항의함','1군 경기에서 삼진 판정에 항의하다 드물게 퇴장당합니다. 정규시즌에 퇴장당하면 본인과 동료들의 사기가 떨어집니다.'],
  tagup:['뜬공 뒤 태그업을 과감히 시도함','수비수가 뜬공을 잡은 뒤 송구와 아슬아슬한 승부가 예상돼도 다음 베이스를 자주 노립니다.'],
  iron:['연속 출장에도 체력을 잘 유지함','타석에 서거나 수비에 나설 때 피로가 덜 쌓여 연속 출전에 강합니다.'],
  block:['포수로서 낮고 빠지는 공을 잘 막음','포수로 나서면 낮거나 옆으로 빠지는 공을 잘 막아 폭투와 포일을 줄입니다.'],
  cthrow:['빠른 포수 송구로 도루를 견제함','포수로 나서면 상대가 도루를 덜 시도합니다. 뛰는 주자도 빠른 송구로 잡아내기 쉽습니다.'],
  gbp:['타자가 땅볼을 치도록 유도함','타구가 낮게 깔려 땅볼이 늘고 홈런을 내줄 위험이 줄어듭니다.'],
  fbp:['뜬공을 많이 허용하는 투구를 함','타구가 높이 떠서 땅볼이 줄어듭니다. 큰 타구를 허용하면 홈런으로 이어질 위험이 커집니다.'],
  nibble:['스트라이크 존 구석을 노림','스트라이크 존 가장자리를 노려 홈런을 덜 허용하지만 볼넷이 늘어납니다. 제구가 좋을수록 이 부담이 작습니다.'],
  attack:['스트라이크로 타자와 정면 승부함','스트라이크 존 안에서 승부해 볼넷을 줄입니다. 구위가 부족하면 가운데로 몰린 공이 홈런으로 이어지기 쉽습니다.'],
  workhorse:['투구 수가 늘어도 힘을 아낌','투구 수가 많아져도 피로가 구위에 미치는 영향이 작아 긴 이닝을 맡기기 좋습니다.'],
  pickoff:['주자를 베이스에 묶어 둠','상대가 도루를 덜 시도합니다. 1루에만 주자가 있으면 견제구로 잡아낼 기회도 늘어납니다.'],
  mix:['구종을 섞어 타순이 돌아도 버팀','상대 타순이 한 바퀴 돌아도 타자들이 투구에 쉽게 익숙해지지 않습니다.'],
  kArtist:['결정구로 삼진을 잡으려 함','구위가 좋을수록 결정구로 삼진을 잡아내기 쉽습니다.'],
  guess:['노린 공에 강하게 스윙함','유리한 볼카운트에서 노린 공이 오면 장타를 기대할 수 있습니다. 2스트라이크에 몰리면 빗맞기 쉽고 삼진 위험도 커집니다.'],
  take:['2스트라이크 전에는 공을 더 지켜봄','2스트라이크 전에는 좋은 공도 자주 흘려보냅니다. 선구안이 좋으면 볼넷을 얻기 쉽지만 삼진도 늘어납니다.'],
  rattle:['큰 리드로 투수의 집중을 흐트러뜨림','1루나 2루에서 리드 폭을 넓히면 타자가 볼넷을 얻거나 홈런을 칠 기회가 늘고 삼진은 줄어듭니다. 주자가 1루에만 있을 때는 견제사 위험도 커집니다.'],
  homeThrow:['외야에서 홈 승부를 우선함','외야에서 홈 송구를 먼저 생각합니다. 송구가 좋으면 실점을 막기 유리하지만 다른 주자가 그 틈에 진루하기도 합니다.'],
  hiball:['2스트라이크에서 높은 직구를 더 자주 요구함','포수로 나서면 2스트라이크 뒤 높은 직구를 더 자주 요구합니다. 삼진을 잡기 좋지만 홈런을 내줄 위험도 커집니다.'],
  outside:['바깥쪽 공으로 승부하도록 유도함','포수로 나서면 바깥쪽으로 유도해 안타와 홈런을 덜 허용하지만 볼넷이 늘어납니다.'],
  weakspot:['타자가 약한 구종을 더 자주 요구함','포수로 나서면 타자가 약한 구종을 골라 삼진을 노립니다. 안타와 홈런도 덜 허용합니다.'],
  chatter:['타자에게 말을 걸어 집중을 흐트러뜨림','포수로 나서면 타자의 집중을 흐트러뜨려 유인구에 방망이가 더 자주 나오게 합니다. 삼진이 늘고 볼넷이 줄어듭니다.'],
  fbPref:['직구 위주로 승부함','직구를 자주 던져 볼넷과 삼진이 줄어듭니다. 구위가 부족하면 타자가 직구를 노려 홈런을 치기 쉽습니다.']
};
const traitHiddenLabel=n=>`? 특성 ${n}개`;
function traitDescription(k){
  const [,effect]=TRAIT_TEXT[k], pos=PS_POS[k];
  const req=(PS_REQ[k]||[]).map(x=>PS_RL[x]).join('·')||'별도 기준 없음';
  const position=pos?.g||(PS_PIT[k]?'투수':k==='arm'||k==='homeThrow'?'외야수':k==='dive'?'수비로 출장하는 야수':'야수 포지션 공통');
  const plan=PS_PLAN[k]||'별도 운영 방침 궁합 없음';
  return `<p class="trait-effect">${esc(effect)}</p><dl class="trait-guide"><div><dt>필요 능력</dt><dd>${req}</dd></div><div><dt>잘 맞는 자리</dt><dd>${position}${pos?.b?' · 덜 맞는 자리 '+pos.b:''}</dd></div><div><dt>운영 방침</dt><dd>${esc(plan)}</dd></div>${PS_SYN[k]?'<div><dt>조합</dt><dd>'+esc(PS_SYN[k])+'</dd></div>':''}</dl>`;
}
function traitPlayerBody(p){
  const tid=ME(), view=p.lad?{styles:playStyles(p),hidden:0}:traitVisibility(p,tid); /* 12-19 ladder deck player: the snapshot's own traits, no reports */
  const rows=view.styles.map(k=>{
    const key='play-style:'+p.id+':'+k;
    return `<details class="trait-line" data-k="${key}"${UI.open[key]?' open':''}><summary>${TRAIT_TEXT[k][0]}</summary>${traitDescription(k)}<button type="button" class="lnk trait-book-go" data-a="traitBookGo" data-v="${k}">특성 도감에서 보기</button></details>`;
  }).join('');
  const reports=p.lad?[]:traitLearned(p,tid).filter(r=>r.s!=='club').slice().reverse();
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
