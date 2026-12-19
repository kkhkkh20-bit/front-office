/* ===== 단장 구인 게시판 · 면접 창 (owner 12-16, engine 07b_gm_jobs) ===== */
function gmJobStatus(r){ const j=r.job||(r.app&&r.app.jid?(G.jobs||[]).find(x=>x.id===r.app.jid):null);
  if(j&&!j.done&&!j.hid&&(j.exp==null||G.day<j.exp)&&(j.who==null||j.who===legMeK())){ const ref=esc(j.id||j.tid); const no=`<button class="btn small" data-a="jobNo" data-v="${ref}">거절</button>`; /* QC 12-17: same decline path as the mail (A.jobNo -> jobAnswer) */
    return jobIvNeed(j)?`<button class="btn small primary" data-a="jobYes" data-v="${ref}">면접 보기</button> ${no}`:`<span class="pill good">${j.ivOk?'합격':'제의'}</span> <button class="btn small" data-a="jobYes" data-v="${ref}">수락 검토</button> ${no}`; }
  if(j)return `<span class="pill">${j.ivRes&&j.ivRes.res==='fail'?'면접 탈락':'제의 종료'}</span>`;
  const a=r.app; if(a)return !a.done?`<span class="pill">서류 심사 · ${dmd(a.resD)} 발표</span>`:`<span class="pill">${a.res==='fail'?'서류 탈락':'공모 종료'}</span>`;
  if(r.why)return `<span class="small muted">${esc(r.why)}</span>`;
  return `<button class="btn small primary" data-a="gmApply" data-v="${r.tid}">지원</button> <span class="small">서류 ${r.lv}${hq('명성, 최근 3시즌 성적, 그 구단과의 관계, 구단주 성향을 보고 서류를 봅니다. 실제 결과는 조금씩 다를 수 있습니다.','서류 가능성')}</span>`; }
/* deadline cell: application deadline for open postings (QC 12-17: the posting end looked like 3 days left after applications closed) */
function gmJobDue(r){ return `${dmd(r.until)}<div class="small muted">${r.dk==='apply'?'지원 마감':r.dk==='job'?'답변 기한':'공모 마감'}</div>`; }
function gmJobsCard(o){ o=o||{}; let B; try{ B=gmJobBoard(); }catch(e){ return ''; } /* o.only: postings only (야인 홈 shows crisis and wire in its own cards) */
  const rows=B.rows.length?`<div class="tw"><table class="tbl gmj-t"><thead><tr><th>구단</th><th>마감</th><th>상태</th></tr></thead><tbody>${B.rows.map(r=>`<tr><td>${badge(r.tid,14)} ${esc(tshort(r.tid))}${r.job&&!r.job.app?' <span class="pill">제의</span>':''}${(m=>m?` <span class="pill warn" title="${esc(m)}">조건 밖</span>`:'')(jobPrefMiss(r.tid,r.job&&r.job.terms?r.job.terms.sal:null))}<div class="small muted">지난 시즌 ${r.rk!=null?r.rk+'위':'-'} · ${esc(r.own)}</div></td><td>${gmJobDue(r)}</td><td>${gmJobStatus(r)}</td></tr>`).join('')}</tbody></table></div>`
    :'<p class="small muted">지금 단장을 뽑는 구단이 없습니다.</p>';
  let shaky=B.shaky.length?`<h3 class="sec">흔들리는 자리${hq('성적과 구단주 신뢰를 보고 도는 소문입니다. 실제 경질 여부와 다를 수 있습니다.','흔들리는 자리')}</h3><ul class="small gmj-l">${B.shaky.map(x=>`<li>${badge(x.tid,12)} ${esc(tshort(x.tid))} ${esc(x.name)} 단장 · ${x.lv} 흔들림</li>`).join('')}</ul>`:'';
  let news=B.wire.length?`<h3 class="sec">최근 단장 소식</h3><ul class="small gmj-l">${B.wire.map(w=>`<li><span class="muted">${dmd(w.d)}</span> ${esc(w.t)}</li>`).join('')}</ul>`:'';
  if(o.only){ shaky=''; news=''; }
  return `<section class="card gmj" id="gmJobs"><div class="row between"><h2 class="sec">${o.only?'빈 자리·공모':'단장 구인'}${hq('단장이 물러난 구단은 2~4주 동안 단장대행 체제로 새 단장을 찾습니다. 지원하면 3일 뒤 서류 결과가 오고, 통과하면 구단주 면접을 봅니다. 다른 구단 제의도 면접을 거칩니다. 현직 단장이 지원하면 소문이 나 구단주 신뢰가 조금 떨어질 수 있습니다.','단장 구인')}</h2></div>${rows}${shaky}${news}</section>`; }
/* 면접 창: 공용 결재 창(#cfm) 틀을 쓴다 */
function gmIvRender(){ return mvRun(gmIvRenderMv); }
function gmIvRenderMv(){ let el=document.getElementById('cfm'); if(!el){ el=document.createElement('div'); el.id='cfm'; document.body.appendChild(el); }
  const S=UI.gmIv; if(!S||UI.cfm){ if(!UI.cfm){ const was=!!el.querySelector('[role="dialog"]'); el.innerHTML=''; if(was)cfmFocusBack(); } return; }
  const j=(G.jobs||[]).find(x=>x.id===S.id); if(!j){ UI.gmIv=null; el.innerHTML=''; return; } const fin=cfmFocusIn(el), t=team(j.tid), B=bossPeek(j.tid), own=t.owner||'win';
  const who=`${esc(B?.own?.name||'구단주')} 구단주 · ${esc(GMOWN[own]||'')}${hq(OWNTRAIT[own]||'','구단주 성향')}`;
  let body;
  if(S.res){ const R=S.res; body=R.err?`<p class="cfm-x">${esc(R.err)}</p>`:R.res==='fail'?'<p>구단주와 생각이 달랐습니다. 이번에는 함께하지 못합니다.</p>':`<p>합격입니다. ${R.res==='low'?'조건을 조금 낮춰':'처음 조건 그대로'} 단장직을 맡기겠다고 합니다.</p><p class="small">연봉 ${money(j.terms.sal)}, ${j.terms.yrs}년${j.terms.low?` (처음 ${money(j.terms.low)})`:''}</p>${(x=>x?`<p class="small">${esc(x)} ${hq(MYC_PRO_HELP,'일할 지급')}</p>`:'')(myCProText(j.terms.sal))}`; /* owner 12-18 */
    body+=`<div class="cfm-b">${!R.err&&R.res!=='fail'?`<button class="btn" data-a="gmIvX">나중에</button><button class="btn primary" data-a="gmIvAccept" data-v="${esc(j.id)}">수락 검토</button>`:'<button class="btn primary" data-a="gmIvX">닫기</button>'}</div>`; }
  else { const Q=gmIvQs(j), A=S.ans||[];
    body=`<p class="small muted">질문 ${Q.length}개 · 답은 한 번만 냅니다. 면접 기한 ${dmd(j.exp-1)}</p>${Q.map((k,i)=>`<fieldset class="gmiv-q"><legend>${i+1}. ${esc(GMIVQ[k].q)}</legend><div class="seg">${GMIVQ[k].o.map(([v,l])=>`<button type="button" class="${A[i]===v?'on':''}" aria-pressed="${A[i]===v}" data-a="gmIvPick" data-v="${i}:${v}">${esc(l)}</button>`).join('')}</div></fieldset>`).join('')}
      <div class="cfm-b"><button class="btn" data-a="gmIvX">나중에</button><button class="btn primary" data-a="gmIvGo"${Q.every((k,i)=>A[i])?'':' disabled'}>답변 마치기</button></div>`; }
  el.innerHTML=`<div class="cfm-w" data-a="gmIvX"><div class="cfm gmiv" role="dialog" aria-modal="true" aria-labelledby="gmiv-t" tabindex="-1" data-stop="1"><div class="cfm-h"><span>${esc(tfull(t))} 면접</span><span>${dsh(G.day)}</span></div><h3 id="gmiv-t">${who}</h3>${body}</div></div>`;
  try{ josaFix(el); }catch(e){} fin(); }
A.gmApply=function(v){ const r=gmApply(+v); if(r)toast(r); save(); render(); };
A.gmIvPick=function(v){ const S=UI.gmIv; if(!S||S.res)return; const [i,k]=String(v).split(':'); (S.ans=S.ans||[])[+i]=k; gmIvRender(); };
A.gmIvGo=function(){ const S=UI.gmIv; if(!S||S.res)return; S.res=gmIv(S.id,S.ans||[]); save(); render(); gmIvRender(); };
A.gmIvX=function(v,el,e){ if(e&&e.target&&e.target.closest&&e.target.closest('[data-stop]')&&!(el&&el.matches&&el.matches('button')))return; UI.gmIv=null; gmIvRender(); render(); };
A.gmIvAccept=function(v){ UI.gmIv=null; gmIvRender(); A.jobYes(v); };
