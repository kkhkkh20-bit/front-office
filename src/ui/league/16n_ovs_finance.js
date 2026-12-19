/* ---------- stage 5 (12-19): the overseas desk's 재정 tab in the domestic 재정 screen's structure ----------
   Sub-tabs named as at home (올해 예산 · 향후 연봉 · 한도·세금); one finance object (96 clubFin), whose numbers are the
   ones the desk's contract and trade checks use. Read-only. */
const OVFIN_BUDGET_HELP='선수 연봉 예산은 해마다 시즌 첫날 구단주가 정합니다. 지난 시즌 연봉 총액과 경쟁균형세를 더한 금액의 108%(구단주 목표가 포스트시즌 진출이면 112%)이고, 리그 최소 금액보다 적지 않습니다. 이미 맺은 계약은 예산을 넘어도 지켜지지만, 연봉 총액을 늘리는 새 계약·트레이드는 남은 예산 안에서만 할 수 있습니다.';
function ovgmFinancePanel(lg,c){
  const F=clubFin(lg,c);if(!F)return emptyState('구단 재정 자료를 준비 중입니다.');
  const it=inTabs('ovfin',[['bud','올해 예산'],['fut','향후 연봉'],['lim','한도·세금']]),$=ovgmDollars;
  const facts=rows=>`<table class="tbl fin-facts"><tbody>${rows.map(([l,v,cls])=>`<tr><th scope="row">${l}</th><td class="num${cls?' '+cls:''}"><b>${v}</b></td></tr>`).join('')}</tbody></table>`;
  if(it.cur==='fut'){
    const bars=`<table class="tbl fin-facts"><thead><tr><th>시즌</th><th class="num">계약 연봉</th><th class="num">계약 선수</th><th class="num">올해 예산 대비</th></tr></thead><tbody>${F.future.map(x=>`<tr><th scope="row">${x.y}</th><td class="num"><b>${$(x.amt)}</b></td><td class="num">${x.n}명</td><td class="num">${F.budget?Math.round(x.amt/F.budget*100):0}%</td></tr>`).join('')}</tbody></table>`;
    const tr=F.rows.slice(0,40).map(r=>`<tr><td class="stk">${esc(r.e.n)} <span class="small muted">${r.e.P?'투수':esc(r.e.ps||'')} · ${r.e.a}세</span></td>${r.v.map(v=>`<td class="num">${v!=null?$(v):'—'}</td>`).join('')}</tr>`).join('');
    return it.bar+csec('향후 연봉 '+hiI(`${F.future[0].y}~${F.future[4].y} 시즌 계약 연봉입니다. 계약이 남은 해만 표시하고, 다음 시즌 인상이 정해진 선수는 인상된 금액입니다. 올해 줄은 연봉 예산 계산과 같은 금액${F.abroad?`(해외 진출 계약 ${$(F.abroad)} 포함)`:''}입니다.`),`
      ${bars}<div class="tw"><table class="tbl"><thead><tr><th>선수</th>${F.future.map(x=>`<th class="num">${x.y}</th>`).join('')}</tr></thead><tbody>${tr}</tbody></table></div>`);
  }
  if(it.cur==='lim'){
    const R=F.rule,over=R?Math.max(0,F.pay-R.line):0;
    const tax=R?csec('경쟁균형세',`<p>연봉 총액이 기준을 넘으면 넘은 금액에 세금이 붙습니다. 연속으로 넘은 해가 많을수록 세율이 오릅니다. 올해 ${R.streak?R.streak+'년 연속 초과 뒤':'처음 초과하면'} 첫 구간 세율은 ${Math.round(R.rates[Math.min(R.streak,2)]*100)}%입니다.</p>
      ${facts([['기준',$(R.line)],['연봉 총액',$(F.pay)],['기준 초과',$(over),over?'warn':''],['올해 세금',$(F.tax)+(R.paid?' (정산 완료)':''),F.tax?'bad':'']])}
      <div class="tw"><table class="tbl"><thead><tr><th>구간</th><th class="num">첫 초과</th><th class="num">2년 연속</th><th class="num">3년 이상</th></tr></thead><tbody>
      <tr><td>기준 초과분</td>${R.rates.map(r=>`<td class="num">${Math.round(r*100)}%</td>`).join('')}</tr>
      <tr><td>초과 2,000만~4,000만 달러 구간 추가</td><td class="num">12%</td><td class="num">12%</td><td class="num">12%</td></tr>
      <tr><td>초과 4,000만~6,000만 달러 구간 추가</td><td class="num">42.5%</td><td class="num">45%</td><td class="num">45%</td></tr>
      <tr><td>초과 6,000만 달러 넘는 금액 추가</td><td class="num">60%</td><td class="num">60%</td><td class="num">60%</td></tr></tbody></table></div>`)
      :csec('경쟁균형세',`<p>${esc(lgName(lg))}에는 연봉 총액에 붙는 세금이 없습니다. 연봉 예산만 지키면 됩니다.</p>`);
    return it.bar+`<div class="club-profile-grid panel-flow">${tax}${csec('리그 규정',leagueRulesTable(lg)||'<p class="small muted">비교할 규정이 없습니다.</p>')}</div>`;
  }
  const S=F.staff,player=csec('선수 연봉 예산 '+hiI(OVFIN_BUDGET_HELP),facts([['연봉 예산',$(F.budget)],['계약 총액',$(F.pay)],...(F.rule?[['경쟁균형세',$(F.tax)]]:[]),...(F.reserved?[['계약 예약액',$(F.reserved)]]:[]),['남은 예산',$(F.left),F.left<0?'bad':'good']])
    +(F.left<0?'<p class="warn">예산을 초과했습니다. 연봉 총액을 늘리는 계약은 진행할 수 없습니다.</p>':''));
  const staff=(t,x)=>csec(t,facts([['예산',$(x.budget)],['연봉 총액',$(x.pay)],['지급한 위약금',$(x.fees)],['남은 예산',$(x.free),x.free<0?'bad':'good']]));
  const owner=csec('구단주 목표',facts([['목표',esc(F.owner.goalL)],...(F.owner.trust!=null?[['구단주 신뢰',F.owner.trust+'/100']]:[]),['예산 인상률',Math.round((F.owner.raise-1)*100)+'%'],['최소 연봉 예산',$(F.owner.base)]]));
  return it.bar+`<div class="club-profile-grid panel-flow">${player}${owner}${staff('지도자 인건비',S.coach)}${staff('부서 인건비',S.dept)}</div>`;
}
