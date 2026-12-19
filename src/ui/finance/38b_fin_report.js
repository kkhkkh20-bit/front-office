/* ---------- 재정 보고서 · 대출 · 약정 지출 (owner 11-26, FM style) ----------
   Numbers come only from the engine (19b_fin_report: finBreak, merchMul, pcStrOf, loanTerms, loanDue, commitView). No new calculation here. */
const finSg=v=>`<span class="${v<0?'bad':v>0?'good':''}">${v>0?'+':''}${money(v)}</span>`;
function finPastFins(tid,n){
  const books=new Map();
  for(const h of [...(G.history||[]),G.last]){
    const f=h?.fins?.[tid];
    if(!Number.isFinite(h?.y)||!Array.isArray(f?.inc)||!Array.isArray(f?.exp))continue;
    const d=Number.isFinite(h.d)?h.d:-Infinity;
    if(!books.has(h.y)||d>=books.get(h.y).d)books.set(h.y,{y:h.y,f,d});
  }
  return [...books.values()].sort((a,b)=>b.y-a.y).slice(0,n);
}
function finRepView(){ const tid=G.user, b=budget(), B=finBreak(b.inc,b.exp), fy=sponSeason(), P=G.finPlan&&G.finPlan.tid===tid&&G.finPlan.fy===fy?G.finPlan:null, H=finPastFins(tid,2).map(x=>({y:x.y,f:x.f,B:finBreak(x.f.inc,x.f.exp)}));
  const cell=v=>v==null?'<td class="num muted">-</td>':`<td class="num">${money(v)}</td>`;
  const row=(c,side)=>{ const pl=P?P[side][c.k]??0:null, past=H.map(h=>(h.B[side].find(x=>x.k===c.k)||{v:0}).v); if(!c.v&&!pl&&!past.some(Boolean))return '';
    const d=pl==null?null:c.v-pl, good=d==null?0:side==='inc'?d:-d;
    return `<tr><td class="stk" title="${esc(c.rows.map(r=>r[0]+' '+money(r[1])).join(' · '))}">${esc(c.l)}${c.rows.length>1?` <span class="small muted">${c.rows.length}개 항목</span>`:''}</td><td class="num"><b>${money(c.v)}</b></td>${cell(pl)}<td class="num">${d==null?'-':`<span class="${good<0?'bad':good>0?'good':''}">${d>0?'+':''}${money(d)}</span>`}</td>${past.map(cell).join('')}</tr>`; };
  const tk=b.inc.find(x=>x[0]==='입장 수입'), sp=tk?finTicketSplit(tid,tk[1]):null;
  const sub=(l,v,pl,past)=>`<tr class="fr-sub"><td>${l}</td><td class="num"><b>${money(v)}</b></td>${cell(pl)}<td class="num">${pl==null?'-':finSg(v-pl)}</td>${past.map(cell).join('')}</tr>`;
  const head=`<tr><th>항목</th><th class="num">올해 예상</th><th class="num">확정 예산</th><th class="num">차이</th>${H.map(h=>`<th class="num">${h.y} 실제</th>`).join('')}</tr>`;
  const sumP=side=>P?sum(Object.values(P[side])):null, pastT=side=>H.map(h=>h.B[side==='inc'?'I':'E']);
  const tkRow=sp?`<tr class="fr-sp"><td class="small muted">└ 시즌권 ${Math.round(sp.share*100)}% · 일반 입장</td><td class="num small">${money(sp.season)} · ${money(sp.gate)}</td><td></td><td></td>${H.map(h=>{ const r=(h.f.inc.find(x=>x[0]==='입장 수입')||[0,0])[1], share=h.f.stShare;
    if(!Number.isFinite(share)||share<0||share>1)return '<td class="num small muted">구분 기록 없음</td>';
    const s=finTicketSplit(tid,r,share); return `<td class="num small muted">${money(s.season)} · ${money(s.gate)}</td>`; }).join('')}</tr>`:'';
  const inc=B.inc.map(c=>row(c,'inc')+(c.k==='tkt'?tkRow:'')).join(''), exp=B.exp.map(c=>row(c,'exp')).join('');
  const beforeParent=q=>q.I-q.E-(q.inc.find(x=>x.k==='par')?.v??0);
  const net=beforeParent(B), pNet=P?sumP('inc')-sumP('exp')-(P.inc.par??0):null;
  const tbl=`<div class="tw fr-tw"><table class="fr-t"><thead>${head}</thead><tbody><tr class="fr-h"><td colspan="${4+H.length}">수입</td></tr>${inc}${sub('수입 합계',B.I,sumP('inc'),pastT('inc'))}<tr class="fr-h"><td colspan="${4+H.length}">지출</td></tr>${exp}${sub('지출 합계',B.E,sumP('exp'),pastT('exp'))}${sub('수지(모기업 지원 전)',net,pNet,H.map(h=>beforeParent(h.B)))}</tbody></table></div>`;
  const note=`<p class="small muted">올해 예상은 ${dmd(finYearEnd())} 결산까지 연간 예상(재정 탭 '올해 예산'과 같은 장부)입니다. 확정 예산은 ${P?`${dsh(P.d)} 기록한 시즌 예산의 항목별 금액`:'시즌 예산이 확정되면 기록됩니다'}. 지난 시즌은 실제 결산입니다. 수입 합계에는 모기업 지원·출자가 들어가지만 지원 전 수지에서는 제외합니다. 항목에 마우스를 올리면 세부 내역이 보입니다.</p>`;
  const r=G.sea&&G.sea.rec&&G.sea.rec[tid], wp=r&&r.w+r.l>=10?r.w/(r.w+r.l):.5, M=merchMul(tid,{wp,...(G.ps&&G.ps.champ!=null?merchResOf(tid,G.ps):{})}), pc=pcStrOf(team(tid)), t=team(tid);
  const pct=v=>`${v>=0?'+':''}${Math.round(v*100)}%`;
  const drv=csec('수입원 분석',`<div class="fr-kv"><div><span>유니폼·상품 판매 배율</span><b>×${M.m.toFixed(2)}</b><em>스타 ${pct(M.star)} · 선수 인기 ${pct(M.pop||0)} · 팬 여론 ${pct(M.fan)} · 성적 ${pct(M.res)}</em></div>
    <div><span>스타 파워(상위 3명)</span><b>${Math.round(M.v||teamStar(tid).v)}</b><em>수상·대기록·WAR로 오릅니다</em></div>
    <div><span>시즌권 비중</span><b>${Math.round(finTicketShare(tid)*100)}%</b><em>팬 여론·인기·지난 성적</em></div>
    <div><span>팬 여론 · 인기</span><b>${Math.round((prOf(tid)||{fan:50}).fan)} · ${(t.pop||1).toFixed(2)}</b><em>관중·광고·상품·스폰서에 모두 영향</em></div></div>
    <p class="small muted">구단은 자체 수입으로 운영합니다. 수입을 키우는 길은 성적, 인기, 팬 증가입니다. 이기면 관중과 시즌권이 늘고, 스타가 생기면 유니폼·상품이 잘 팔리며, 팬 여론이 좋으면 광고·스폰서 조건이 좋아집니다.</p>`);
  const capNow=supportCap(t);
  const pcB=t.indie?csec('투자사',`<p class="small">독립구단은 모기업 지원이 없습니다. 적자는 보유 현금으로 메우고, 모자라면 은행 대출을 씁니다.</p>`):csec('모기업 재력',`<div class="fr-pc"><b class="fr-grade g${pc.g}">${pc.g}</b><div><p><b>${esc(pc.name||'모기업')}</b> · 재력 ${esc(pc.t)} (평가 ${pc.score})</p><p class="small">적자 보전 한도 배율 ×${pc.m.toFixed(2)}${pc.on?'':' · <span class="muted">게임을 진행하면 반영</span>'}${pc.ev?` · ${pc.ev.y}시즌 ${esc(pc.ev.t)} ×${pc.ev.m}`:''}</p><p class="small">올해 모기업 지원 한도(적자 보전 상한) <b>${money(capNow)}</b></p></div></div>
    <p class="small muted">적자는 구단주 지원 한도 안에서 모기업이 메웁니다. 한도는 재력 등급 × 구단주 신뢰로 정해지고, 모기업 사정(실적 악화·구조조정·투자 확대)이 생기면 그 시즌만 더 줄거나 늘어납니다. 재력이 약한 모기업은 크게 메워 주지 못합니다. 한도를 넘는 적자는 구단 현금이 줄고, 현금이 모자라면 대출을 써야 합니다. 모든 구단이 같은 규칙입니다.</p>`);
  const mo=finMonthly(tid), mx=Math.max(1,...mo.map(x=>x.tk+x.fb)), fixI=Math.round(sum(b.inc.filter(x=>!['tkt','stad','ps','xfer','par'].includes(finCatI(x[0]))).map(x=>x[1]))/12), fixE=Math.round(B.E/12);
  const moB=csec('월별 추이',mo.length?`<div class="tw"><table class="fr-t fr-mo"><thead><tr><th>월</th><th class="num">홈경기</th><th class="num">관중</th><th class="num">입장 수입</th><th class="num">매점 수입</th><th>경기일 수입</th><th class="num">월 수지(환산)</th></tr></thead><tbody>${mo.map(x=>`<tr><td>${x.m}월</td><td class="num">${x.n}</td><td class="num">${Math.round(x.att).toLocaleString('ko-KR')}</td><td class="num">${money(x.tk)}</td><td class="num">${money(x.fb)}</td><td><i class="fr-bar"><em style="width:${((x.tk+x.fb)/mx*100).toFixed(1)}%"></em></i></td><td class="num">${finSg(x.tk+x.fb+fixI-fixE)}</td></tr>`).join('')}</tbody></table></div><p class="small muted">입장·매점은 실제 경기 기록입니다. 월 수지(환산)는 여기에 중계·광고·상품·스폰서 같은 연간 수입의 1/12(${money(fixI)})을 더하고 연간 예상 지출의 1/12(${money(fixE)})을 뺀 값입니다.</p>`:'<p class="small muted">홈경기를 치르면 달마다 관중·입장 수입이 쌓입니다.</p>');
  const mq=b.inc.find(x=>x[0]==='유니폼·상품 판매'), mchB=mq?csec('유니폼 판매 순위',merchRankHtml(merchRank(tid,G.year,8,mq[1]),true)+`<p class="small muted">올해 유니폼·상품 판매 예상 ${money(mq[1])}을 선수별로 나눈 값입니다. 선수 인기(스타성)·올해 활약·출전 비중으로 나뉘며 구단 합계는 위 표와 같습니다.</p>`):'';
  return `<div class="fin-rep">${csec(`${fy} 재정 보고서`,tbl+note)}${fmCols(drv+mchB+pcB+moB)}</div>`; }
/* 유니폼 판매 순위 rows (19c merchRank): name, share or amount, change vs last season */
function merchRankHtml(L,est){ if(!L||!L.length)return '<p class="small muted">판매 기록이 없습니다.</p>';
  return `<ol class="mch-l">${L.map(r=>`<li><span class="mch-rk">${r.rk}</span><button class="lnk mch-nm" data-a="player" data-v="${esc(String(r.id))}"${G.players[r.id]?'':' disabled'}>${esc(r.nm)}</button><span class="mch-v num">${money(r.v)}${est?` <i>${Math.round((r.sh||0)*100)}%</i>`:''}</span><span class="mch-ch ${r.ch==null?'muted':r.ch>=0?'good':'bad'}">${r.ch==null?'신규':`${r.ch>=0?'+':''}${r.ch}%`}</span></li>`).join('')}</ol>`; }

function finLoanView(){ const tid=G.user, t=team(tid), L=loanList(tid), fy=sponSeason(), D=loanDue(tid,fy,finYearEnd()), rev=loanRevBase(tid), debt=loanDebt(tid), ratio=rev>0?Math.round(debt/rev*100):debt>0?null:0, ratioText=ratio==null?'자체 수입 없음':ratio+'%', pen=loanTrustPen(debt,rev);
  const disabled=(l,amt)=>{ const why=loanRepayWhy(tid,l,amt); return why?`disabled title="${esc(why)}"`:''; };
  const rows=L.map(l=>{ const d=D.rows.find(x=>x.id===l.id)||{int:0,rep:0}; return `<tr><td>${l.src==='parent'?'모기업':'은행'}</td><td class="num">${l.y}년 ${dsh(l.d)}</td><td class="num">${money(l.amt)}</td><td class="num"><b>${money(l.bal)}</b></td><td class="num">${(l.rate*100).toFixed(1)}%</td><td class="num">${l.y1}~${l.y1+l.n-1}</td><td class="num">${money(d.rep)}</td><td class="num">${money(d.int)}</td><td><div class="lr-act">${l.bal<=0?'<span class="small muted">상환 완료 · 이자는 결산 때</span>':''}${l.bal<=0?'':`<button class="btn small" data-a="loanPay" data-v="${l.id}:all" ${disabled(l,l.bal)}>전액 상환</button>${d.rep>0&&d.rep<l.bal?`<button class="btn small" data-a="loanPay" data-v="${l.id}:${d.rep}" ${disabled(l,d.rep)}>${money(d.rep)} 미리 상환</button>`:''}`}</div></td></tr>`; }).join('');
  const cur=csec('대출 현황',`<div class="bud-t"><div><span>대출 잔액</span><b class="${pen?'bad':''}">${money(debt)}</b></div><div><span>지난 시즌 자체 수입 대비</span><b>${ratioText}</b></div><div><span>다음 결산 원금 상환</span><b>${money(D.rep)}</b></div><div><span>다음 결산 이자(예상)</span><b>${money(D.int)}</b></div></div>
    ${L.length?`<div class="tw"><table class="fr-t"><thead><tr><th>출처</th><th class="num">빌린 날</th><th class="num">원금</th><th class="num">잔액</th><th class="num">금리</th><th class="num">상환 시즌</th><th class="num">다음 결산 원금</th><th class="num">이자</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`:'<p class="small muted">빌린 돈이 없습니다.</p>'}
    <p class="small ${pen?'warn':'muted'}">${pen?`${ratio==null?'지난 시즌 자체 수입은 없고 부채가 있어':`부채가 자체 수입의 ${ratio}%라`} 이대로면 결산 때 구단주 신뢰가 ${Math.abs(pen)} 떨어집니다. `:''}부채가 지난 시즌 자체 수입의 35%를 넘으면 결산 때 구단주 신뢰 -2, 60%를 넘으면 -4입니다. 다음 결산 때 갚을 원금은 다음 해 예산을 정할 때 미리 빠집니다.</p>`);
  if(!t.indie){
    const support=csec('모기업 지원',`<p>시즌 적자는 결산 때 모기업이 지원 한도 ${money(supportCap(t))} 안에서 보전합니다.</p><button class="btn small" data-a="go" data-v="club:owner">구단주 자금 요청 보기</button>`);
    return `<div class="fin-loan">${cur}${support}</div>`;
  }
  const F=UI.loanF={amt:3000,yrs:3,...UI.loanF,src:'bank'}, T=loanTerms(tid,'bank');
  const amts=[1000,3000,5000,10000].filter(a=>a<=T.room); const last=Math.floor(T.room/100)*100; if(last>=LOAN_MIN&&!amts.includes(last))amts.push(last); if(!amts.includes(F.amt))F.amt=amts.includes(3000)?3000:amts[0]||LOAN_MIN;
  const P=loanPreview(F.amt,T.rate,F.yrs), y1=P.first.y, inst=Math.round(F.amt/F.yrs);
  const form=csec('새 대출',`<p><b>은행 대출</b> · 연 ${(T.rate*100).toFixed(1)}% · 한도 ${money(T.limit)} · 남은 한도 ${money(T.room)}</p>
    ${T.ok?`<div class="lr-f"><span class="eyebrow">금액</span><div class="chips">${amts.map(a=>`<button data-a="loanSet" data-v="amt:${a}" class="${F.amt===a?'on':''}">${money(a)}</button>`).join('')}</div>
    <span class="eyebrow">상환 기간</span><div class="chips">${LOAN_YRS.map(y=>`<button data-a="loanSet" data-v="yrs:${y}" class="${F.yrs===y?'on':''}">${y}년</button>`).join('')}</div>
    <p class="small keep">${money(F.amt)}을(를) 연 ${(T.rate*100).toFixed(1)}%로 빌려 ${y1}~${y1+F.yrs-1}시즌 결산마다 원금 약 ${money(inst)}씩 갚습니다.<br>올해 이자(${P.fy}시즌 결산) 약 ${money(P.now.int)}${y1>P.fy?' · 이번 결산 원금 없음':''} · 첫 원금 상환 ${y1}시즌 결산 ${money(P.first.rep)}${y1>P.fy?` · ${y1}시즌 결산 이자 약 ${money(P.first.int)}`:''}</p>
    <button class="btn primary" data-a="loanGo">${money(F.amt)} 빌리기</button></div>`:`<p class="small warn">${esc(T.why)}</p>`}
    <p class="small muted">은행 한도는 지난 시즌 자체 수입의 25%입니다. 부채가 수입의 25%를 넘으면 금리가 1%p 오릅니다. 이자는 결산 때 지출로 잡히고, 원금은 결산 때 현금에서 나갑니다. 다른 구단도 같은 조건으로 빌립니다.</p>`);
  return `<div class="fin-loan">${cur}${form}</div>`; }

function finCmtView(){ const C=commitView(G.user), b=budget();
  const tb=`<div class="tw"><table class="fr-t cm-t"><thead><tr><th>약정</th>${C.Y.map((y,i)=>`<th class="num">${y}${i===0?' (이번 결산)':''}</th>`).join('')}</tr></thead><tbody>${C.rows.filter(r=>r[1].some(v=>v>0)).map(r=>`<tr><td>${esc(r[0])}</td>${r[1].map(v=>`<td class="num">${v?money(v):'<span class="muted">-</span>'}</td>`).join('')}</tr>`).join('')}<tr class="fr-sub"><td>합계</td>${C.tot.map(v=>`<td class="num"><b>${money(v)}</b></td>`).join('')}</tr></tbody></table></div>`;
  const mx=Math.max(1,...C.tot), bars=`<div class="pf-bars">${C.Y.map((y,i)=>`<div class="pf-bar"><span>${y}</span><p class="fx-bar"><i style="width:${Math.min(100,C.tot[i]/mx*100).toFixed(1)}%"></i></p><b class="num">${money(C.tot[i])}</b><em class="small muted">${i===0?`예상 수입 ${money(b.I)}`:''}</em></div>`).join('')}</div>`;
  return csec('약정 지출',`<p class="small muted">이미 약속해서 앞으로 시즌마다 나갈 돈입니다. 다년 계약 연봉(국내 선수는 FA·다년계약만 확정, 첫 시즌은 전원), 감독·코치 계약 기간 연봉, 결산 때 낼 FA 계약금, 트레이드 약정 현금, 신구장 분담금, 대출 원금·이자를 모았습니다. 해마다 협상하는 선수 연봉과 새 계약은 들어 있지 않습니다.</p>${bars}${tb}`); }
