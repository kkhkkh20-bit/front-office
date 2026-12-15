/* 핵심 능력은 리포트와 같은 값을, 구종·상태는 경기와 같은 함수를 읽는다. */
// Use the same effective limits as the simulation without filling or
// replacing its daily manager cache when opening a report.
function bullpenPreviewMemo(){
  const c=G._push;
  return c?.d===G.day?{v:{...c.v},k:{...c.k}}:{v:{}};
}
function playerReadout(p,rp){
  if(p.fdPool||fdHideNow(p))return ''; const s=playerState(p,rp), own=p.team===G.user&&!G.unemp;
  const order=p.isP?['stf','ctl','sta']:['con','pow','eye','spd','def','vit']; const tools=order.map(k=>{const t=(rp.tools||[]).find(t=>t.k===k);return t?{...t,cur:scoutToolValue(p,rp,t)}:null;}).filter(Boolean);
  const graded=[...tools].sort((a,b)=>b.cur-a.cur), high=graded[0], low=graded[graded.length-1];
  const effect={stf:'탈삼진·강한 타구 억제',ctl:'볼넷·정타 억제',sta:'투구 수·피로 관리',con:'삼진 회피·인플레이 안타',pow:'홈런·장타',eye:'볼넷·삼진 회피',spd:'도루·주루·내야안타',def:'포구·수비 범위·송구',vit:'피로 누적·회복'};
  const dsx=t=>{
    if(t.k!=='def'||p.isP)return effect.def;
    const v=dsubVals(p,t.cur), {rg}=scoutShow(p,rp);
    const grade=k=>showRg(rg(reportDerived(p,rp,k,v[k])));
    return `수비 범위 ${grade('rng')} · 송구 ${grade('arm')} · 포구 ${grade('fld')}`;
  };
  const rows=tools.map(t=>`<div class="pr-tool"><div><b>${TOOLK[t.k]}</b><small>${t.k==='def'?dsx(t):effect[t.k]}</small></div><span class="pr-meter"><i style="width:${dvG(t.cur,rp.exact)}%;background:${rcol(t.cur)}"></i><em style="left:63%"></em></span><strong>${dvG(t.cur,rp.exact)}</strong><small></small></div>`).join('');
  return `<section class="card pr-readout"><div class="row between"><h2 class="sec">현재 상태와 핵심 능력</h2><b class="small">${scoutSaved(rp)?'이적 당시 평가':rp.exact?'현재 능력 확인':'스카우트 추정'}</b></div><div class="row wrapr">${s.labels.map(l=>`<span class="pill${s.blocked?' bad':''}">${esc(l)}</span>`).join('')}${typeof dUsTag==='function'?dUsTag(p):''}</div>${(()=>{ const u=typeof dUsInfo==='function'&&dUsInfo(p); return u?`<p class="small keep pf-us">${esc(u.txt)}${u.mv!=null?` 미국 진출 의지 ${u.mv}.`:''}</p>`:''; })() /* cafe 12-05: abroad intent of a draft prospect */}${own?`<div class="pr-state"><span>피로 <b>${Math.round(s.fat)}/100</b></span><span>기분 <b>${s.morale==null?'미확인':moodLabel(s.morale)}</b></span>${p.isP?`<span>팔 부하 <b>${Math.round(s.arm*100)}%</b></span><span>최근 등판 <b>${s.rest==null?'기록 없음':s.rest===0?'오늘':s.rest+'일 전'}</b>${s.rest!=null&&s.lastPc!=null?' · '+s.lastPc+'구':''}</span>`:''}</div>`:''}${own&&p.isP&&!s.blocked&&!isSPr(p)?`<p class="small keep"><b>${relAvail(p,G.day,false,true,bullpenPreviewMemo())?'오늘 불펜 가용 조건 충족':'오늘 불펜 운용 제한'}</b> · 경기에서 쓰는 등판 가능 조건 기준</p>`:''}${own&&s.fat>45?'<p class="small bad keep">피로 누적으로 현재 경기력에 감점이 적용됩니다.</p>':''}<div class="pr-tools">${rows||'<p class="small muted keep">평가 자료가 없어 핵심 능력을 확인할 수 없습니다.</p>'}</div>${high&&dvG(high.cur,rp.exact)-dvG(low.cur,rp.exact)<3?'<p class="small keep">주요 능력 사이에 뚜렷한 점수 차이가 없습니다.</p>':high?`<p class="small keep"><b>가장 높은 능력</b> ${TOOLK[high.k]} ${dvG(high.cur,rp.exact)} · <b>상대적으로 낮은 능력</b> ${TOOLK[low.k]} ${dvG(low.cur,rp.exact)}</p>`:''}<p class="small muted">능력은 100점 척도이며 점선 63이 1군 평균입니다. ${rp.exact?'경기에서 사용하는 현재 핵심 능력을 표시합니다.':'미확인 능력은 스카우트 추정치이며 실제 값과 다를 수 있습니다.'} 피로·부하·기분은 능력 점수와 따로 보는 현재 상태입니다.</p></section>`;
}
function pitcherRepertoireCard(p,rp){
  if(!p.isP||p.prospect||p.fdPool||fdHideNow(p))return '';
  const a=reportPitchProfile(p,rp);
  if(!a)return '<section class="card"><h2 class="sec">구속·구종</h2><p class="small muted keep">구종 평가 자료가 없습니다. 스카우트 관찰이 필요합니다.</p></section>';
  const {rg}=scoutShow(p,rp), grade=x=>showRg(rg(x.value));
  const name=k=>({직구:'직구',슬라이더:'SL 슬라이더',커브:'CB 커브',체인지업:'CH 체인지업',포크:'포크',커터:'CUT 커터',투심:'2FB 투심',스위퍼:'스위퍼',싱커:'SI 싱커',스플리터:'FS 스플리터',너클커브:'KC 너클커브',너클볼:'KN 너클볼'}[k]||k);
  return `<section class="card pr-pitches"><div class="row between"><h2 class="sec">구속·구종 ${hiI('구종 점수와 사용 구종 수는 경기 결과에 반영됩니다. 선발·계투 보직을 바꾸면 사용 구종과 타순 적응 효과도 달라집니다. 최고 구속은 평균 구속으로 어림한 값입니다.')}</h2><span class="small">${rp.exact&&!rt2FogSd(p,rp)?'경기 적용 값':'스카우트 추정'}</span></div><div class="pr-velo"><span>직구 평균 <b>${a.velo}</b> km/h</span><span>최고 <b>${a.max}</b> km/h <small>상한 환산값</small></span></div>${a.pitches.map(x=>`<div class="pr-pitch${x.active?'':' unused'}"><b>${esc(name(x.name))}</b><span class="pr-meter"><i style="width:${ratingMid(grade(x))??0}%;background:${x.active?'var(--acc)':'var(--dim)'}"></i><em style="left:63%"></em></span><strong>${grade(x)}</strong><small>${x.active?'경기 적용':'보유 · 비사용'}</small></div>`).join('')}<p class="small keep">${scoutSaved(rp)?'당시 평가':'현재'} ${({SP:'선발',RP:'계투'})[scoutPitchSlot(p,rp)]||'보직 미확인'} · 사용 ${a.activeCount}구종 · 최고 평가 구종 <b>${esc(a.best.name)}</b><br>투구 성향: ${a.tendency>.5?'땅볼형':a.tendency<-.5?'뜬공형':'중립'}</p><div class="pr-effects"><span>결정구 탈삼진 효과 <b>${a.bonus<=0?'거의 없음':a.bonus>=.018?'큼':a.bonus>=.008?'보통':'작음'}</b></span><span>타순 세 바퀴째 약해지는 정도 <b>${a.third>=ttoPenalty(3,18)?'큼':a.third>=ttoPenalty(4,18)?'보통':'작음'}</b></span></div></section>`;
}
