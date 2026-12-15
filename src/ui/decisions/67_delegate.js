/* ---------- 권한 탭(비서와 단장) · 알림의 '비서에게 넘기기' 버튼 · 협상 추천 조건 ---------- */
/* 정기 업무 자동 처리 켜고 끄기(국사왕 제안): 손으로 하는 일괄 버튼 옆에 둔다. 켜면 매주 월요일 같은 일괄 처리를 반복하고 받은편지함에 남긴다 */
function autoScopeBtn(k,x,l){ if(G.unemp)return ''; const on=autoScope(k).includes(x); return `<button class="btn small${on?' primary':''}" data-a="autoScope" data-v="${k}:${esc(x)}" aria-pressed="${on}" title="켜면 매주 월요일 직접 할 때와 같은 비용·횟수 제한으로 처리하고 받은편지함에 남깁니다.">${esc(l)} 매주 자동${on?' 켜짐':''}</button>`; }
/* cafe 12-15 (디오): each delegation row's (?) says what the job is, who does what for each choice, and what you give up. Text must match the engine (72_delegate, 25_gm_events, 99b_ai_people). [하는 일, 직접 하면, 맡길 때 놓치는 것]; the row's own description is the 맡기면 part */
const AUTO_HELP={
  domfa:['FA 시장이 열렸을 때 다른 구단 FA에게 입찰하는 일.','FA 화면에서 단장이 선수와 금액을 골라 제안합니다.','꼭 잡고 싶은 선수에게 더 쓰거나, 원치 않는 선수를 피하는 판단.'],
  ownct:['우리 FA의 잔류 조건과 시즌 뒤 다년 연장을 협상하는 일.','단장이 선수마다 금액과 기간을 정해 제시합니다.','핵심 선수에게 더 주거나, 보낼 선수를 미리 고르는 판단.'],
  aitrade:['다른 구단과 선수를 맞바꾸는 일.','트레이드 화면에서 단장이 상대와 선수를 골라 협상합니다.','누구를 내주고 받을지 단장이 고르지 않습니다.'],
  sal:['겨울(12월~1월)에 국내 선수 연봉을 정하는 일.','연봉 협상 화면에서 선수마다 제시액을 정합니다.','산정안 쪽으로 당겨 연봉을 조금 아낄 여지.'],
  fre:['시즌 뒤 외국인 선수를 다시 잡을지 정하는 일.','단장이 선수마다 잡을지와 금액을 정합니다.','기준에 못 미쳐도 잡고 싶은 선수를 남기는 판단.'],
  fhire:['외국인·아시아쿼터 자리를 채우고 부상·부진 때 바꾸는 일.','외국인 시장에서 단장이 후보를 골라 협상합니다.','원하는 유형(선발·불펜·타자)의 선수를 직접 고르는 판단.'],
  draft:['신인 드래프트에서 우리 차례에 선수를 뽑는 일.','드래프트 화면에서 단장이 지명합니다.','관심 선수를 앞당겨 뽑는 판단.'],
  mvac:['감독이 떠나 자리가 비었을 때 새 감독을 데려오는 일.','감독 시장에서 단장이 후보와 계약 조건을 고릅니다.','원하는 운영 스타일의 감독을 고르는 판단.'],
  rost:['선수가 정원보다 많을 때 내보낼 선수를 정하는 일.','단장이 선수단 화면에서 정리할 선수를 고릅니다.','아끼는 하위 선수를 남기는 판단. 정리 대상은 운영팀 기준으로 정해집니다.'],
  flr:['리그 연봉 하한에 맞춰 선수단 연봉을 올리는 일.','단장이 누구 연봉을 올릴지 정합니다.','연봉을 올릴 선수를 고르는 판단.'],
  ev:['소식함에 오는 작은 결정들(선수 징계 수위, 2군 선수 콜업 요구, 기자회견 답변, 팬 행사 여부 등)에 답하는 일. 예: 콜업 여론 소식이 오면 비서가 바로 기본안(소식에 굵게 쓴 선택)을 골라 처리하고, 진행은 멈추지 않으며 결과는 그 소식에 남습니다.','소식함에서 단장이 선택지를 고릅니다. 기한까지 고르지 않으면 그때 기본안이 적용됩니다.','상황에 맞춰 기본안이 아닌 선택(콜업·징계 수위 등)을 고르는 판단.'],
  ptalk:['시즌 중 매주(비시즌 제외, 감독이 있을 때) 선수들과 짧게 면담해 기분(사기)을 관리하는 일. 맡기면 매주 몇 명의 기분이 조금씩 오르내립니다.','선수 화면의 면담에서 단장이 선수와 이야기를 고릅니다.','어떤 선수와 무엇을 이야기할지 단장이 고르지 않습니다.'],
  mgr:['감독이 보내는 요청(드래프트 기조, 감독이 미는 선수, 선수 보강 등)에 답하는 일.','소식에서 단장이 수락·거절을 고릅니다.','돈이 드는 요청을 들어줘 감독 관계를 챙기는 판단.'],
  inv:['다른 구단 단장의 식사·통화 초대에 답하는 일.','소식에서 단장이 응할지 정합니다.','친분을 쌓을 상대를 골라 응하는 판단.'],
  scout:['스카우트를 어느 리그·지역에 보낼지 정하는 일.','단장이 배치와 매주 출장지를 정합니다.','보고 싶은 선수·지역에 스카우트를 모으는 판단.'],
  tro:['다른 구단이 보낸 트레이드 제안에 답하는 일.','모든 제안이 소식함에 올라오고 단장이 답합니다.','기준 밖이지만 괜찮은 제안을 볼 기회.'],
  cvac:['비어 있는 코치 자리를 채우는 일.','코치 시장에서 단장이 고릅니다.','원하는 코치를 고르는 판단.'],
  fvac:['비어 있는 프런트 부서장 자리를 채우고 재계약하는 일.','단장이 후보와 재계약을 정합니다.','부서장을 직접 고르는 판단.'],
  svac:['떠난 스카우트 자리를 채우는 일.','스카우트 시장에서 단장이 고릅니다.','특정 스카우트를 고르는 판단.'],
  raid:['다른 구단이 우리 스카우트·분석원을 데려가려 할 때 붙잡을지 정하는 일.','소식에서 단장이 붙잡을지 정합니다.','별 3개 이하 직원을 붙잡는 판단.'],
  schg:['고교 야구부에 장비를 후원해 학교 감독들과 친분을 쌓는 일.','지역 정보망에서 단장이 학교를 골라 후원합니다.','학교를 하나씩 고르는 판단.'],
  sisv:['해외 자매구단에 방문단을 보내는 일.','해외 네트워크에서 단장이 구단을 골라 보냅니다.','구단을 하나씩 고르는 판단.'],
  stalk:['코치·스카우트·데이터팀 직원과 업무·희망 보직을 이야기하는 일.','스태프 화면에서 단장이 직원과 면담합니다.','직원마다 면담 방식을 따로 고르는 판단.'],
  fall:['가을 교육리그에 젊은 선수를 보낼지 정하는 일.','육성 화면에서 단장이 참가와 장소를 정합니다.','참가 선수와 장소를 고르는 판단.'],
  ovsb:['해외 연수 프로그램에 선수를 보내는 일.','해외연수 화면에서 단장이 선수를 고릅니다.','보낼 선수를 하나씩 고르는 판단.']};
function autoHelpTip(k,d){ const h=AUTO_HELP[k]; const w=AUTO_WHO[k]||'비서'; return h?[`하는 일: ${h[0]}`,d?`맡기면(${w}): ${d}`:'',`직접 하면: ${h[1]}`,`맡길 때 놓치는 것: ${h[2]}`].filter(Boolean).join('\n\n'):d; }
/* 390px: button groups (auth-b is nowrap in CSS) overflowed to the right; inline flex-wrap + max-width lets them wrap (flex stays 0 0 auto on normal rows so PC is unchanged), and the mentor-policy row stacks its buttons under the text. */
function authView(){ const evK=Object.keys(EV_NAME); const dl=evK.filter(k=>evDelegOn(k));
  const row=([k,l,d0])=>{ const on=autoOn(k); const d=d0.replace('{55}',dv(55)); const tf=k==='tro'&&on&&G.auto.tro==='good'; return `<div class="item authi${tf?' authi-f':''}" data-hgrp="1"><div><b>${l}</b> <span class="pill ${on?'acc':''}">${on?`${AUTO_WHO[k]||'비서'} 담당${k==='tro'?(G.auto.tro==='good'?' · 유망한 제안만 보고':' · 모두 거절'):k==='inv'?(G.auto&&G.auto.inv==='yes'?' · 응하기':' · 정중히 거절')+(G.auto&&G.auto.inv!=null?'':' · 일상 결정과 함께'):''}`:'단장 직접'}</span>${Object.hasOwn(DELEGATE_MARKET_DEFAULTS,k)?`${hiI(autoHelpTip(k,''))}<p style="margin:4px 0 0;font-size:var(--ui-caption)">${esc(d)}</p>`:hiI(autoHelpTip(k,String(d).replace(/<[^>]*>/g,'')))}${k==='ev'&&evOverrideText()?`<span class="small muted" style="display:block">개별 기준 우선 유지: ${esc(evOverrideText())}</span>`:''}${(()=>{ const st=on?delegStatus(k):''; return st?`<span class="small ${/^대기/.test(st)?'warn':/^처리 완료/.test(st)?'good':''}" style="display:block">${esc(st)}</span>`:''; })()}</div><span class="row auth-b" style="gap:4px;flex-wrap:wrap;min-width:0;max-width:55%">${k==='tro'&&on?`<button class="btn small" data-a="troMode">${G.auto.tro==='good'?'모두 거절로':'유망한 제안만 보고로'}</button>`:''}${k==='stalk'?stalkSel():''}${k==='inv'&&on?`<button class="btn small" data-a="invMode" title="비서가 초대에 응할지 거절할지 바꿉니다. 어느 쪽이든 진행은 멈추지 않습니다">${G.auto&&G.auto.inv==='yes'?'거절로':'응하기로'}</button>`:''}${AUTO_SCOPE[k]&&!on?`<button class="btn small" data-a="autoScopeGo" data-v="${k}">${k==='schg'?'권역 고르기':k==='ovsb'?'프로그램 고르기':'나라 고르기'}</button>`:`<button class="btn small" data-a="${on?'takeBack':'handOff'}" data-v="${k}">${on?(AUTO_OPTIN.has(k)?'끄기':'가져오기'):(AUTO_OPTIN.has(k)?'켜기':'넘기기')}</button>`}</span>${tf?troFView():''}</div>`; };
  /* 업무 권한(사용자 11-17): 왼쪽 권한 목록(넓게)·오른쪽 처리 기록(좁게) 두 칸, PC는 칸 안에서만 스크롤. 버튼 칸 폭을 고정해 글자가 세로로 꺾이지 않게 */
  return `<div class="authx panel-flow ws-own"><div class="authc panel-flow-column"><section class="card"><div class="row between"><h2 class="sec">권한: 비서와 단장</h2><span class="small muted">${AUTO_AREAS.filter(([k])=>autoOn(k)).length}/${AUTO_AREAS.length} 넘김</span></div><p class="small muted keep">진행을 어떤 소식에서 멈출지는 위임과 따로 정합니다. <button class="lnk" data-a="stopCfg">진행 멈춤 설정</button></p>
    <p class="small">알림의 '비서에게 넘기기'로 업무를 맡기고, 여기서 다시 가져올 수 있습니다. 단장 계약·협회 표결은 단장이 결정합니다. 국내 FA 영입과 우리 선수 재계약은 기본으로 맡기며, 트레이드는 따로 켤 수 있습니다. 쉬운 진행에서는 신인 지명·감독 선임·엔트리 정리·연봉 하한 맞추기도 스태프가 맡습니다. ${hiI('모든 알림은 그대로 옵니다. 맡긴 일은 아래 기준대로 처리하고, 직접 하면 기준 밖 예외까지 따져 정할 수 있습니다.')}</p>
    <div class="list">${AUTO_AREAS.map(row).join('')}</div></section>
    ${evPolView()}
    ${ivDelegView()}
    ${dl.length&&!autoOn('ev')?`<section class="card"><h2 class="sec">종류별로 넘긴 일상 결정</h2><div class="list">${dl.map(k=>`<div class="item authi"><b>${esc(EV_NAME[k])}</b><button class="btn small" data-a="evTake" data-v="${k}">가져오기</button></div>`).join('')}</div></section>`:''}
    </div><div class="authc panel-flow-column authlog">${(()=>{ const L=(G.autoLog||[]).slice(0,20); const D=L.filter(x=>x.why!=='exp'), X=L.filter(x=>x.why==='exp'); const it=x=>`<div class="item"><span class="small"><b>${esc(x.t)}</b> · ${esc(x.c)}${x.r?` <span class="muted">${esc(String(x.r).slice(0,80))}</span>`:''}</span><span class="small muted auth-d">${dsh(x.d)}</span></div>`;
      return (D.length?`<section class="card"><h2 class="sec">위임에 따라 처리한 일</h2><p class="small muted">넘긴 업무를 담당자가 위 기준대로 처리했습니다.</p><div class="list">${D.slice(0,10).map(it).join('')}</div></section>`:'')
        +(X.length?`<section class="card"><h2 class="sec">답하지 않아 기본안이 적용된 일</h2><p class="small muted">맡기지 않은 결정인데 응답 기한이 지나 기본안(굵게 쓴 선택)이 적용됐습니다. 같은 종류를 앞으로 맡길 수 있습니다.</p><div class="list">${X.slice(0,10).map(x=>`<div class="item"><span class="small"><b>${esc(x.t)}</b> · 기본안: <b>${esc(x.c)}</b>${x.r?` <span class="muted">${esc(String(x.r).slice(0,80))}</span>`:''}</span><span class="row" style="gap:4px"><span class="small muted auth-d">${dsh(x.d)}</span>${x.k&&EV_NAME[x.k]&&!evDelegOn(x.k)?`<button class="btn small" data-a="evGive" data-v="${x.k}">이 종류 앞으로 맡기기</button>`:''}</span></div>`).join('')}</div></section>`:'')||'<section class="card"><h2 class="sec">위임에 따라 처리한 일</h2><p class="small muted">기록 없음</p></section>'; })()}</div></div>`; }
/* 결정별 비서 기준(국사왕 11-18): 베테랑 멘토 제안은 자동 승낙·자동 판단·자동 거절·직접 결정 가운데 고른다 */
function evPolTxt(k){ const P=evPolOf(k); if(P)return (EV_POL[k].find(o=>o[0]===P)||[])[1]; return evDelegOn(k)?'자동 판단(일상 결정과 함께)':'직접 결정(일상 결정과 함께)'; }
function evPolView(){ if(G.unemp)return ''; const cur=evPolOf('vet')||(evDelegOn('vet')?'judge':'self');
  return `<section class="card"><h2 class="sec">결정별 비서 기준</h2><div class="list"><div class="item authi" style="flex-wrap:wrap;min-width:0"><div style="flex:1 1 220px"><b>${esc(EV_NAME.vet)} · 멘토 수당 5천만</b> <span class="pill ${cur!=='self'?'acc':''}">${esc(evPolTxt('vet'))}</span> ${hiI('베테랑이 젊은 선수들을 따로 챙기겠다는 제안(맡기면 멘토 수당 5천만 원)에 비서가 어떻게 답할지 정합니다.\n\n자동 승낙: 늘 수당을 주고 맡깁니다.\n자동 판단: 쓸 수 있는 돈이 수당보다 많고(긴축 아님) 24세 이하 선수가 있으면 맡깁니다. AI 구단과 같은 기준입니다.\n자동 거절: 늘 거절합니다.\n직접 결정: 일상 결정을 맡겨도 소식함에 결정으로 남깁니다.\n\n이 기준이 일상 결정 위임보다 우선하고, 일상 결정을 가져와도 유지됩니다. 효과는 직접 고를 때와 같습니다.')}</div><span class="row auth-b auth-pol" style="flex-wrap:wrap;min-width:0;flex:0 1 auto;max-width:100%;gap:4px" role="group" aria-label="멘토 제안 비서 기준">${EV_POL.vet.map(([v,l])=>`<button class="btn small${cur===v?' primary':''}" data-a="evPol" data-v="vet:${v}" aria-pressed="${cur===v}">${esc(l)}</button>`).join('')}</span></div></div></section>`; }
/* cafe 12-14: who answers reporters' interview requests (52_interviews ivMode). Same 3-button row as the mentor policy above */
function ivDelegView(){ if(G.unemp)return ''; const cur=ivMode(), L=IV_MODES.find(o=>o[0]===cur)[1];
  return `<section class="card"><h2 class="sec">기자 인터뷰</h2><div class="list"><div class="item authi" style="flex-wrap:wrap;min-width:0"><div style="flex:1 1 220px"><b>인터뷰 요청 답변</b> <span class="pill ${cur!=='self'?'acc':''}">${cur==='self'?'단장 직접':'홍보팀 담당 · '+esc(L)}</span> ${hiI('맡긴 인터뷰는 홍보팀이 팬 여론·언론 논조 손해가 가장 작은 무난한 답을 고르고, 진행을 멈추지 않습니다. 결과는 위임 기록과 기사 소식으로 남습니다. 중요한 것: 포스트시즌·미디어데이, 9월 순위 경쟁, 8연승·7연패 이상, 감독 선임·경질, FA 영입·이탈, 큰 트레이드, 트레이드 마감, 시즌 결산, 후속 질문.')}</div><span class="row auth-b auth-pol" style="flex-wrap:wrap;min-width:0;flex:0 1 auto;max-width:100%;gap:4px" role="group" aria-label="기자 인터뷰 답변">${IV_MODES.map(([v,l])=>`<button class="btn small${cur===v?' primary':''}" data-a="ivMode" data-v="${v}" aria-pressed="${cur===v}">${esc(l)}</button>`).join('')}</span></div></div></section>`; }
/* 희망 보직 면담 자동 처리의 면담 방식(국사왕 11-18) */
function stalkSel(){ const m=stalkMode(); return `<select data-a="stalkT" aria-label="자동 면담 방식" title="자동 면담 방식">${STALK_T.map(([v,l])=>`<option value="${v}"${m===v?' selected':''}>${esc(l)}</option>`).join('')}</select>`; }
/* 받은 트레이드 제안 세부 필터(구단주 요청): '유망한 제안만 보고'일 때 한 줄짜리 고르기 칸. 휴대폰에서는 줄바꿈 */
function troFView(){ const f=troF(); const sel=(k,L,lb)=>`<select data-a="troF" aria-label="${lb}" title="${lb}">${L.map(([v,l])=>`<option value="${esc(k+':'+JSON.stringify(v))}"${JSON.stringify(f[k])===JSON.stringify(v)?' selected':''}>${l}</option>`).join('')}</select>`;
  const prot=f.core&&f.pros?'both':f.core?'core':f.pros?'pros':'';
  return `<span class="trof" role="group" aria-label="올릴 제안 기준">${sel('bal',[[-3,'손해 3 이내'],[-1,'손해 1 이내'],[0,'공정 이상'],[2,'이득 2 이상']],'우리 평가 손익')}${sel('pos',[[false,'자리 상관없음'],[true,'필요한 자리만']],'받는 선수 자리')}`
    +`<select data-a="troF" aria-label="지킬 선수" title="지킬 선수">${[['','지킬 선수 없음'],['core','핵심 제외'],['pros','유망주 제외'],['both','핵심·유망주 제외']].map(([v,l])=>`<option value="prot:${v}"${prot===v?' selected':''}>${l}</option>`).join('')}</select>`
    +`${sel('sal',[[null,'연봉 제한 없음'],[0,'연봉 늘지 않게'],[300,'연봉 +3억까지'],[1000,'연봉 +10억까지']],'늘어나는 연봉')}${sel('dir',[['','기조 상관없음'],['win','윈나우'],['reb','리빌딩']],'구단 기조')}</span>`; }
/* 사용자 11-17: 위임 버튼은 결정 버튼 옆(같은 줄)에, 위임하면 무엇을 하는지 한 줄로 */
function handOffActs(m){ if(G.unemp||mailDone(m))return {b:'',d:''}; const L=mailDelegOpts(m); if(!L.length)return {b:'',d:''};
  return {b:L.map(o=>`<span class="ibm-act ibm-deleg"><button class="btn" data-a="${o.a}" data-v="${esc(String(o.v))}" title="${esc(o.d)}">${esc(o.l)}</button></span>`).join(''), d:`<p class="small muted keep ibm-deleg-d">${L.map(o=>esc(o.d)).join('<br>')}</p>`}; }
/* 맡긴 일 되돌리기(카페 야구화이팅 11-21: 잘못 누른 '비서가 처리하기'를 어디서 되돌리는지 몰라 1년 동안 감독 관계가 나빠짐).
   소식함의 처리된 소식과 스태프 › 감독 화면에서 바로 가져온다. 상태만 바꾸고 난수는 쓰지 않는다 */
function delegEvArea(k){ if(k==='mreq'||k==='mpick')return 'mgr'; if(k==='gmInv')return 'inv'; if(!EV_NAME[k])return null; return autoOn('ev')?'ev':'ev:'+k; }
function delegUndoOf(key){ if(!key)return null; if(key.startsWith('ev:')){ const k=key.slice(3); return !autoOn('ev')&&evDelegOn(k)?{a:'evTake',v:k,l:EV_NAME[k]}:null; } const a=AUTO_AREAS.find(x=>x[0]===key); return a&&autoOn(key)?{a:'takeBack',v:key,l:a[1]}:null; }
/* 비서가 맡아 처리한 결정 가운데 감독 관계를 낮춘 선택(선택지 설명에 '감독 관계 … 악화')을 최근 1년 기준으로 센다 */
function delegHurt(key){ const L=(G.evs||[]).filter(e=>e.done&&e.deleg&&!e.void&&G.day-(e.day??G.day)<=365&&delegEvArea(e.k)===key&&/감독 관계[^.]*악화/.test((e.opts[e.pick??e.def]||{}).fx||'')); if(!L.length)return '';
  return `최근 1년 비서가 답한 ${key==='mgr'?'감독 요청':'결정'} ${L.length}건이 감독 관계를 낮췄습니다(예: "${(L[L.length-1].opts[L[L.length-1].pick??L[L.length-1].def]||{}).l||''}"). 직접 답하면 관계를 챙길 수 있습니다.`; }
function delegList(){ if(!G||G.unemp)return []; const L=AUTO_AREAS.filter(([k])=>autoOn(k)).map(([k,l])=>({a:'takeBack',v:k,key:k,l,who:AUTO_WHO[k]||'비서'}));
  if(!autoOn('ev'))for(const k of Object.keys(EV_NAME))if(evDelegOn(k))L.push({a:'evTake',v:k,key:'ev:'+k,l:`${EV_NAME[k]}(일상 결정)`,who:'비서'});
  return L.map(x=>({...x,hurt:delegHurt(x.key)})); }
function delegStaffCard(){ const L=delegList(); if(!L.length)return '';
  return `<section class="card deleg-undo" id="delegUndo"><div class="row between"><h2 class="sec">비서에게 맡긴 일 ${L.length}개</h2><button class="lnk small" data-a="go" data-v="cfg:auth">설정 › 업무 권한</button></div><p class="small muted keep">잘못 맡겼다면 가져오기를 누르세요. 다음 건부터 단장이 직접 정합니다.</p><div class="list">${L.map(x=>`<div class="item authi"><div><b>${esc(x.l)}</b> <span class="pill acc">${esc(x.who)} 담당</span>${x.hurt?`<span class="small warn" style="display:block">${esc(x.hurt)}</span>`:''}</div><button class="btn small" data-a="${x.a}" data-v="${esc(x.v)}">가져오기</button></div>`).join('')}</div></section>`; }
/* 소식함: 맡긴 업무로 처리된 소식에 '직접 처리로 되돌리기' */
function delegUndoMail(m){ if(!m||!G||G.unemp)return null; if(m.kind==='결정'){ const e=(G.evs||[]).find(x=>x.mid===m.id); return e&&e.done&&e.deleg&&!e.void?delegUndoOf(delegEvArea(e.k)):null; }
  for(const k of (m.deleg||[])){ const u=delegUndoOf(k); if(u)return u; } return null; }
function delegUndoHTML(m){ const u=delegUndoMail(m); return u?`<p class="small muted keep ibm-undo">비서가 맡은 일(${esc(u.l)})로 처리했습니다. <button class="lnk" data-a="${u.a}" data-v="${esc(u.v)}">직접 처리로 되돌리기</button></p>`:''; }
Object.assign(A,{ ivMode(v){ const r=ivModeSet(v); if(!r)return; toast(r); save(); render(); }, handOff(v){ toast(handOff(v)); save(); render(); }, takeBack(v){ toast(takeBack(v)); save(); render(); },
  autoScope(v){ const i=String(v).indexOf(':'); toast(autoScopeToggle(String(v).slice(0,i),String(v).slice(i+1))||'고를 수 없는 범위입니다.'); save(); render(); }, /* 고교 후원 권역·교류 방문단 나라 자동 처리 켜고 끄기 */
  autoScopeGo(k){ if(k==='ovsb'){ UI.it=Object.assign(UI.it||{},{devv:'ovs'}); A.go('staff:dev'); return; } UI.it=Object.assign(UI.it||{},{scoutpg:k==='schg'?'map':'ovs'}); A.go('staff:scouts'); },
  invMode(){ G.auto=G.auto||{}; autoSet('inv',G.auto.inv==='yes'?true:'yes'); toast(G.auto.inv==='yes'?'이제 다른 단장의 식사·통화 초대에 비서가 응합니다.':'이제 다른 단장의 식사·통화 초대를 비서가 정중히 거절합니다.'); save(); render(); },
  troF(v){ const s=String(v), i=s.indexOf(':'), k=s.slice(0,i), x=s.slice(i+1); let r='';
    if(k==='prot'){ G.auto=G.auto||{}; G.auto.troF={...troF(),core:x==='core'||x==='both'}; r=troFSet('pros',x==='pros'||x==='both'); } /* 두 칸을 함께 바꾼 뒤 한 번만 다시 거른다 */ else { let val; try{ val=JSON.parse(x); }catch(e){ val=undefined; } r=troFSet(k,val); }
    toast(r?`부단장이 올릴 제안: ${r}`:'고를 수 없는 기준입니다.'); save(); render(); },
  evPol(v){ const [k,x]=String(v).split(':'); if(!EV_POL[k]||!EV_POL[k].some(o=>o[0]===x))return; G.evPol=G.evPol||{}; G.evPol[k]=x; let r=''; if(x!=='self'){ const e=(G.evs||[]).find(e=>e.k===k&&!e.done&&!evOwn(e)); if(e){ e.deleg=true; evPick(e.id,evAutoIdx(e),true); r=e.done&&!e.void?' 걸려 있던 제안도 이 기준으로 처리했습니다.':''; } }
    toast(`${EV_NAME[k]}: ${(EV_POL[k].find(o=>o[0]===x)||[])[1]}${x==='self'?'. 일상 결정을 맡겨도 소식함에 결정으로 남깁니다.':'으로 비서가 처리합니다.'}${r}`); save(); render(); },
  stalkT(v){ if(!STALK_T.some(o=>o[0]===v))return; G.auto=G.auto||{}; G.auto.stalkT=v; toast(`희망 보직 면담 자동 처리: ${STALK_T.find(o=>o[0]===v)[1]}${v==='auto'?'(감독 관계가 단장 관계보다 낮은 직원은 감독과 업무 조율)':''}. 효과는 직접 면담과 같습니다.`); save(); render(); },
  troMode(){ G.auto=G.auto||{}; autoSet('tro',G.auto.tro==='good'?true:'good'); /* 공통 처리: '모두 거절'로 바꾸면 이미 올라온 제안도 정리(검수 11-07) */ toast(G.auto.tro==='good'?'이제 부단장이 아래에서 고른 기준에 맞는 제안만 올리고 나머지는 거절합니다.':'이제 부단장이 받은 제안을 모두 거절합니다.'); save(); render(); },
  evHand(v){ toast(handOffEv(v)); save(); render(); }, evDeleg(v){ toast(evDeleg(v)); save(); render(); }, evHandAll(){ const n=evHandAll(G.mail.filter(m=>!m.read||ibMust(m)).filter(ibMust)); toast(n?`결정 ${n}건을 비서가 기본안으로 처리했습니다.`:'비서에게 넘길 결정이 없습니다.'); save(); render(); }, evTake(v){ G.deleg=G.deleg||{}; if(EV_LATE.has(v))G.deleg[v]=false; else delete G.deleg[v]; if(evPolOf(v))G.evPol[v]='self'; toast(`이제 ${EV_NAME[v]||'이 종류'} 결정은 단장이 직접 정합니다.`); save(); render(); }, evGive(v){ G.deleg=G.deleg||{}; G.deleg[v]=true; if(evPolOf(v)==='self')delete G.evPol[v]; toast(`이제 ${EV_NAME[v]||'이 종류'} 결정은 비서가 처리합니다.`); save(); render(); },
  foRec(v){ const F=UI.fo; const p=G.players[+v]; if(!F||!p)return; if(F.re){ const t=foReFloor(p), f=foReComfort(p), cap=p.foreign==='아시아'?asiaReCap(p):Infinity; const need=i=>Math.max(MIN_SAL,Math.ceil((t/f-i*FO_INC_W)/USD)*USD); /* 아시아쿼터 재계약 상한 안에서만 추천(검수 11-09b). 상한이 있으면 인센티브 없이 보장으로 주는 쪽이 값이 크다 */
    const R=foRecPick(F.i,i=>{ const g=need(i); return g+i<=cap?g:null; }); if(!R){ F.msg=`재계약 상한 ${usdT(cap)} 안에서는 합의할 수 있는 조건이 없습니다. 지금 조건을 그대로 둡니다.`; } else { F.i=R.i; F.g=R.g; F.msg='사인 가능한 최소 보장액으로 맞췄습니다.'; } renderSheet(); return; } /* 12-05b: no deal possible -> the terms stay as they were (it used to zero the incentive) */
    foSlotRun(p,()=>{ const me=foAppeal(p,G.user,{rel:!!F.rel}) /* 넣은 보류권 해제 조항도 반영(검수 11-09b) */, Rv=foRivals(p,false,Infinity), best=Rv[0]; const known=!!p.fneg||!best; const cap=foCap(p);
    /* 추천 조건은 실제 제안 판정과 같은 기준(경쟁 구단 조건 포함)으로 계산한다. 경쟁 조건을 아직 몰라도 에이전트 귀띔으로 맞춘다(플레이테스트 4 #12: 추천 조건이 거절됨) */
    const room=foRoom(p), tgt=Math.max(foFloor(p),best?best.v*1.01:0); /* no extra 0.5%: the recommendation is the real minimum the player accepts (Codex play review 12-02: 99만 recommended, 98만 signed) */ const need=i=>{ const g=foNeedG(p,i,tgt,me.f); return g!=null&&g+i<=room?g:null; }; const R=foRecPick(F.i,need); /* 12-05b playtest: no deal possible zeroed the incentive and left a worse offer; now the terms stay and the note says so */
    if(!R){ F.msg=(room<cap?`외국인 총액 한도에서 남은 몫(${usdT(room)}) 안에서는 사인할 만한 조건이 없습니다.`:'상한 안에서는 사인할 만한 조건이 없습니다.')+' 지금 조건을 그대로 둡니다.'; } else { F.i=R.i; F.g=R.g; F.msg=known?'사인 가능한 최소 보장액으로 맞췄습니다.':'에이전트 귀띔(경쟁 구단 조건 포함)으로 사인 가능한 보장액에 맞췄습니다.'; } }); renderSheet(); } }); /* 외국인 슬롯을 고른 아시아쿼터 후보는 일반 외국인 기준으로 추천(카페 11-21) */
