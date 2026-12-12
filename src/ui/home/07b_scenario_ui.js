/* ===== 시나리오로 시작 (scenarios 12-12): picker on the new-game screen, home goal strip, owner screen section. Engine: 28c_scenarios.js ===== */
function scnPickView(){ ensureWorld(); const W=UI.world, P=W&&W.scnPick, prev=W&&(W.previewTake||W.preview)||[];
  const head=`<div class="gut"><div class="wrap" style="max-width:980px"><button class="lnk tsback" data-a="tsGo" data-v="mode">← 시작 방식</button><h2 class="ts-h">시나리오로 시작 · 과제를 고르세요</h2>
    <p class="small muted scn-lead">단장 취임과 같이 지난 시즌 한국시리즈 다음 날 시작합니다. 시나리오마다 맡을 구단과 출발 조건이 정해져 있고, 구단주가 기한 안에 이룰 목표를 줍니다. 다른 구단은 평소 규칙 그대로입니다.</p>`;
  if(UI.worldErr)return head+'<div class="note">리그를 만들지 못해 시나리오를 고를 수 없습니다. 시작 방식에서 단장 취임으로 시작하세요.</div></div></div>';
  if(!W||!P){ const pc=Math.max(1,Math.min(99,Math.round((UI.worldPct||0)*100))); return head+`<div class="worldload wl-run" role="status"><span class="spin"></span><div><p>리그를 만드는 중입니다 <b data-wpct="txt">${pc}%</b>. 다 만들면 시나리오별 구단이 정해집니다.</p><i class="wl-bar"><b data-wpct="bar" style="width:${pc}%"></b></i></div></div></div></div>`; }
  const card=id=>{ const D=SCN[id], k=P[id]; if(!k||!TEAM_DEF[k.tid])return `<div class="scn-c off"><em>${esc(D.tag)}</em><b>${esc(D.t)}</b><p class="small muted">이 리그에는 조건에 맞는 구단이 없습니다.</p></div>`;
    const x=prev.find(r=>r.tid===k.tid)||{}, goal=id==='star'?`첫 시즌 뒤 FA가 되는 ${k.name}(${k.pos}, ${k.age}세)을 붙잡고 2년 차 시즌 5위 안`:D.goal;
    return `<div class="scn-c" role="button" tabindex="0" data-a="scnPick" data-v="${id}"><div class="scn-h"><em>${esc(D.tag)}</em><b>${esc(D.t)}</b><span class="scn-n">${D.n}시즌</span></div>
      <div class="scn-t">${badge(k.tid,26)}<b>${esc(tfull(TEAM_DEF[k.tid]))}</b>${x.prev?`<span class="muted">지난 시즌 ${x.prev}위${k.tid===(W.win&&W.win.winS&&W.win.winS.ks[0])?' · 우승':''}</span>`:''}</div>
      <p class="scn-s">${esc(D.sum)}</p><div class="scn-g"><span class="scn-gk">목표</span>${esc(goal)}</div><button class="btn small primary" data-a="scnPick" data-v="${id}">이 과제로 시작</button></div>`; };
  return head+`<div class="scn-grid">${SCN_IDS.map(card).join('')}</div><p class="small muted">목표를 이루면 구단주 신뢰가 크게 오르고, 기한 안에 이루지 못하면 경질됩니다. 경질 뒤에는 평소처럼 야인으로 다른 구단 제의를 기다립니다.</p></div></div>`; }
/* home: one line above the cards (PC keeps the fixed grid; the strip takes the same 34px as the decision strip) */
function scnStrip(){ if(typeof scnOn!=='function'||!scnOn())return ''; const s=scnStatus(); if(!s)return ''; if(s.st!=='run'&&G.year>s.ry)return '';
  const st=s.st==='ok'?'<em class="ok">달성</em>':s.st==='fail'?'<em class="bad">실패</em>':`<em>${s.yr?`${s.yr}/${s.n}년 차`:'취임 겨울'}</em>`;
  return `<section class="hw-scn" aria-label="시나리오 목표"><h2>${esc(s.t)}</h2>${st}<span class="hw-scn-g" title="${esc(s.goal)}">${esc(s.goal)}</span><span class="hw-scn-p">${esc(s.now)}</span><span class="hw-scn-d">기한 ${s.dl}시즌</span><button class="lnk" data-a="go" data-v="club:owner">자세히 ›</button></section>`; }
/* the owner dashboard (ownerDash, FM shell): the same facts as a compact block at the top of the 구단주 목표 card */
function scnOwnerBlock(){ if(typeof scnOn!=='function'||!scnOn())return ''; const s=scnStatus(); if(!s)return '';
  const last=s.log[s.log.length-1];
  return `<div class="note scn-own"><b>시나리오 「${esc(s.t)}」</b> <span class="pill ${s.st==='ok'?'good':s.st==='fail'?'bad':''}">${s.st==='ok'?`${s.ry}시즌 달성`:s.st==='fail'?`${s.ry}시즌 실패`:s.yr?`${s.yr}/${s.n}년 차`:'취임 겨울'}</span><p class="small">${esc(s.goal)} · 기한 ${s.dl}시즌 결산</p><p class="small"><b>지금</b> ${esc(s.now||'-')}</p>${s.cond.length?`<p class="small muted">출발 조건: ${s.cond.map(esc).join(' · ')}</p>`:''}${last?`<p class="small muted">${last.y}시즌 결산: ${esc(last.txt||'')}</p>`:''}</div>`; }
function scnOwnerSec(){ if(typeof scnOn!=='function'||!scnOn())return ''; const s=scnStatus(); if(!s)return '';
  const log=s.log.map(x=>`<li><b>${x.y}시즌</b> ${x.rk?x.rk+'위 · ':''}${esc(x.txt||'')}</li>`).join('');
  return csec(`시나리오 「${esc(s.t)}」`,`<div class="row between"><div><b>${esc(s.goal)}</b><p class="small muted">기한 ${s.dl}시즌 결산까지 · ${s.st==='ok'?`${s.ry}시즌 달성`:s.st==='fail'?`${s.ry}시즌 실패`:s.yr?`${s.yr}/${s.n}년 차`:'첫 시즌 전 겨울'}</p></div><span class="pill ${s.st==='ok'?'good':s.st==='fail'?'bad':''}">${esc(s.now||'진행 중')}</span></div>
    ${s.cond.length?`<p class="small">출발 조건: ${s.cond.map(esc).join(' · ')}</p>`:''}${log?`<ol class="small scn-log">${log}</ol>`:''}<p class="small muted">목표는 시즌 결산 때 판정합니다. 이루면 구단주 신뢰가 크게 오르고, 기한 안에 이루지 못하면 경질됩니다.</p>`); }
