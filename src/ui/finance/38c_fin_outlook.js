/* 재정 > 재정 전망 (owner 12-08): 4월 말까지 월별 현금, 예산별 사용·예약·남음과 운영비 부서별, 3시즌 연봉 전망. 숫자는 모두 finOutlook()(19e)에서, 읽기만 한다 */
function finOutView(){ const O=finOutlook(); if(!O)return '<section class="card"><p class="small muted">구단을 맡고 있을 때 볼 수 있습니다.</p></section>';
  const m=v=>v<0?'-'+money(-v):money(v), sg=v=>(v>0?'+':v<0?'-':'')+money(Math.abs(v)), top=Math.max(1,Math.abs(O.cash),...O.months.map(x=>Math.abs(x.end)));
  const mo=O.months.map(x=>{ const ev=x.ev.filter(e=>!e.c), cd=x.ev.filter(e=>e.c), w=Math.round(Math.abs(x.end)/top*100);
    return `<div class="fo-m${ev.length?' ev':''}"><span>${x.y!==dobj(G.day).y?`${x.y%100}년 `:''}${x.m}월</span><i class="fo-bar"><u class="${x.end<0?'neg':''}" style="width:${w}%"></u></i><b class="num ${x.end<0?'bad':''}">${m(x.end)}</b><em>${ev.map(e=>`${esc(e.l)} <b class="${e.v>=0?'good':'bad'}">${sg(e.v)}</b>`).join(' · ')}${cd.map(e=>` <span class="muted">· ${esc(e.l)}${e.v?' '+sg(e.v):''}${e.tip?` <button type="button" class="hi-i" aria-label="조건 보기" data-tip="${esc(e.tip)}">i</button>`:''}</span>`).join('')}</em></div>`; }).join('');
  const S=O.closing, estimate=O.cash+S.v;
  const set=`<details class="fo-set fin-close"${O.set==null&&wide()?' open':''}>
    <summary>${sponSeason()}년 결산 후 예상 현금 <b class="num ${estimate<0?'bad':''}">${m(estimate)}</b></summary>
    <table class="sf-t"><tbody>
      <tr><td>지금 보유 현금</td><td class="num">${m(O.cash)}</td></tr>
      ${S.rows.map(([l,v])=>`<tr><td>${esc(l)}</td><td class="num ${v<0?'bad':'good'}">${sg(v)}</td></tr>`).join('')}
      <tr><th scope="row">결산 때 증감</th><td class="num"><b>${sg(S.v)}</b></td></tr>
    </tbody></table>${G.ps?.champ!=null&&G.last?.y!==G.year?finPlayoffEstimate(budget()):''}</details>`;
  const F=finOutSettlement(), settlement=F?`<p class="small fo-note">${F.y} 결산 · 수입 ${moneyY(F.income,F.y)} · 지출 ${moneyY(F.expense,F.y)} · 모기업 지원 ${moneyY(F.parent,F.y)} · 현금 ${F.before==null?'—':moneyY(F.before,F.y)} → ${F.after==null?'—':moneyY(F.after,F.y)} <button type="button" class="pill" aria-label="결산 설명 보기" data-tip="${esc('모기업은 지원 한도 안에서 올해 영업 적자를 메웁니다. 수입과 지원의 합이 지출과 같으면 현금 증감은 0원입니다. 기존 마이너스 현금은 별도의 부채 정리 지원으로 줄어듭니다. 독립구단은 모기업 지원 대신 투자사 증자를 받습니다. 공사비·대출 상환·배당·유보금 회수도 결산 전후 현금에 반영됩니다. 영입·운영 예산의 남은 금액은 현금 잔액과 다릅니다.')}">?</button></p>`:'';
  const cash=`<section class="card fo-cash"><h3>현금 전망 <em>${O.hy}년 4월 말까지</em></h3>
    <div class="fo-kpi"><div><span>지금 보유 현금</span><b class="num">${m(O.cash)}</b></div><div><span>4월 말 예상 현금</span><b class="num ${O.end<0?'bad':''}">${m(O.end)}</b></div><div><span>다음 결산</span><b>${O.set!=null?dmd(O.set)+' 예상':'4월 이후'}</b></div></div>
    ${settlement}<div class="fo-mo">${mo}</div>${set}
    <p class="small keep fo-note">연봉·운영비·입장 수입·${team(G.user).indie?'투자사 배당':'모기업 지원'}은 시즌 결산일에 반영됩니다. ${O.set==null?'1월에 예산이 바뀌어도 현금은 자동으로 늘지 않습니다.':'공사비와 대출처럼 즉시 주고받는 돈은 그날 현금에 반영됩니다.'}</p></section>`;
  const bud=O.bud?`<div class="b3">${finBudgetTable(O)}</div>`:
    '<p class="small muted">올해 예산이 아직 없습니다.</p>';
  const dt=O.dept&&O.dept.length?`<h3 class="fo-h">운영비 부서별 <em>${m(sum(O.dept.map(d=>d.v)))}</em></h3><table class="sf-t fo-t"><thead><tr><th>부서</th><th>쓴 돈</th><th>지출 예정</th><th>합계</th></tr></thead><tbody>${O.dept.map(d=>`<tr title="${esc(d.rows.map(([l,v])=>l+' '+m(v)).join(' · '))}"><td>${esc(d.l)}</td><td class="num">${m(d.sp)}</td><td class="num">${m(d.pl)}</td><td class="num"><b>${m(d.v)}</b></td></tr>`).join('')}</tbody></table>`:'';
  const pay=O.pay.length?finPayPreview(O.pay):'';
  return `<div class="fo panel-flow ws-own">${cash}<section class="card fo-bud"><h3>예산별 사용 현황</h3>${bud}${dt}</section><section class="card fo-pay"><h3>연봉 전망 <em>3시즌</em></h3>${pay}</section></div>`; }

/* Keep the former all-contract view on the same panel. It compares the
   full amount with the threshold, independent of the official top 40. */
const FIN_PAY_VIEW='fo-fin-outlook-pay';
function finPayPreference(){
  try{ return localStorage.getItem(FIN_PAY_VIEW)==='all'?'all':'cap'; }
  catch(e){ return UI.finPayFallback||'cap'; }
}
function finPayPreview(pay){
  const all=finPayPreference()==='all';
  const pick=(k,title)=>`<button type="button" data-a="finPayView" data-v="${k}" aria-pressed="${(k==='all')===all}" class="${(k==='all')===all?'on':''}">${title}</button>`;
  const rows=pay.map(r=>{
    const v=all?r.fix:r.counted, room=all?r.room:Math.floor(r.capRoom);
    return `<tr><td>${r.y}</td><td class="num">${moneyY(v,r.y)}</td><td class="num">${r.neg?r.neg+'명':'-'}</td><td class="num">${moneyY(r.cap,r.y)}</td><td class="num ${room<0?'bad':'good'}">${moneyY(room,r.y)}</td></tr><tr class="fo-pb"><td colspan="5"><i class="fo-bar"><u class="${v>r.cap?'neg':''}" style="width:${Math.min(100,Math.round(v/Math.max(1,r.cap)*100))}%"></u></i></td></tr>`;
  }).join('');
  const tip=all?'국내 선수의 계약 금액을 모두 더합니다. 상한과의 단순 차이는 실제 샐러리캡 여유와 다를 수 있습니다.':'첫해는 실제 상위 40명 산정액입니다. 이후는 확정 계약과 현재 예외 자격으로 계산하며 새 계약을 맺으면 달라집니다.';
  return `<div class="seg fin-pay-switch" role="group" aria-label="연봉 전망 기준">${pick('cap','상위 40명')}${pick('all','전체 연봉')}</div>
    <div class="ui-scroll"><table class="sf-t fo-t"><thead><tr><th>시즌</th><th>${all?'전체 연봉':'산정액'}</th><th>협상 대상</th><th>상한</th><th>${all?'단순 차이':'상한 여유'}</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="small keep">${tip} 미정인 해는 마지막 상한을 적용합니다.</p>
    <button class="btn small" type="button" data-a="itab" data-v="fin:fut">선수별 향후 연봉 보기</button>`;
}
