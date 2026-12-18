/* ===== Contract window (12-12, owner 11-29 FM screenshot): one 3-column window for every contract =====
   Left: player/agent statements, interest bar, role outlook in our squad (same-position competitors, projected playing time).
   Middle: terms (each contract keeps its own negotiation engine: ngtRows for FA/extension/salary/return,
   foPanel/foRePanel for foreign, the fixed slot contract for rookies).
   Right: promises (role, playing time, start timing, preferred position ...). FA/extension promises are valued by the
   player (pmVal, 61_contract_terms); foreign/rookie promises are commitments only (G.ctwPend, 61b). */
function ctwInterest(k,p,N){ let v=null, why='';
  if(k==='fa'){ const fn=G.fa&&G.fa.neg?G.fa.neg[p.id]:null; v=fn?fn.mood:faMood0(p); why='협상 분위기'; }
  else { let ag=null; try{ ag=hasAgent(p)?agentOf(p):null; }catch(e){} const rel=ag?agRel(ag):50; v=Math.round(clamp((p.mor??60)*.6+rel*.4,0,100)); why=ag?'선수 기분 · 에이전트 친분':'선수 기분'; }
  const c=v>=60?'good':v>=35?'warn':'bad'; const l=v>=75?'매우 높음':v>=60?'높음':v>=45?'보통':v>=30?'낮음':'매우 낮음';
  return `<div class="ctw-int ${c}"><div class="row between"><b>관심도</b><span class="num">${v} · ${l}</span></div><span class="gauge"><i style="width:${clamp(v,0,100)}%;background:var(--${c})"></i></span><em class="small muted">${why} 기준</em></div>`; }
/* value as our scouts show it (never the hidden true value of another club's player) */
function ctwSeen(q){ try{ const cv=curView(q,scoutReport(q)); return cv.v!=null?cv.v:ovr(q); }catch(e){ return ovr(q); } }
function ctwRoleHtml(p){ if(G.unemp)return ''; const o=ctwRole(p,G.user,ctwSeen); if(!o)return '';
  const head=o.kind==='B'?`${PM_POSL[p.pos]||p.pos} 경쟁`:o.kind==='SP'?'선발 경쟁':'불펜 경쟁';
  const L=o.list.map(e=>{ const q=G.players[e.id]; return q?`<li><span>${esc(q.name)} <i class="muted">${q.age}세</i></span><b class="num">${e.v}</b></li>`:''; }).join('');
  return `<section class="ctw-role"><div class="row between"><b>우리 팀 예상 역할</b><span class="pill ${o.lv>=2?'good':o.lv===1?'':'warn'}">${esc(o.role)}</span></div>
    <p class="small">${head} ${o.n}명 중 ${o.rank+1}위 · 예상 출전 <b>${esc(o.pt)}</b></p>${L?`<ul class="ctw-comp">${L}</ul>`:'<p class="small muted">같은 자리 경쟁자가 없습니다.</p>'}
    <p class="small muted">우리 스카우트가 보는 능력 기준 · 부상·군 복무 선수는 뺐습니다.</p></section>`; }
function ctwHeadInfo(k,p,N){ return ctwInterest(k,p,N)+ctwRoleHtml(p); }
/* new promise rows (start timing, preferred position); act = action name that receives "pm.st:=open" style values */
function ctwPmMore(p,P,V,act,sy){ const stK=Object.keys(PM_ST).filter(k=>!pmStPast(k,sy??ctSeason())); /* QC 12-18: a deadline already passed is not offered */ const pc=v=>V?`<span class="pill ${v>0?'good':''}">가치 +${(Math.round(v*1000)/10).toFixed(1).replace(/\.0$/,'')}%</span>`:'<span class="pill">약속만</span>';
  const btn=(f,v,l,on)=>`<button data-a="${act}" data-v="${f}:=${v}" class="${on?'on':''}">${l}</button>`;
  const row=(l,sub,seg,dem)=>`<div class="ngr"><div class="ngl">${hqLab(l,sub)}</div><div class="ngc seg">${seg}</div><div class="ngd">${dem}</div></div>`;
  const R=[row('시작 시점','개막일 또는 5월 1일에 1군 등록으로 확인 · 그때 다쳤거나 군 복무면 따지지 않습니다'+(stK.length<2?' · 이미 지난 마감은 고를 수 없습니다':''),btn('pm.st','','없음',!P.st)+stK.map(k=>btn('pm.st',k,PM_ST[k],P.st===k)).join(''),pc(V&&P.st?(V.st||[])[P.st==='open'?0:1]||0:0))];
  const O=pmPosOpts(p); if(O.length)R.push(row('선호 포지션',`1군 선발 출전의 절반 이상을 그 자리에서 · 선발 ${PM_POS_MIN}경기 미만이면 따지지 않습니다`,btn('pm.pos','','없음',!P.pos)+O.map(k=>btn('pm.pos',k,PM_POSL[k]+(k===p.pos?'(선호)':''),P.pos===k)).join(''),pc(V&&P.pos&&P.pos===V.posK?V.pos||0:0)));
  return R.join(''); }
function ctwPmSet(P,p,k,raw,sy){ if(k==='st'){ if(PM_ST[raw]&&!pmStPast(raw,sy??ctSeason()))P.st=raw; else delete P.st; return true; } if(k==='pos'){ if(pmPosOpts(p).includes(raw))P.pos=raw; else delete P.pos; return true; } return false; }
/* right column of the negotiation table */
function ctwRight(N,D){ const T=N.T; if(ngtSim(N))return `<h3 class="ctw-h">약속</h3><div class="note small">${N.k==='sal'?'연봉 협상은 1년 연봉만 정합니다. 역할·출전 약속은 다년계약이나 FA 계약에서 할 수 있습니다.':'해외 복귀 계약은 연봉만 정합니다.'}</div>`;
  return `<h3 class="ctw-h">약속${pmCount(T)?` <span class="pill good">${pmCount(T)}</span>`:''}</h3><div class="ng-rows">${ngtPromRows(N,D)}</div>`; }
/* ---------- the same window for foreign signing / foreign re-signing / rookie contract ---------- */
function ctwWinState(W,p){ if(!W.pm){ const X=G.ctwPend&&G.ctwPend[p.id]; W.pm=X&&X.k===W.k?{...X.pm}:{}; } return W.pm; }
function ctwWinRight(W,p){ const live=W.k==='roo'?p.team===G.user&&p.joinY>G.year:W.k==='fm'?p.team==null:!!(G.contract&&!G.contract.done&&G.contract.foreignEnd.includes(p.id));
  if(!live)return `<h3 class="ctw-h">약속</h3><div class="note small">이 계약은 정리됐습니다.${p.cprom&&p.cprom.tid===G.user?` 진행 중인 약속: ${esc(p.cprom.L.map(x=>cpromLab(p,x)).join(', '))}`:''}</div>`;
  const P=ctwWinState(W,p); const K=PM_PT[pmKind(p)], c=pmPtC(p,P.ptc); const btn=(f,v,l,on)=>`<button data-a="ctwSet" data-v="${f}:=${v}" class="${on?'on':''}">${l}</button>`;
  const pt=`<div class="ngr"><div class="ngl"><b>출전량</b><i>시즌 끝에 1군 기록으로 확인 · 부상으로 빠진 만큼 기준을 낮춥니다</i></div><div class="ngc seg">${[0,1,2].map(i=>btn('pm.pt',i,i?pmPtTxt(c,K[c][i-1]):'없음',(P.pt||0)===i)).join('')}</div><div class="ngd"><span class="pill">약속만</span></div></div>`;
  const pend=G.ctwPend&&G.ctwPend[p.id];
  return `<h3 class="ctw-h">약속</h3><div class="ng-rows">${pt}${ctwPmMore(p,P,null,'ctwSet',pmStartY(W.k,p))}</div>
    <p class="small muted ng-pmn">${W.k==='roo'?'신인 계약은 지명 순번으로 정해져 약속이 계약금을 바꾸지 않습니다.':'외국인 계약의 수락 판정은 그대로이고, 약속은 판정에 들어가지 않습니다.'} 계약이 이뤄진 날부터 약속이 시작되고 시즌 중에 확인합니다. 지키면 선수 기분이 오르고, 어기면 기분·에이전트 친분이 떨어지며 다음 협상에서 기억합니다.</p>
    ${pend?`<p class="small good">계약이 이뤄지면 시작할 약속: ${esc(ctwPmTxt(pend.pm,p))}</p>`:''}`; }
function rookieTermsHtml(p){ const d=p.draft||{}; return `<section class="ng-mid"><h3 class="ctw-h">조건</h3><div class="ng-sum ctw-roo">
  <div><i>지명</i><b>${d.y||G.year} ${d.terr?'1차 지명':`${d.rd||'-'}라운드 ${d.no||''}순위`}</b></div>
  <div><i>계약금</i><b class="num">${money(d.bonus||0)}</b><em>지명 순번에 따라 정해진 금액</em></div>
  <div><i>연봉</i><b class="num">${money(p.sal)}</b><em>${p.joinY}시즌부터 · 최저 연봉</em></div>
  <div><i>합류</i><b>${p.joinY}시즌 개막</b><em>${esc(p.college?'대졸':'고졸')} 신인</em></div></div>
  <div class="note small">신인 계약은 규약대로 정해져 협상하지 않습니다. 오른쪽에서 약속만 정할 수 있습니다.</div></section>`; }
Object.assign(A,{ ctwSet(v){ const W=UI.negWin; if(!W)return; const p=G.players[W.id]; if(!p)return; const P=ctwWinState(W,p); const [f,x]=String(v).split(':='); const k=f.slice(3);
    if(k==='pt')P.pt=clamp(Math.round(+x)||0,0,2); else if(k==='ptc')P.ptc=pmPtC(p,x); else ctwPmSet(P,p,k,x,pmStartY(W.k,p)); P.ptc=pmPtC(p,P.ptc);
    ctwPendSet(p.id,W.k,P); save(); renderSheet(); } });
