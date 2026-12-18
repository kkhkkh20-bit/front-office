/* ---------- 구단주·목표, 언론·여론 ---------- */
function gauge(v,lo,hi){ const c=v>=hi?'var(--good)':v<=lo?'var(--bad)':'var(--warn)'; return `<span class="gauge"><i style="width:${clamp(v,0,100)}%;background:${c}"></i></span>`; }
/* 병역 자료와 카드 한 장(병역 탭 milView · 전력 구성 '병역 현황' milPanel 공용, 카페 11-19) */
function milData(){ const mine=domPayOf(G.user) /* 대표팀 차출 중인 선수도 지원 대상(검수 11-09zk) */; const free=mine.filter(p=>milFree(p)).sort((a,b)=>b.age-a.age); const serving=awayOf(G.user).filter(milServing);
  const pending=Object.values(G.players).filter(p=>p.team===G.user&&p.mil&&p.mil.until&&p.mil.from>G.day); return {free,serving,pending}; }
const MIL_ADV={last:['bad','마지막 기회'],go:['good','상무 추천'],hold:['warn','보류 의견'],wait:['','여유 있음'],next:['','접수 대기'],applied:['','지원 결과 대기']};
function milFreeCard(p){ const MA=MIL_ADV, a=milFree(p)?milAdvice(p):null; const t=a&&MA[a.k]; return pcard(p,{sub:`${p.age}세 · ${esc(milText(p))}`,tags:(p.age>=27&&milFree(p)?'<span class="pill bad">올해 입대해야 함</span>':'')+(t&&a.k!=='last'?`<span class="pill ${t[0]}" title="${esc(a.who+': '+a.why)}">${t[1]}</span>`:''),stat:a&&a.why?`<span class="small muted">${esc(a.who)}: ${esc(a.why)}</span>`:undefined,foot:`${rosterFoot(p)}${milFree(p)?`<div class="devpick">${sangmuCanApply(p)?`<button class="tc-i go" data-a="sangmu" data-v="${p.id}">상무 지원</button>`:''}${p.mil&&p.mil.app&&!p.mil.until&&sangmuWave()===p.mil.app?`<button class="tc-i" data-a="sangmuCancel" data-v="${p.id}">상무 지원 취소</button>`:''}<button class="tc-i" data-a="enlist" data-v="${p.id}">현역 입대</button></div>`:''}`}); }
const milUnitPill=p=>`<span class="pill ${p.mil.unit==='상무'?'good':'warn'}">${p.mil.unit}</span>`;
function milServCard(p){ return pcard(p,{sub:`${p.age}세`,tags:milUnitPill(p),stat:esc(milText(p)),foot:rosterFoot(p)+(p.mil.byGM&&p.mil.from>G.day?`<button class="tc-i" data-a="enlistCancel" data-v="${p.id}">입대 취소</button>`:'')}); }
/* 전력 구성 오른쪽 칸 아래 '병역 현황': 복무 중(전역이 가까운 순) · 입대 예정(입대가 가까운 순) · 올해 입대해야 하는 미필.
   자료(milData)·부대 꼬리표·날짜 글(milText)은 병역 탭과 같고, 칸이 좁아 카드 대신 한 줄로 적는다. 지원·입대 결정은 병역 탭에서 */
function milPanel(){ const D=milData(), serving=[...D.serving].sort((a,b)=>a.mil.until-b.mil.until), pending=[...D.pending].sort((a,b)=>a.mil.from-b.mil.from), must=D.free.filter(p=>p.age>=27);
  const row=(p,pill)=>`<div class="item milp-r" style="cursor:default"><button class="nm lnk" data-a="player" data-v="${p.id}">${esc(p.name)} <span class="small muted">${posLabel(p)} · ${p.age}세</span></button><span class="sub">${pill} ${esc(milText(p))}</span></div>`;
  const grp=(l,L,f)=>L.length?`<div class="eyebrow">${l} ${L.length}명</div>${L.map(p=>row(p,f(p))).join('')}`:'';
  return `<div class="milp" data-milp><div class="row between milp-h"><h2 class="sec">병역 현황</h2><button class="tc-i" data-a="itab" data-v="roster:mil">병역 탭 ›</button></div><p class="small muted milp-sum">복무 중 ${serving.length}명 · 입대 예정 ${pending.length}명 · 미필 ${D.free.length}명</p>${grp('복무 중 · 전역 빠른 순',serving,milUnitPill)+grp('입대 예정',pending,milUnitPill)+grp('올해 입대해야 함',must,()=>'<span class="pill bad">올해 입대해야 함</span>')||'<p class="small muted">복무 중이거나 입대가 잡힌 선수가 없습니다.</p>'}</div>`; }
/* A single compact queue keeps deadlines and decisions beside each player. */
function milRosterState(p){
  if(milServing(p))return 'serving';
  if(p.mil&&p.mil.until&&p.mil.from>G.day)return 'pending';
  if(milFree(p))return p.mil?.app?'applied':'free';
  return 'done';
}
function milView(){
  if(G.unemp)return csec('병역 관리','<p class="muted">구단에 취임하면 병역 일정을 관리할 수 있습니다.</p>');
  const W=sangmuPeriod(), rec=sangmuRecIds(), all=Object.values(G.players).filter(p=>p.team===G.user&&!p.foreign&&!(p.joinY>G.year));
  const state=p=>milRosterState(p), due=p=>G.year+Math.max(0,27-p.age);
  const count=k=>all.filter(p=>k==='urgent'?state(p)==='free'&&p.age>=27:state(p)===k).length;
  const f=UI.milRoster||{}, group=f.group||'needs', pos=f.pos||'all', sort=f.sort||'priority';
  let shown=all.filter(p=>(group==='all'||group==='needs'&&state(p)!=='done'||group==='urgent'&&state(p)==='free'&&p.age>=27||state(p)===group)&&(pos==='all'||!!p.isP===(pos==='pit')));
  /* 현재 능력·잠재력 열(카페 11-26 노르디: 카드 시절처럼 선수를 누르지 않고 보이게). 선수 명단 '현재'·'잠재력' 열과 같은 scoutReport·abilCell·potChip(우리 선수는 확인값, 스카우트 판단 규칙 그대로) */
  const rpC=new Map(), rpv=p=>{ if(!rpC.has(p.id))rpC.set(p.id,scoutReport(p)); return rpC.get(p.id); }, byNum=(a,b)=>(b??-1)-(a??-1);
  const priority=p=>state(p)==='free'?(p.age>=27?0:3):state(p)==='applied'?1:state(p)==='pending'?2:state(p)==='serving'?4:5;
  shown.sort((a,b)=>sort==='cur'?byNum(rpv(a).cur,rpv(b).cur)||b.age-a.age:sort==='fut'?byNum(rpv(a).ofp,rpv(b).ofp)||byNum(rpv(a).cur,rpv(b).cur):sort==='name'?a.name.localeCompare(b.name,'ko'):sort==='age'?b.age-a.age:sort==='return'?(a.mil?.until??Infinity)-(b.mil?.until??Infinity)||b.age-a.age:priority(a)-priority(b)||(a.mil?.until??due(a)*366)-(b.mil?.until??due(b)*366)||b.age-a.age);
  const select=(label,action,opts,v)=>'<label><span>'+label+'</span><select data-list-action="'+action+'">'+opts.map(([k,l])=>'<option value="'+k+'"'+(v===k?' selected':'')+'>'+l+'</option>').join('')+'</select></label>';
  const controls=select('상태','milRosterGroup',[['needs','미필·입대·복무'],['urgent','올해 입대 필요 ('+count('urgent')+')'],['free','미필 ('+count('free')+')'],['applied','상무 지원 중 ('+count('applied')+')'],['pending','입대 예정 ('+count('pending')+')'],['serving','복무 중 ('+count('serving')+')'],['done','군필·면제'],['all','전체']],group)+select('포지션','milRosterPos',[['all','전체'],['bat','야수'],['pit','투수']],pos)+select('정렬','milRosterSort',[['priority','조치 우선'],['cur','현재 능력 높은 순'],['fut','잠재력 높은 순'],['return','전역 빠른 순'],['age','나이 많은 순'],['name','이름순']],sort);
  const actions=p=>{
    const k=state(p),m=p.mil||{},button=(a,l,cls='')=>'<button type="button" class="btn small '+cls+'" data-a="'+a+'" data-v="'+p.id+'">'+l+'</button>';
    if(k==='free'||k==='applied')return (sangmuCanApply(p)?button('sangmu','상무 지원','primary'):'')+(m.app&&sangmuWave()===m.app?button('sangmuCancel','지원 취소'):'')+button('enlist','현역 입대 예약');
    if(k==='pending'&&m.byGM)return button('enlistCancel','입대 예약 취소');
    return '<span class="muted">—</span>';
  };
  const rows=shown.map(p=>{
    const k=state(p),m=p.mil||{},ad=(k==='free'||k==='applied')?milAdvice(p):null,tag=ad&&MIL_ADV[ad.k];
    const when=k==='serving'?dmdY(m.until)+' '+milEnd(m.unit):k==='pending'?dmdY(m.from)+' 입대 · '+dmdY(m.until)+' 전역':k==='applied'?(m.app==='dec'?'10월 15일':'4월 15일')+' 합격 발표':k==='free'?due(p)+'년까지 입대':'—';
    const note=ad?.why?'<details class="mil-roster-advice"><summary>'+(tag?esc(tag[1]):'검토 의견')+'</summary><p>'+esc(ad.who+': '+ad.why)+'</p></details>':'';
    return '<tr data-mil-player="'+p.id+'"><td><button class="lnk mil-roster-player" data-a="player" data-v="'+p.id+'">'+avImg(p)+'<span><b>'+esc(p.name)+'</b><small>'+esc(posLabel(p))+' · '+p.age+'세</small></span></button></td><td class="mil-cur abtd" data-mil-cur="'+(rpv(p).cur==null?'':dvG(rpv(p).cur,rpv(p).exact))+'">'+abilCell(p,rpv(p))+'</td><td class="mil-pot" data-mil-pot="'+(rpv(p).ofp==null?'':potTierP(rpv(p),p).st)+'">'+potChip(rpv(p),p)+'</td><td class="mil-st"><span class="'+(k==='free'&&p.age>=27?'bad':'')+'">'+esc(milText(p))+'</span>'+note+'</td><td class="mil-when">'+esc(when)+'</td><td class="mil-roster-actions">'+actions(p)+'</td></tr>';
  }).join('');
  const periodText=W.open?'상무 접수 중 · '+dmdY(W.end)+' 마감 · '+dmdY(W.from)+' 입대':'다음 상무 접수 '+dmdY(W.start)+'~'+dmd(W.end)+' · '+dmdY(W.from)+' 입대';
  return '<section class="card mil-roster-page"><div class="row between wrapr"><h2 class="sec">병역 관리</h2><span class="small muted">'+shown.length+' / '+all.length+'명</span></div><div class="mil-roster-summary"><b class="'+(count('urgent')?'bad':'')+'">올해 입대 필요 '+count('urgent')+'명</b><span>상무 지원 '+count('applied')+'명</span><span>입대 예정 '+count('pending')+'명</span><span>복무 중 '+count('serving')+'명</span></div><p class="small mil-roster-window">'+periodText+(W.open?' '+limChip(limDl(W.end,{l:'상무 지원 마감'})):'')+(rec.length?' <button type="button" class="btn small primary" data-a="sangmuRec">코치 의견대로 모두 ('+rec.length+')</button>'+hq('검토 의견이 상무 추천·마지막 기회인 선수를 한 번에 상무에 지원합니다. 보류·여유 의견인 선수는 그대로 두며, 마감 전까지 선수별로 지원을 취소할 수 있습니다.','코치 의견대로 모두'):'')+'</p>'+(UI.milMsg&&UI.milMsgD===G.day?'<div class="note" role="status">'+esc(UI.milMsg)+'</div>':'')+'<div class="mil-roster-filters">'+controls+'</div><div class="mil-roster-scroll" tabindex="0" role="region" aria-label="병역 선수 명단"><table class="sqt mil-roster-table"><thead><tr><th>선수</th><th>현재</th><th>잠재력</th><th>병역 상태·검토 의견</th><th>입대·전역 일정</th><th>조치</th></tr></thead><tbody>'+ (rows||'<tr><td colspan="6" class="muted">조건에 맞는 선수가 없습니다.</td></tr>')+'</tbody></table></div><details class="mil-roster-rules"><summary>복무·상무 지원·국가대표 특례 안내</summary><p>상무는 1년 6개월 동안 퓨처스리그에서 뛰며, 현역은 야구 훈련이 어려워 기량이 떨어집니다. 상무 접수는 3월 1일~4월 14일, 9월 1일~10월 14일이며 입대 연도 27세까지 지원할 수 있습니다. 한 기수 '+SANGMU_SLOTS+'명 선발이며, 28세가 되는 해까지 입대하지 않으면 현역으로 갑니다.</p><p>복무 중에는 정식 로스터에서 빠지고 전역하면 복귀합니다. 단장이 예약한 현역 입대는 입대 전 취소할 수 있습니다. 큰 수술에 따른 사회복무요원 복무는 재활과 함께 진행됩니다.</p><p>'+ (G.agExOff?'올림픽 3위 이내 병역 특례 적용 · 아시안게임 금메달 특례는 현재 불인정':'아시안게임 금메달·올림픽 3위 이내 병역 특례 적용')+'</p><p>'+esc(agExTxt())+'</p><button class="btn small" data-a="go" data-v="league:nt">국가대표 보기</button></details></section>';
}
/* 소유권은 구단별 순수 API에서만 읽는다. 현재 인물로 과거 사건을 다시 쓰지 않는다. */
function ownershipDate(e){ return e.d!=null?`${dobj(e.d).y}년 ${dmd(e.d)}`:e.y!=null?`${e.y}년 · 일자 기록 없음`:'일자 기록 없음'; }
function ownershipSupport(v,mode){ return mode==='investor'&&v===0?'모기업 지원 없음':Number.isFinite(v)?`기본 한도 대비 ${v}%`:'기록 없음'; }
function ownershipCard(tid,compact){ return typeof ownershipView==='function'?ownershipMarkup(tid,ownershipView(tid),compact):''; }
function ownershipMarkup(tid,v,compact){ if(!v)return ''; const history=(v.history||[]).slice().sort((a,b)=>(b.y??0)-(a.y??0)||(b.d??-1)-(a.d??-1)), changing=Number.isFinite(v.nextSupportPct)&&v.nextSupportPct!==v.supportPct;
  const fact=(label,value)=>`<div><dt>${label}</dt><dd>${esc(value||'기록 없음')}</dd></div>`, status=['watch','restructure','league','review','tender','failed'].includes(v.stageKey)?'warn':v.stageKey==='stable'?'good':'acc';
  const facts=`<dl class="ownership-facts ownership-current">${fact(v.parentMode==='investor'?'투자 운영사':'모기업',v.parent)}${fact('현재 구단주',v.owner)}${fact('경영 방침',v.policy)}${fact('현재 지원 한도',ownershipSupport(v.supportPct,v.parentMode))}</dl>`;
  const pending=changing?`<p class="ownership-next"><b>${v.effectiveYear!=null?v.effectiveYear+' 회계연도부터':'적용 시점 기록 없음'}</b> · 지원 한도 ${ownershipSupport(v.nextSupportPct,v.nextSupportPct===0?v.parentMode:'corporate')}</p>`:'';
  const events=history.map(e=>{const from=e.from&&typeof e.from==='object'?e.from:null,to=e.to&&typeof e.to==='object'?e.to:null,party=(k,l)=>{const a=from?.[k],b=to?.[k];return a||b?`${l} ${esc(a||b)}${a&&b&&a!==b?' → '+esc(b):''}`:'';},parties=[party('parent','당시 모기업'),party('owner','당시 구단주')].filter(Boolean),capital=Number.isFinite(e.capital)?e.capital:e.capital?.amount;
    return `<li><time>${ownershipDate(e)}</time><b>${esc(e.title||'소유권·경영 변동')}</b>${parties.length?`<p class="ownership-parties">${parties.join(' · ')}</p>`:''}${Number.isFinite(to?.nextSupportPct)&&Number.isFinite(to?.effectiveYear)?`<p class="ownership-event-policy">정책 기록: ${to.effectiveYear} 회계연도 지원 한도 · 기본 한도 대비 ${to.nextSupportPct}%</p>`:''}${e.text?`<p>${esc(e.text)}</p>`:''}${Number.isFinite(capital)?`<p class="ownership-capital">${esc(e.capital?.source||'자본 투입')} · ${money(capital)}${Number.isFinite(e.capital?.cashBefore)&&Number.isFinite(e.capital?.cashAfter)?`<br>구단 현금 ${money(e.capital.cashBefore)} → ${money(e.capital.cashAfter)}`:''}</p>`:''}</li>`;}).join('');
  return `<${compact?'div':'section'} class="${compact?'ownership-card compact':'card ownership-card'}" data-ownership-tid="${tid}" aria-label="${esc(tname(tid))} 모기업·구단주"><header><h3>모기업·구단주</h3><span class="pill ${status}">${esc(v.stage||'기록 없음')}</span></header>${facts}${pending}${!compact&&v.detail?`<p class="ownership-detail">${esc(v.detail)}</p>`:''}${compact?(tid===G.user&&!G.unemp?`<button class="tc-i" data-a="go" data-v="club:owner">소유권·경영 이력 ${history.length}건</button>`:''):`<details class="ownership-history"><summary>소유권·경영 변동 ${history.length}건</summary><ol class="ownership-history-list" tabindex="0" aria-label="소유권·경영 변동 이력">${events||'<li class="muted">기록된 변동이 없습니다.</li>'}</ol></details>`}</${compact?'div':'section'}>`; }
function ownershipGoalNote(){ const g=G.goals,t=team(G.user); return (g&&g.y===G.year&&g.owner&&g.owner!==t.owner?'<p class="ownership-goal-note">현 구단주 방침은 다음 시즌 목표부터 적용됩니다. 이번 시즌에는 합의한 목표·평가 기준을 유지합니다.</p>':'')+expGraceNote(); }
/* 창단 유예 안내 한 줄(89_league_expansion) */
function expGraceNote(){ return !G.unemp&&expYr(G.user)?`<p class="small good exp-grace">${esc(expGraceTxt(G.user))}</p>`:''; }
function goalRankTxt(t,pre=''){ return t>=G.teams.length?'순위 목표 없음':esc(pre)+t+'위 이내'; }
function ownerView(){
  prInit(); const t=team(G.user); const s=goalStatus(); const g=G.goals; const ow=OWNER[g&&g.y===G.year&&g.owner||t.owner];
  const row=(label,cur,tgt,ok,pct,note)=>`<div class="goal ${ok==null?'':ok?'ok':'ng'}"><div class="row between"><b>${label}</b><span class="pill ${ok==null?'':ok?'good':'bad'}">${ok==null?'시즌 전':ok?'달성 중':'미달'}</span></div><div class="row between small"><span>현재 ${cur}</span><span class="muted">목표 ${tgt}</span></div>${pct!=null?`<span class="gauge"><i style="width:${clamp(pct,2,100)}%;background:${ok?'var(--good)':'var(--warn)'}"></i></span>`:''}${note?`<p class="small muted">${note}</p>`:''}</div>`;
  const goals=s?`${row('정규시즌 순위',s.rank.cur?s.rank.cur+'위':'-',goalRankTxt(s.rank.t,s.rank.pre),s.rank.cur?s.rank.ok:null,s.rank.cur?(s.rank.n+1-s.rank.cur)/Math.max(1,s.rank.n+1-s.rank.t)*100:null,'')}
    ${row('재정(모기업 적자 보전)',Math.round(s.sup.cur*100)+'% 예상',Math.round(s.sup.t*100)+'% 이하',s.sup.ok,s.sup.t/Math.max(.01,s.sup.cur)*100,'연봉·운영비와 예상 관중·광고 수입으로 추정한 값입니다. 결산 때 실제 금액으로 다시 평가합니다.')}
    ${row('팬 여론',s.fan.cur,s.fan.t+' 이상',s.fan.ok,s.fan.cur/s.fan.t*100,'')}
    ${s.youth?row('육성',`${s.youth.cur}명`,`24세 이하 주전급 ${s.youth.t}명 이상`,s.youth.ok,s.youth.cur*100,'규정 타석의 절반(223타석) 또는 80이닝 이상'):''}`
    :'<p class="small muted">시즌 목표는 개막일에 구단주가 정합니다.</p>';
  const log=(G.ownerLog||[]).map(x=>`<div class="olog"><span class="pill ${x.mood==='만족'?'good':x.mood==='관망'?'':'bad'}">${x.m}월 ${x.mood}</span><p class="small">${esc(x.txt)}</p><span class="small muted">신뢰 ${ownerTrustText(x.trust)} (${x.delta>=0?'+':''}${x.delta})</span></div>`).join('');
  return csec('시즌 목표와 보상',ownerGoalsPanel(t,budget()))+csec('예산 잔액과 전용',ownerBudgetPanel(t))+(typeof scnOwnerSec==='function'?scnOwnerSec():'')+ownershipCard(G.user)+csec('구단주 신뢰와 월간 보고',`<div class="row between"><div><b>이번 시즌 평가 기준: ${ow.label}</b><p class="small muted">${ow.msg}</p></div><div class="trustbox"><span class="small muted">구단주 신뢰</span><b class="num">${ownerTrustText(t.trust)}</b>${gauge(t.trust,25,60)}</div></div>
    ${t.trust<25?`<div class="note bad">${ownerFireNotice(t)}</div>`:''}
    ${ownershipGoalNote()}<div class="goals">${goals}</div>
    <p class="small muted">구단주는 매달 말 순위·여론·언론·재정 보고를 받고, 시즌 결산 때는 위의 네 가지 목표를 평가합니다.</p>`)
   +(log?csec('월간 보고 기록',`<div class="ologs">${log}</div>`):'');
}
/* PC 구단주·목표(FM 구단 비전처럼): 왼쪽 목표 줄·평가 기록, 오른쪽 구단주 피드백, 아래 재정·요청 기록·요청 통계·예산 조정 */
function ownerGoalsPanel(t,b){
  const tid=t.id, ended=t.ownerResult?.y===G.year?t.ownerResult:null, rec=G.sea?.rec?.[tid];
  const operating=t.ownerPlan?.v===2, cashGoal=operating||t.indie;
  const projected=operating?b.I-b.E-(b.capital||0):t.indie?b.I-b.E:projSupport();
  const goals=ended?.goals??ownerSeasonStatus(tid,rec&&(rec.w+rec.l+(rec.t||0))>0?rankOf(tid):null,null,null,projected);
  if(!goals)return '<p class="small muted keep">시범경기를 시작할 때 시즌 목표를 받습니다.</p>';
  const pct=n=>Math.round(n*100)+'%', show=(x,f)=>x.value==null?'기록 대기':f(x.value);
  const {rank,crowd,youth,finance}=goals;
  const met=ownerGoalsMet(goals);
  const level={easy:'쉬움',normal:'보통',hard:'어려움'};
  const lines=[
    ['정규시즌 순위',goalTxt(rank.lg,tid,rank.target)+' 이내',show(rank,v=>v+'위'),rank],
    ['홈 관중 점유율',pct(crowd.target)+' 이상',show(crowd,pct),crowd],
    ['24세 이하 선수',youth.target+'명 이상',show(youth,v=>v+'명'),youth],
    [operating?'구단 수지 (지원·출자 제외)':t.indie?'구단 수지':'모기업 지원 비율',operating?money(finance.target)+' 이상':t.indie?'흑자 또는 균형':pct(finance.target)+' 이하',show(finance,cashGoal?money:pct)+(ended?'':' 예상'),finance]
  ];
  return `<ul class="owner-goal-list">${lines.map(([l,target,current,g])=>`<li><b>${l}${g.difficulty?` <span class="pill" aria-label="난이도 ${level[g.difficulty]}">${level[g.difficulty]}</span>`:''}</b><span class="muted">${target}</span><span class="num ${g.ok?'good':''}">${current}${g.ok?' · 달성':''}</span></li>`).join('')}</ul>
    <p class="small"><b>${met}/4개 달성${ended?'':' 중'}</b> · ${OWNER_GOAL_MIN}개 이상 달성 시 계약 연장 심사${t.indie?'':' 및 다음 시즌 영입 예산 포상'}${ended?.bonus?' '+money(ended.bonus):''}</p>
    <p class="small muted keep tipme">육성은 팀에서 223타석 또는 80이닝 이상 뛴 국내 선수를 셉니다.</p>`;
}
function ownerBudgetPanel(t){
  const r=b3Of(t.id), x=r?.cx;
  const labels={s:'영입',o:'운영',x:'시설'};
  const opts=k=>Object.entries(labels).map(([id,l])=>`<option value="${id}"${id===k?' selected':''}>${l}</option>`).join('');
  const value=n=>n==null?'확정 대기':money(n);
  return `<dl class="owner-buckets">${Object.entries(labels).map(([k,l])=>`<div><dt>${l}</dt><dd class="num">${value(k==='x'?ownerCapitalLeft(t.id):b3Left(t.id,k))}</dd></div>`).join('')}</dl>
    ${x?`<p class="small keep owner-transfer-terms">${t.indie?'독립구단은 세 예산이 모두 구단 자체 돈이라 승인·횟수 제한 없이 옮깁니다. 이미 쓰거나 약정한 돈만 옮길 수 없습니다.':`올해 전용 ${ownerMovesUsed(x)}회 · 신뢰 ${OWNER_MOVE_TRUST} 이상 · 한 번에 최대 ${money(ownerMoveCap(r))}. 거절된 요청은 횟수에 들어가지 않습니다. 시설 지정 지원금은 전용할 수 없습니다.`}</p>
    <div class="owner-move">
      <label>보낼 예산<select id="ownerMoveFrom">${opts('s')}</select></label>
      <label>받을 예산<select id="ownerMoveTo">${opts('x')}</select></label>
      <label>금액 (억원${t.indie?'':`, 최대 ${money(ownerMoveCap(r))}`})<input id="ownerMoveAmount" type="number" min="0.01" step="0.01"${t.indie?'':` max="${ownerMoveCap(r)/100}"`} inputmode="decimal"></label>
      <button type="button" class="btn small" data-a="ownerBudgetMove">${t.indie?'예산 옮기기':'전용 요청'}</button>
    </div>`:'<p class="small muted keep">첫 시즌 시설 예산은 개막일부터 확정합니다.</p>'}`;
}
function ownerDash(){ prInit(); const t=team(G.user), currentOw=OWNER[t.owner], ow=OWNER[G.goals&&G.goals.y===G.year&&G.goals.owner||t.owner], w=ow.w, b=budget(), OL=G.ownerLog||[];
  const pill=ok=>ok==null?'<span class="pill">시즌 전</span>':`<span class="pill ${ok?'good':'bad'}">${ok?'달성 중':'미달'}</span>`, pct=v=>Math.round(v*100)+'%';
  const gr=(l,cat,wt,ok,cur)=>{ const [il,ik]=wt>=1.3?['필수 사항','must']:wt>=.8?['선호 사항','pref']:['희망 사항','hope']; return `<div class="og-r ${ik}"><b>${l}</b><span>${il}</span><span>${cat}</span><span>${cur}</span>${pill(ok)}</div>`; }; /* 중요도 = 구단주 성향의 평가 가중치 */
  const hd=l=>`<div class="og-r og-h"><span>${l}</span><span>중요도</span><span>분류</span><span>현재</span><span>상태</span></div>`;
  const info=hd('월간 보고 때 함께 보는 것')+gr('언론 논조를 38 아래로 떨어뜨리지 마라','언론',w[3]*.6+.4,G.pr.press>=38,Math.round(G.pr.press));
  const H=(G.history||[]).filter(h=>h.user).slice(-4).reverse(), it=inTabs('own5',[['cur','현재 시즌'],...H.map(h=>[String(h.y),h.y+'년'])]);
  const olog=L=>L.map(x=>`<div class="olog"><span class="pill ${x.mood==='만족'?'good':x.mood==='관망'?'':'bad'}">${x.m}월 ${x.mood}</span><p class="small">${esc(x.txt)}</p><span class="small muted">신뢰 ${ownerTrustText(x.trust)} (${x.delta>=0?'+':''}${x.delta})</span></div>`).join('');
  const kv=R=>`<dl class="fmd-kv">${R.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
  const plan=(()=>{ if(it.cur==='cur'){ const cy=OL.filter(x=>dobj(x.d).y===G.year); return fmArea([...cy.slice().reverse().map(x=>({l:x.m+'월',v:x.trust})),{l:'오늘',v:t.trust}],'var(--good)',v=>String(Math.round(v)))+`<div class="ologs">${olog(cy)||'<p class="small muted">첫 월말 보고 후 쌓입니다.</p>'}</div>`; }
    const h=H.find(x=>String(x.y)===it.cur), Ls=G.last&&G.last.y===h.y?G.last:null, u=h.user;
    return kv([['정규시즌',`${u.w}승 ${u.l}패${u.t?` ${u.t}무`:''} · ${u.rank}위`],['순이익',money(u.net)],['시즌 말 구단주 신뢰',ownerTrustText(u.trust)],...(Ls?[['신뢰 변화',`${ownerTrustText(Ls.trust.before)} → ${ownerTrustText(Ls.trust.after)} (${Ls.trust.delta>=0?'+':''}${ownerTrustText(Ls.trust.delta)})`]]:[])])+(Ls&&Ls.goals&&Ls.goals.length?`<div class="ologs">${Ls.goals.map(g=>`<p class="small">${esc(g)}</p>`).join('')}</div>`:'')+`<div class="ologs">${olog(OL.filter(x=>dobj(x.d).y===h.y))}</div>`; })();
  const band=t.trust>=60?['안정','good']:t.trust>=35?['보통','warn']:t.trust>=20?['불안','bad']:['위험','bad'];
  const pv=clubPrestige(G.user), PL=G.teams.map(x=>clubPrestige(x.id)).sort((a,c)=>c-a), parts=clubPrestigeParts(G.user).filter(x=>x[0]!=='기본'&&Math.abs(x[1])>=.5);
  const ev=(L,c,m)=>L.length?L.map(x=>`<p class="own-ev ${c}"><i>${m}</i>${esc(x)}</p>`).join(''):'<p class="small muted">아직 없습니다.</p>';
  const LG=G.last&&G.last.y>=G.year-1&&G.last.goals||[];
  const good=[...OL.filter(x=>x.mood==='만족').slice(0,4).map(x=>`${x.m}월 보고: ${x.txt}`),...LG.filter(g=>/달성/.test(g)&&!/미달/.test(g))], bad=[...OL.filter(x=>x.mood==='불만'||x.mood==='격노').slice(0,4).map(x=>`${x.m}월 보고: ${x.txt}`),...LG.filter(g=>/미달/.test(g))];
  const GM=grants().filter(g=>g.by==='gm'), ok=GM.filter(g=>g.ok).length, n=GM.length||1, GR=grants().slice(0,10);
  const ov=UI.ownView==='rec'?'rec':'main', ovBar=`<div class="chips own-views" role="tablist" aria-label="구단주 화면 구역">${[['main','목표·요청'],['rec','평가 기록·재정']].map(([k,l])=>`<button type="button" role="tab" data-a="ownView" data-v="${k}" class="${k===ov?'on':''}" aria-selected="${k===ov}">${l}</button>`).join('')}</div>`; /* PC 한 화면에(UI 3단계 3-0): 목표·피드백·예산 조정과 평가 기록·재정을 나눠 본다. 휴대폰은 위아래로 모두 */
  return `${UI._ownMerged?'':ovBar}<div class="fmd own-d v-${ov}"><section class="card own-goal"><h3 class="fmd-h">구단주 목표${hiI('시즌 결산에 쓰는 목표입니다. 월간 보고 기준은 아래에서 확인할 수 있습니다.')}</h3>${typeof scnOwnerBlock==='function'?scnOwnerBlock():''}${ownerGoalsPanel(t,b)}<details><summary class="small">월간 보고 기준</summary>${ownershipGoalNote()}${info}</details></section>
    <section class="card own-adj"><h3 class="fmd-h">예산 잔액과 전용</h3>${ownerBudgetPanel(t)}<details${mgrOffice.active(G.user)||jointGrantToday()?' open':''}><summary class="small">추가 지원 요청</summary>${t.indie?'<p class="small muted">독립구단(모기업 지원 없음)</p>':`${ownFundView()}${fmOn()?'':meetDoor('own')}<p class="small">예산 여유 <b>${money(b.roomGoal)}</b>${b.extra>0?` · 수입 +<b class="good">${money(b.extra)}</b>`:''}</p><p class="fmd-note">시즌 3회까지 요청 ${hiI(`승인 여부는 구단주 신뢰, 성향(${currentOw.label}), 순위, 요청 금액과 목적에 따라 달라지고, 반려되면 신뢰가 조금 떨어집니다.`)}</p>`}</details></section>
    ${ownershipCard(G.user)}
    <section class="card own-plan"><h3 class="fmd-h">구단주 평가 기록</h3>${it.bar}${plan}</section>
    <section class="card own-fb">${fmOn()?meetDoor('own'):''}${(()=>{ const g=G.goals; if(!g||g.y!==G.year||!g.pre||g.talk||period()!=='pre')return ''; return `<div class="note"><b>시즌 목표 상의</b> · 구단주 제시 ${goalTxt(g.lg,G.user,g.rank)} 이내. 개막(${dmd(G.cal.open)}) 전까지 한 번 상의할 수 있습니다.<div class="row" style="margin-top:6px"><button class="btn small" data-a="goalTalk" data-v="ok">그대로 수락</button>${g.rank>1?`<button class="btn small" data-a="goalTalk" data-v="up">${g.rank-1}위로 높여 제안</button>`:''}<button class="btn small" data-a="goalTalk" data-v="down"${g.rank>=goalDownMax(g)?' disabled':''}>${Math.min(goalDownMax(g),g.rank+1)}위로 낮춰 요청</button></div></div>`; })()}<div class="fmd-top"><div><h3 class="fmd-h">구단주 피드백</h3><p class="small">이번 시즌 평가 기준 <b>${ow.label}</b> ${hiI(ow.msg)}</p></div><div class="fmd-st"><span>구단주 신뢰</span><b class="fmd-big">${ownerTrustText(t.trust)}</b>${gauge(t.trust,25,60)}</div></div>
      <div class="own-sum ${band[1]}">구단주 신뢰 <b>${band[0]}</b>${OL[0]?` · ${OL[0].m}월 보고 ${OL[0].mood}`:''}${t.trust<25?` · ${ownerFireNotice(t)}`:''}</div>
      <h4 class="fmd-k">구단 명성 <span class="stars-t">${starTxt(prestigeStars(pv))}</span> ${pv}점 · 리그 ${PL.indexOf(pv)+1}위 · 글로벌 ${clubWorldFame('KBO',pv)}점</h4><div class="own-pr">${parts.map(x=>`<span><i>${esc(x[0])}</i><b class="${x[1]>=0?'good':'bad'}">${x[1]>=0?'+':''}${Math.round(x[1])}</b></span>`).join('')||'<p class="small muted">기본 점수만</p>'}</div>
      <h4 class="fmd-k">주요 사건</h4>${ev(good,'good','▲')}<h4 class="fmd-k">주요 비판점</h4>${ev(bad,'bad','▼')}
      <h4 class="fmd-k">이번 시즌 합의한 평가 비중 (${ow.label})</h4><div class="own-w">${[['정규시즌 순위',w[0]],['재정(적자 보전)',w[2]],['팬 여론',w[3]],['언론 논조',w[3]*.6+.4]].map(([l,v])=>`<span>${l}</span>${fmBar(v,1.8)}<b>${v.toFixed(1)}</b>`).join('')}</div>
      <h4 class="fmd-k">팬 여론·언론 논조 추이 <span class="own-lg"><i class="f"></i>팬 여론 <i class="p"></i>언론 논조</span></h4>${(()=>{ const PH=[...(G.pr.hist||[]).slice(-12),{m:'오늘',fan:Math.round(G.pr.fan),press:Math.round(G.pr.press)}]; return fmArea(PH.map(x=>({l:x.m==='오늘'?x.m:x.m.split('.')[1]+'월',v:x.fan})),'var(--good)',v=>v,PH.map(x=>({v:x.press})),'var(--warn)'); })()}</section>
    <section class="card own-fin"><h3 class="fmd-h">재정</h3>${kv([['보유 현금',money(t.cash)],['올해 예상 수입',money(b.I)],['올해 예상 지출',money(b.E)],['예상 수지',`<span class="${b.I-b.E>=0?'good':'bad'}">${money(b.I-b.E)}</span>`],...(b.indie?[]:[['모기업 지원 예상',money(b.support)],['지원 목표 · 한도',`${money(b.goalSup)} · ${money(b.cap)}`]]),['예산 여유',`<span class="${b.roomGoal<0?'bad':''}">${money(b.roomGoal)}</span>`],['국내 선수 연봉',`${money(b.ci.pay)} / ${money(b.ci.cap)}`]])}<button class="btn small" data-a="go" data-v="club:fin">재정 화면</button></section>
    <section class="card own-req"><h3 class="fmd-h">구단주 요청 기록</h3>${GR.length?`<div class="rql">${GR.map(grantLine).join('')}</div>`:'<p class="small muted">요청·주문 기록 없음</p>'}</section>
    <section class="card own-dat"><h3 class="fmd-h">요청 통계</h3><p class="small">역대 단장 요청</p><svg class="fmd-bar big" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><rect width="100" height="8" fill="var(--panel2)"/><rect width="${(ok/n*100).toFixed(1)}" height="8" fill="var(--good)"/><rect x="${(ok/n*100).toFixed(1)}" width="${((GM.length-ok)/n*100).toFixed(1)}" height="8" fill="var(--bad)"/></svg>
      <p class="small"><b class="good">승인 ${ok}건(${Math.round(ok/n*100)}%)</b> · <b class="bad">반려 ${GM.length-ok}건(${Math.round((GM.length-ok)/n*100)}%)</b></p>${kv([['올해 단장 요청',GM.filter(g=>g.y===G.year).length+'건'],['재임 기간 단장 요청',GM.length+'건'],['구단주 먼저 주문',grants().filter(g=>g.by!=='gm').length+'건'],['올해 추가 지원',money(grantAmt())],['지원 요청',ownAskLeft()?'가능':'쉬는 중']])}</section>
</div>`; }
function mediaView(){
  prInit(); const P=G.pr; const f=Math.round(P.fan), pr=Math.round(P.press);
  const hist=P.hist.slice(-12);
  const chart=hist.length?`<div class="prchart">${hist.map(x=>`<div><i class="f" style="height:${x.fan*.8}px"></i><i class="p" style="height:${x.press*.8}px"></i><span>${x.m.split('.')[1]}</span></div>`).join('')}</div><p class="small muted"><span class="lg f"></span>팬 여론 <span class="lg p"></span>언론 논조 (월말 기준)</p>`:'';
  const items=(G.news||[]).slice(0,3).map(n=>`<div class="news ${n.v>=2?'pos':n.v<=-2?'neg':''}"${n.ref!=null&&G.players[n.ref]?` data-a="player" data-v="${n.ref}" role="button" tabindex="0"`:''}><div class="row between"><span class="small muted">${esc(n.o)}${n.by?` ${esc(n.by)} 기자`:''} · ${dsh(n.d)}</span><span class="tone">${n.v>=2?'호평':n.v>0?'우호':n.v<=-2?'혹평':n.v<0?'비판':'중립'}</span></div><b>${lk(n.t)}</b><p class="small">${lk(n.b)}</p></div>`).join('');
  return csec('여론 현황',`<dl class="tsum"><div><dt>팬 여론</dt><dd class="num">${f}</dd>${gauge(f,40,60)}</div><div><dt>언론 논조</dt><dd class="num">${pr}</dd>${gauge(pr,40,60)}</div><div><dt>구단 인기</dt><dd class="num">${Math.round(team(G.user).pop*100)}</dd></div></dl>
    ${chart}<p class="small muted">팬 여론은 관중 수입과 광고·상품 수입을 움직이고, 언론 논조는 스폰서와 구단주 평가에 영향을 줍니다. 승패, 연승·연패, 트레이드·FA 평가, 신인 활약, 외국인 부진, 감독·선수의 불만 표출이 기사가 됩니다.</p>`)
   +pressCards();
}

