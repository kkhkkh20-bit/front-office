
/* The expandable ledger uses the same rows as the monthly outlook and
   the contract review.
   Spent and reserved are mutually exclusive, including an open FA award. */
function finBudgetTable({bud}){
  const t=team(G.user);
  const row=({k,l,u,r,left,a})=>{
    const desc=k==='s'?'국내 연봉을 뺀 한도 · 계약금·보상금·이적료':k==='o'?'직원·캠프·시설 유지':'상위 40명 · 계약금 연간 몫 포함';
    const spent=k==='o'?'쓴 돈':k==='p'?'산정액':'사용·확정';
    const held=k==='o'?'남은 고정비':k==='p'?'제안 중':'제안·보상';
    const remain=left<0?money(-left)+' 부족':money(left);
    const percent=clamp(left/Math.max(1,a)*100,0,100);
    const cell=(label,v,key)=>`<td class="num fin-part" data-part="${key}"><span>${label}</span><b>${v}</b></td>`;
    return `<tr data-budget="${k}">
      <th scope="row">${l}<span>${desc}</span></th>
      <td class="num fin-free ${left<0?'bad':left>0?'good':''}"><b>${remain}</b><i aria-hidden="true"><u style="width:${percent.toFixed(2)}%"></u></i></td>
      ${cell(spent,money(u),'used') + cell(held,k==='p'&&!r?'–':money(r),'held') + cell('총예산',money(a),'total')}
    </tr>${k==='o'&&t.indie?finIndieOpsNote(t,{left}):''}`;
  };
  return `<table class="b3t fin-balances" aria-label="올해 예산별 사용액과 남은 예산"><thead>
    <tr><th scope="col">사용처</th><th scope="col">${t.indie?'남은 예산':'더 쓸 수 있는 예산'}</th><th scope="col">사용·확정</th><th scope="col">지출 예정</th><th scope="col">총예산</th></tr>
    </thead><tbody>${['s','o','p'].map(k=>row(bud.find(x=>x.k===k))).join('')}</tbody></table>`;
}
function finRevenueText(p){
  if(!p)return '';
  return `입장료·구장·중계권·광고·상품·스폰서 수입은 편성 때 ${money(p.base)}, 현재 예상 ${money(p.estimate)}입니다. 늘어난 예상 수입을 최대 ${money(p.limit)}(편성 때의 ${Math.round(B3_FORECAST_SHARE*100)}%)까지 미리 씁니다. 실제 수입이 적으면 결산 때 적자가 날 수 있습니다.`;
}
function finOpsBreakdown(usage){
  const o=usage.bud.find(x=>x.k==='o');
  const rev=b3Revenue(G.user,b3Of(G.user));
  const lines=[...usage.parts].sort((a,b)=>b.sp-a.sp||b.pl-a.pl);
  const row=(l,u,r)=>`<tr><th scope="row">${esc(l)}</th><td>${money(u)}</td><td>${money(r)}</td><td>${money(u+r)}</td></tr>`;
  const result=o.left>=0?`<b>${money(o.left)}</b>${team(G.user).indie?' 남습니다.':' 더 쓸 수 있습니다.'}`:`<b class="bad">${money(-o.left)}</b> 부족합니다.`;
  return `<p class="fin-ops-total">연간 운영 예산 ${money(o.a)}에서 올해 지출 ${money(o.u+o.r)}을 빼면 ${result}</p>
    ${rev?`<p class="fin-caption fin-revenue"><b>예상 수입 중 운영비에 추가 반영한 금액 ${money(rev.credit)}</b> · ${finRevenueText(rev)}</p>`:''}
    <p class="fin-caption">올해 지출은 이미 쓴 ${money(o.u)}과 앞으로 나갈 ${money(o.r)}입니다. 직원 급여·시설 유지비·마케팅비가 포함됩니다. 신구장 분담금과 대출 이자는 따로 결산합니다.</p>
    <table class="tbl fin-op-lines" aria-label="항목별 운영비 사용액과 예정액">
      <thead><tr><th scope="col">항목</th><th scope="col">쓴 돈</th><th scope="col">지출 예정</th><th scope="col">합계</th></tr></thead>
      <tbody>${lines.map(x=>row(x.l,x.sp,x.pl)).join('')}</tbody>
      <tfoot>${row('전체',o.u,o.r)}</tfoot>
    </table>`;
}
/* The header shows what the GM can pay without taking money from the
   adjacent signing allowance. A negative annual balance stays visible. */
function finOpsAccess(t,left){
  const available=t.indie?Math.max(0,Math.floor(opsFunds(t.id))):Math.max(0,left);
  return {available,own:Math.min(left,available),limited:available<left,
    fromSign:available>0?Math.max(0,available-left):0};
}
function finIndieOpsNote(t,o){
  const {available,limited,fromSign}=finOpsAccess(t,o.left);
  const cash=Math.round(t.cash||0);
  const label=fromSign>0?'영입 예산을 옮기면 최대':'지금 쓸 수 있는 운영비';
  const credit=b3Revenue(t.id,t.b3)?.credit||0;
  const note=fromSign>0?`운영비가 모자라면 영입 예산에서 최대 ${money(fromSign)}을 자동으로 옮깁니다.${o.left<0?` 이 중 ${money(-o.left)}은 이미 초과한 운영비를 메웁니다.`:''} 옮긴 만큼 영입 잔액도 줄어듭니다.`:
    credit?'지급 약정과 유보금을 뺀 현금에 올해 쓸 수 있는 추가 예상 수입을 반영했습니다.':
    limited&&cash>available?`보유 현금 ${money(cash)} 중 ${money(cash-available)}은 지급 약정과 유보금으로 남겨 둡니다.`:
    limited?'약정액과 유보금을 뺀 보유 현금까지만 결제할 수 있습니다.':
    '약정액과 유보금을 뺀 현금 안에서 운영비를 씁니다.';
  return `<tr class="fin-indie-row"><td colspan="5">
    <div class="fin-indie-ops"><div>독립구단 · ${label} <b class="${limited?'warn':''}">${money(available)}</b></div>
      <span>${note}</span></div>
  </td></tr>`;
}
/* A financial limit is not permission to register another player.
   Read the external quota without repairing an older save on a view. */
function finFaRestriction(tid,external=true){
  const F=G.fa;
  if(!F||F.closed||!Array.isArray(F.pool))return '';
  const cap=faCapLimit(F);
  if(external&&faOutN(tid)>=cap)return `이번 시장의 외부 FA ${cap}명 한도를 다 썼습니다.`;
  if(faRosterFull(tid))return '영입하려면 선수단에 자리를 먼저 비워야 합니다.';
  if(G.day<F.openDay)return `${dmd(F.openDay)}부터 FA 협상을 시작할 수 있습니다.`;
  return '';
}
// A year can already be open for signings before its December cap vote.
function finCapPending(y){return y>2028&&y>G.year&&!G.capY?.[y];}
function finCapPendingNote(y){
  return finCapPending(y)?`${y}년 상한 확정 전이라 전년 상한으로 계산합니다.`:'';
}
// The committee uses the unrounded ratio. A club at 89.99% must not
// appear to qualify, and a small overrun must not look like an exact fit.
function finCapUsage(pay,cap){
  const pct=cmtPct(pay/cap);
  return pay>cap&&pct==='100%'?'&gt;100%':pct;
}
function finBudgetExample(t,r){
  const L=finOfferLimits(t.id,r.fy,r), max=finAnnualLimit(L);
  const restriction=finFaRestriction(t.id);
  const guide=L.sign<minSalOf(r.fy)?'이적자금 부족':L.current.base>L.current.cap?'이미 상한을 넘었습니다.':L.review.base>L.limit?'연봉 예산을 먼저 조정하세요.':'최저 연봉만큼의 여유가 없습니다.';
  const extra=moneyRealOn()&&max>=minSalOf(r.fy)?` · 실제 입력 ${money0(max)}`:'';
  // A franchise discount can leave half a million in the ledger. Offers are whole millions.
  const room=Math.floor(L.current.cap-L.current.base), replaced=Math.floor(L.current.room)-room;
  const why=max<minSalOf(r.fy)?'':max===L.sign?'남은 이적자금이 먼저 소진됩니다. ':max<Math.floor(L.current.room)?'연봉 예산이 먼저 찹니다. ':
    replaced>0?`기존 40위 산정액 ${money(replaced)}이 빠져 상한 여유 ${money(room)}보다 큽니다. `:'';
  return `<div class="fin-allow fin-salary" data-fund="p" data-hgrp><div>이 중 국내 FA 1명 연봉 ${hiI((why||'')+'위 이적자금 안에서 제시할 수 있는 연봉입니다. 계약금과 보상금도 이적자금에서 냅니다. 상위 40명 연봉을 산정할 때는 계약금을 계약 기간으로 나눠 더합니다.')}
      <small>계약금·보상금 0원 · 상한 준수${extra}</small>
      ${L.bids.length?`<small>진행 중인 FA 제안 ${L.bids.length}건 반영</small>`:''}
      ${finCapPending(r.fy)?`<small>${finCapPendingNote(r.fy)}</small>`:''}
    </div><span class="fin-ceiling">${max>=minSalOf(r.fy)?`<b>${money(max)}</b>까지`:guide}</span>
    ${restriction?`<small class="warn fin-restriction">${restriction}</small>`:''}
  </div>`;
}

/* Two GM decisions up front. The allocation table is still available
   in the ledger. The salary illustration never adds to signing funds. */
function finSpendView(t,r,usage){
  const s=usage.bud.find(x=>x.k==='s'),o=usage.bud.find(x=>x.k==='o');
  const op=finOpsAccess(t,o.left),work=finBuildRoom(t.id),cash=Math.round(t.cash||0);
  const raw=ownerCapitalLeft(t.id),limited=work.approved!=null&&work.approved<work.funds;
  const amount=v=>v<0?`<strong class="bad">${money(-v)} 부족</strong>`:`<strong class="${v?'good':''}">${money(v)}</strong>`;
  const wages=payYear(t.id,r.fy);
  const signNote=`국내 연봉 ${money(wages)}${s.r>0?` · 제안·보상금 ${money(s.r)}`:''} 차감`;
  const explanation=`${r.fy}시즌 국내 연봉은 미리 뺐습니다. 재계약은 달라진 금액만 반영합니다. 새 FA는 첫해 연봉·계약금·최대 보상금을 합쳐 제안할 때 잡고, 거절되면 돌려놓습니다. 외국인 연봉은 따로 배정합니다.`;
  const rev=b3Revenue(t.id,r);
  const gap=b3RevenueGap(t.id,o.left);
  const opNote=gap>0?'수입 전망 하락 · 결산 때 정산':op.limited?'지급 약정과 유보금을 뺀 한도':o.left<0?'올해 지출이 운영 예산을 넘었습니다.':`코치 연봉·유지비·마케팅 등 ${money(o.u+o.r)} 차감`;
  const opInfo=`연간 운영 예산 ${money(o.a)}에서 이미 쓴 ${money(o.u)}과 남은 지출 예정액 ${money(o.r)}을 뺐습니다. ${finRevenueText(rev)}`;
  const opMore=op.fromSign>0?`<small>영입 예산을 옮기면 최대 ${money(op.available)}</small>`:'';
  const facNote=limited?`시설 예산 한도 적용`:
    raw!=null?`시설 예산 ${money(raw)} 중 조달 가능한 금액`:'시설 예산 확정 전 · 조달 가능액 기준';
  const button=limited?'<button type="button" class="lnk" data-a="go" data-v="club:owner" data-owner-budget="1">예산 옮기기</button>':
    '<button type="button" class="lnk" data-a="go" data-v="club:inv">시설 보기</button>';
  return `<div class="fin-cash fin-spend">
    <div class="fin-purposes">
      <section class="fin-purpose" aria-label="선수 영입">
        <div class="fin-section"><h3>선수 영입</h3><button type="button" class="btn small primary" data-a="itab" data-v="fin:plan">영입 계산기</button></div>
        <div class="fin-allow" data-fund="s" data-hgrp><div>남은 이적자금 ${hiI(explanation)}<small>${signNote}</small><small>FA는 첫해 연봉·계약금·보상금 차감</small></div>${amount(s.left)}</div>
        ${finBudgetExample(t,r)}
      </section>
      <section class="fin-purpose" aria-label="구단 운영">
        <div class="fin-section"><h3>구단 운영</h3>${b3PopBtn()}</div>
        <div class="fin-allow" data-fund="o" data-hgrp><div>추가 운영비 ${hiI(opInfo)}<small>${opNote}</small>${rev?.credit?`<small class="fin-credit">추가 예상 수입 ${money(rev.credit)} 포함</small>`:''}${opMore}</div>${amount(op.own)}</div>
        <div class="fin-allow" data-fund="x" data-hgrp><div>시설 투자 ${hiI(`조달 가능액 ${money(work.funds)}${raw!=null?` · 시설 예산 잔액 ${money(raw)}`:''} 중 지금 쓸 수 있는 금액입니다. 공사 후 유지비는 운영비에서 냅니다.`)}<small>${facNote} · ${button}</small></div>${amount(work.available)}</div>
      </section>
    </div>
    <div class="fin-bank"><span>보유 현금 <b class="num${cash<0?' bad':''}">${money(cash)}</b></span>
      <small>${t.indie?'운영비에는 예상 수입이 반영될 수 있습니다. 공사는 현금으로 냅니다.':'모기업 지원을 포함한 예산은 보유 현금보다 클 수 있습니다.'} 예산을 옮겨도 현금은 그대로입니다.</small>${hiI(SPEND_TIP)}</div>
    ${work.funds<=0?`<p class="fin-cash-w">시설 공사에 ${esc(spendWhy())}</p>`:''}
  </div>`;
}

function finFloorText(L,floor){
  if(!floor)return sponSeason()>=2027?'신생 구단은 하한 적용 유예':'하한은 2027년부터 적용';
  if(!L.under)return `하한 ${money(floor)} 충족`;
  return `하한까지 ${money(L.under)} · ${L.waived?'위기 지원으로 부담금 면제':`부담금 ${money(L.fee)}(${Math.round(floorRate(L.floorN)*100)}%)`}`;
}
function finAidNote(b){
  if(!b.relief&&b.operatingSupport<=b.cap)return '';
  if(b.indie)return `<p class="small keep">기말 현금에는 부채 정리를 위한 투자사 증자 ${money(b.relief)}을 반영했습니다.</p>`;
  return `<p class="small keep">모기업 지원 중 적자 보전은 ${money(b.operatingSupport)}입니다.${b.operatingSupport>b.cap?' 긴급 지원으로 기본 한도를 넘습니다.':''}${b.relief?` 부채 정리 지원 ${money(b.relief)}은 별도로 계산합니다.`:''}</p>`;
}
/* The league draws the actual postseason gate at settlement. Avoid
   presenting the midpoint as guaranteed income in a pre-close save. */
function finPlayoffEstimate(b){
  const rows=b.inc.filter(([l])=>l==='포스트시즌 배당금(예상)'||l==='모기업 우승 보너스(예상)');
  const v=sum(rows.map(x=>x[1]));
  if(!v)return '';
  const labels=rows.map(x=>x[0].replace('(예상)','')).join('·');
  const p=b.postseason;
  const range=p&&p.total===v?` 결산 때 가을야구 입장 수입에 따라 ${money(p.min)}~${money(p.max)} 사이로 정해집니다.`:
    ' 실제 금액은 결산 때 가을야구 입장 수입에 따라 정해집니다.';
  return `<p class="fin-caption fin-ps-forecast">${labels} ${money(v)}은 예상 수입입니다.${range}</p>`;
}
function finBudgetGuide(t,r){
  const b=budget(), ci=b.ci, L=b.levies;
  const pay=b3Left(t.id,'p'),cap=Math.floor(ci.cap-ci.pay);
  const left=v=>v>=0?money(v)+' 남음':money(-v)+' 초과';
  const reserve=faCompReserve(t.id),sign=signFunds(t.id),pending=faCashHeld(t.id);
  const adjust=sign>0&&pay<0?`예산 조정에서 영입 예산 중 ${money(Math.min(sign,-pay))}을 연봉으로 옮기면 초과액이 줄어듭니다. 샐러리캡은 그대로입니다.`:
    `구단이 정한 상위 40명 한도입니다. 4년간 연봉 ${money(500)}, 계약금 ${money(800)}이면 매년 산정액은 ${money(700)}입니다. 계약금은 첫해에 한 번만 지급합니다.`;
  const ops=b3Left(t.id,'o');
  const risk=Math.round(b.endCash)<0?`결산 후 현금 ${money(-b.endCash)} 부족 예상`:
    sign<0?'영입 예산 초과':ops<0?'운영비 초과':pay<0?'연봉 예산 초과':L.tax>0?`경쟁균형세 ${money(L.tax)} 예상`:L.fee>0?`하한 부담금 ${money(L.fee)} 예상`:'';
  const access=finOpsAccess(t,ops);
  const opsNote=!t.indie?'':access.limited?` 지급 약정과 유보금을 빼면 지금은 ${money(access.available)}까지 쓸 수 있습니다.`:
    ' 영입 예산을 운영비로 돌리면 그만큼 영입에 쓸 수 있는 돈도 줄어듭니다.';
  const row=(l,v,text)=>`<div><dt>${l} <b>${v}</b></dt><dd>${text}</dd></div>`;
  return `<details class="mfold fin-guide"><summary>예산 읽는 법${risk?` <b class="warn">· ${risk}</b>`:''}</summary>
    <div class="fin-guide-in">
      <dl>${row('영입 예산',left(sign),`기존 연봉은 이미 뺐습니다. 새 계약의 첫해 연봉과 계약금·보상금, 트레이드 현금에 씁니다.${reserve?` 미결 보상금 ${money(reserve)}은 이미 빼 두었습니다.`:''}${pending?` 다른 FA 제안에 ${money(pending)}을 확보했습니다. 거절되거나 철회하면 다시 쓸 수 있습니다.`:''}`)}
        ${row('운영비',left(ops),'직원 급여와 시설 유지비 등 아직 나가지 않은 고정비를 미리 뺐습니다.'+opsNote)}
        ${row('연봉 예산',left(pay),adjust)}
        ${row('샐러리캡',left(cap),`리그 상한은 ${money(ci.cap)}입니다. 상위 40명에 새로 들면 밀려난 선수의 산정액만큼 덜 늘어납니다. 초과하면 경쟁균형세가 생길 수 있습니다. ${finFloorText(L,ci.floor)}`)}
        ${row('일반 외국인 총액',left(foTotalRoom()),foBudgetExplain())}
        ${row('결산 후 예상 현금',money(b.endCash),`${t.indie?'모기업 지원 없이 수입과 보유 현금으로 운영합니다.':'영입 예산은 모기업이 지원할 수 있는 금액도 반영해 지금 가진 현금보다 클 수 있습니다. 결산 때 모기업이 적자를 일부 지원하거나 남은 돈을 회수합니다.'} 지출 예산이 남아도 현금이 부족할 수 있습니다.${b.loanRep?` 대출 원금 ${money(b.loanRep)} 상환을 반영했습니다.`:''}`)}
      </dl>
      ${finPlayoffEstimate(b)}
      <div class="fin-actions"><button type="button" class="btn small" data-a="itab" data-v="fin:plan">영입 계산기</button><button type="button" class="btn small" data-a="itab" data-v="fin:flow">수입·지출</button></div>
    </div></details>`;
}

/* Import public terms or the user's own offer. Never run the agent's demand
   calculation, open negotiations or send an offer to view the budget. */
function finFaAmounts(p){
  if(!p||p.foreign||p.team!=null||G.unemp||!G.fa||G.fa.closed||!G.fa.pool?.includes(p.id))return null;
  const draft=UI.offer?.id===p.id?UI.offer:null, sent=G.fa.offers?.[p.id];
  const o=draft||sent||p.ask;
  if(!o||o.snt)return null;
  const T=o.terms||o, annual=T.annual, years=T.years??o.years, bonus=T.bonus||0, comp=faCompMax(p,G.user);
  if(![annual,years,bonus,comp].every(v=>Number.isSafeInteger(v)&&v>=0)||!(annual>0&&years>0))return null;
  const label=draft?'입력 중인 조건':sent?(sent.rej?'거절된 제시':'우리 제시'):'공시 요구액을 연봉으로 가정';
  const y=sponSeason(),canCopy=p.faFrom!=null&&p.faFrom!==G.user&&years<=6&&annual>=minSalOf(y)&&
    Math.max(annual,bonus,comp)<=100000&&!franOk(p,G.user)&&p.draft?.y!==y-1&&!milCapOut(p,y);
  return {annual,years,bonus,comp,label,canCopy};
}
function finFaLine(p,b){
  if(G.unemp)return '';
  const x=finFaAmounts(p);
  if(!x)return `<p class="small keep">${faRoomTxt(b)} · 상한 ${esc(capStateTxt(b.ci.pay))}</p>`;
  const {annual,years,bonus,comp,label,canCopy}=x;
  const need=annual+bonus+comp,left=b3Left(G.user,'s',p.id);
  const F=ngtFinOffer({k:'fa',T:{annual,bonus,years}},p);
  const short=left!=null&&need>0?need-left:0, pay=F.limit==null?0:F.W.tot-F.limit;
  const costs=[`연봉 ${money(annual)}`,bonus?`계약금 ${money(bonus)}`:'',comp?`최대 현금 보상 ${money(comp)}`:''].filter(Boolean);
  const locks=[finFaRestriction(G.user,p.faFrom!==G.user),short>0?`영입 예산 ${money(short)} 부족`:'',pay>0?`연봉 예산 ${money(pay)} 부족`:''].filter(Boolean);
  return `<div class="note small fin-fa-line"><div><b>${label} · 첫해 ${money(need)}</b>
    <div>${costs.join(' + ')} · 옵션·세금 별도</div>
    ${locks.length?`<b class="bad">${locks.join(' · ')}</b>`:`<span class="muted">${left!=null?`계약 후 이적자금 ${money(left-need)}`:faRoomTxt(b)} · 상한 ${esc(capStateTxt(b.ci.pay))}</span>`}</div>
    ${canCopy?`<button type="button" class="btn small" data-a="finFromFa" data-v="${p.id}">이 조건 계산</button>`:''}</div>`;
}
A.finPayView=v=>{
  if(!['all','cap'].includes(v))return;
  try{ localStorage.setItem(FIN_PAY_VIEW,v); }catch(e){ UI.finPayFallback=v; }
  render();
};

/* Only the user's typed amounts persist between finance tabs. Reprice
   commitments every render and keep drafts out of the save and PRNG. */
const finDrafts=new WeakMap();
const FIN_OFFER_FIELDS=[['annual','연봉'],['bonus','계약금'],['comp','현금 보상금']];
function finMakeDraft(x={},source=null){
  const d={tid:G.user,y:sponSeason(),source,years:x.years??4,gate:0,
    annual:((x.annual??500)/100).toFixed(2),bonus:((x.bonus??800)/100).toFixed(2),comp:((x.comp??0)/100).toFixed(2)};
  finDrafts.set(G,d);
  return d;
}
function finDraftRead(d){
  const errors={}, values={years:+d.years,gate:d.gate};
  for(const [k,label] of FIN_OFFER_FIELDS){
    const min=k==='annual'?minSalOf(d.y):0, r=contractMoneyRead(d[k],0,100000);
    if(r.error)errors[k]=label+' · '+r.error;
    else if(r.value<min)errors[k]=label+' · 최소 '+money0(min)+'부터 입력하세요.';
    else values[k]=r.value;
  }
  const P=Object.keys(errors).length?null:finOfferPlan(d.base,values);
  return {errors,P};
}
function finStats(items){
  return `<div class="fin-stats">${items.map(([l,v,c=''])=>`<div><span>${l}</span><b class="${c}">${v}</b></div>`).join('')}</div>`;
}
function finChoices(action,options,chosen,label){
  return `<div class="seg" role="group" aria-label="${label}">${options.map(([k,l])=>`<button type="button" data-a="${action}" data-v="${k}" aria-pressed="${chosen===k}" class="${chosen===k?'on':''}">${l}</button>`).join('')}</div>`;
}
function finLink(k,text){
  return `<button type="button" class="btn small" data-a="itab" data-v="fin:${k}">${text}</button>`;
}
function finOfferIntro(d){
  const src=d.source;
  const plan=d.base?.bids?.length?`<p>다른 FA 제안 ${d.base.bids.length}건이 모두 성사된다고 가정합니다. 첫해 연봉·계약금·최대 보상금 ${money(d.base.held+sum(d.base.bids.map(x=>x.annual)))}을 미리 뺐습니다.</p>`:'';
  return plan+(src?`<p><b>${esc(src.name)}</b> · ${src.label} 기준으로 금액을 가져왔습니다. 전 시즌을 뛰는 조건이며, 옵션과 복무 기간은 제외합니다. 여기서 바꾼 조건은 제시되지 않습니다.</p>
    <button type="button" class="btn small" data-a="go" data-v="transfer:fa">FA 시장으로</button>`:
    '<p>외부 선수 한 명을 한 시즌 내내 기용한다고 가정합니다. 계산만으로는 계약이나 예산이 바뀌지 않습니다.</p>');
}
function finOfferActions(d,P){
  if(!P)return '';
  const edit=(k,title)=>`<button type="button" class="btn small" data-a="finDraftEdit" data-v="${k}">${title}</button>`;
  const lower=P.maxPay>=minSalOf(d.y)&&P.maxPay<P.annual;
  const split=P.split&&P.split.annual<=100000?P.split:null;
  return (lower?edit('fit','연봉 낮추기 · '+money0(P.maxPay)):'')+
    (split?edit('split',`총액 유지 · 연봉 ${money0(split.annual)} / 계약금 ${money0(split.bonus)}`):'');
}
function finOfferView(){
  if(G.unemp)return '<section class="card">구단을 맡고 있을 때 사용할 수 있습니다.</section>';
  let d=finDrafts.get(G);
  if(!d||d.tid!==G.user||d.y!==sponSeason())d=finMakeDraft();
  const base=finOfferBase(null,d.source?.pid);
  if(!base)return '<section class="card">올해 예산이 정해지면 계산할 수 있습니다.</section>';
  base.restriction=finFaRestriction(base.tid);
  d.base=base;
  const result=finDraftRead(d);
  const input=([k,label])=>`<label>${label}<span><input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="${esc(d[k])}" data-fin-field="${k}" aria-label="${label} (억 원)" aria-invalid="${!!result.errors[k]}"><i>억</i></span></label>`;
  const years=`<label>계약 기간<select data-fin-field="years">${[1,2,3,4,5,6].map(n=>`<option value="${n}"${+d.years===n?' selected':''}>${n}년</option>`).join('')}</select></label>`;
  const gate=base.b.ticketLeft>0?finChoices('finGate',[[-10,'−10%'],[0,'예상대로'],[10,'+10%']],d.gate,'남은 홈경기 입장 수입'):
    '<span class="fin-caption">남은 입장 수입이 없어 현재 실적을 씁니다.</span>';
  return `<div class="fin-lab ws-own" data-fin-plan>
    <div class="fin-left">
      <section class="card fin-entry">
        <header class="ui-bar"><h2>${d.y}년 국내 FA 영입</h2><div class="ui-tools"><button type="button" class="btn small" data-a="finDraftEdit" data-v="reset">초기화</button></div></header>
        <div class="fin-pad">
          <div class="fin-intro" data-fin-intro>${finOfferIntro(d)}</div>
          ${finCapPending(d.y)?`<p class="fin-caption">${finCapPendingNote(d.y)}</p>`:''}
          <div class="fin-fields">${input(FIN_OFFER_FIELDS[0])}${years}${input(FIN_OFFER_FIELDS[1])}${input(FIN_OFFER_FIELDS[2])}</div>
          <p class="fin-caption">${moneyRealOn()?'입력은 명목액, 결과는 2026년 가치입니다. ':''}0.01억은 100만 원입니다. 보상금은 원소속 구단에 낼 최대 현금 보상액을 입력하세요.</p>
          <div class="fin-gate"><b>남은 홈경기 입장 수입</b>${gate}</div>
          <div class="fin-actions">${finOfferActions(d,result.P)}</div>
        </div>
      </section>
      <section class="card fin-learn">
        <header class="ui-bar"><h2>예산과 현금은 어떻게 다른가요?</h2></header>
        <div class="fin-pad">
          <p><b>남은 이적자금</b>에서 첫해 연봉과 계약금, 최대 보상금을 뺍니다. 기존 선수 연봉은 이미 반영했습니다.</p>
          <p><b>연봉 한도</b>는 구단의 승인 기준입니다. 리그 상한과 같은 상위 40명 산정액을 사용합니다. 계약금은 계약 연수로 나눠 더합니다.</p>
          <p><b>결산 후 현금</b>은 예상 수입·지출에 ${base.b.indie?'투자사 증자와 배당':'모기업 지원과 회수'}, 대출 원금까지 반영한 잔액입니다.</p>
          <details class="fin-comp-help"><summary>FA 보상금은 어떻게 입력하나요?</summary>
            <p>선수의 직전 연봉에 등급별 현금 배수를 곱하세요. ${['A','B','C'].map(g=>g+'등급 '+COMP[g].cash+'배').join(' · ')}입니다. 보상 선수를 보내면 실제 현금 지출은 줄 수 있습니다.</p>
          </details>
          <div>${b3PopBtn()} ${finLink('bud','올해 예산')} ${finLink('out','재정 전망')}</div>
        </div>
      </section>
    </div>
    <div class="fin-preview" aria-live="polite">${finOfferResult(d,result,false)}</div>
  </div>`;
}

/* Preview an exact transfer for just one underfunded line. Preserve
   running costs and the open compensation reserve. A pending posting
   cannot release actual payroll room until the move goes through. */
function finOfferTransfer(B,P){
  if(B.restriction||P.approval||P.capRoom<0||P.shortS===P.shortP)return '';
  const amount=Math.ceil(P.shortP?-P.leftP:-P.leftS);
  const room=P.shortP?P.leftS:Math.min(P.leftP,B.limit-B.current.base);
  if(amount<=0||amount>Math.floor(room))return '';
  const dir=P.shortP?'영입 → 연봉':'연봉 → 영입';
  return `<button type="button" class="btn small b3adj" data-a="b3pop" data-b3-shift="${P.shortP?amount:-amount}" aria-haspopup="dialog" aria-expanded="false">${dir} · ${money(amount)} 조정 미리 보기</button>`;
}
function finVerdict(B,P){
  const problems=[];
  if(P.shortS)problems.push('이적자금 '+money(-P.leftS)+' 부족');
  if(P.shortP)problems.push('연봉 예산 '+money(-P.leftP)+' 부족');
  if(P.hard)problems.push('구단주 허용액 '+money(P.approval.pay-P.approval.lim)+' 초과');
  let title,desc,tone;
  const transfer=finOfferTransfer(B,P);
  const alert=Math.round(P.end)<0?` 결산 때 현금이 ${money(-P.end)} 부족할 전망입니다.`:'';
  if(problems.length){
    tone='bad';title=problems.join(' · ');
    desc=transfer?'계약 조건을 유지하고 남은 예산을 옮길 수 있습니다. 확인하면 실제 예산이 바뀝니다.':
      P.shortS&&P.split?'계약금 일부를 연봉으로 옮기면 보장 총액과 연봉 산정액을 유지할 수 있습니다.':
      P.shortS?'계약금을 줄이거나 영입 예산을 늘리세요.':'연봉이나 계약금을 낮추거나 기존 연봉을 정리하세요.';
  }else if(B.restriction){
    tone='warn';title=B.restriction;
    desc='아래는 등록 조건을 충족했을 때의 예산 변화입니다.'+alert;
  }else if(alert){
    tone='bad';title='결산 후 현금 '+money(-P.end)+' 부족 예상';
    desc='예산은 충분하지만 현금이 부족해집니다. 첫해 지출과 대출 상환액을 확인하세요.';
  }else if(P.approval){
    tone='warn';title=P.small?'소폭 초과로 결재 시 승인':'구단주 결재 필요';
    desc=`예산은 충분하지만 상한을 ${money(P.approval.over)} 넘습니다. 결재 허용액은 ${money(P.approval.lim)}입니다.`;
  }else if(P.capRoom<0){
    tone='warn';title='상한 '+money(-P.capRoom)+' 초과';
    desc=B.post?'포스팅 신청자를 포함한 상한 산정액입니다. 결재 기준은 아래에서 확인하세요.':'세금과 다음 시즌 제재를 확인하세요.';
  }else if(P.levies.fee){
    tone='warn';title='하한까지 '+money(P.levies.under)+' 부족';
    desc=`계약 후에도 하한에 못 미쳐 부담금 ${money(P.levies.fee)}이 예상됩니다.`;
  }else{
    tone='good';title='이적자금과 연봉 한도 안에 듭니다';
    desc='샐러리캡 상한도 지킵니다. 선수의 의사와 등록 조건은 실제 협상에서 확인하세요.';
  }
  return `<div class="fin-verdict ${tone}"><b>${title}</b><p>${desc}${problems.length?alert+(B.restriction?' '+B.restriction:''):''}</p>${transfer}</div>`;
}
function finCompare(B,P){
  const b=B.b,L=P.levies,z=P.close,q=z.returns;
  const parts=[
    ['남은 이적자금',B.sign,P.leftS,1],
    [B.post?'연봉 한도(심사)':'구단 연봉 한도 여유',Math.floor(B.limit-B.review.base),Math.floor(P.leftP),1],
    [B.post?'상한 여유(잔류 시)':'상한 여유',Math.floor(B.current.cap-B.current.base),Math.floor(P.capRoom),1],
    ['경쟁균형세',b.levies.tax,L.tax,-1]
  ];
  if(b.levies.fee||L.fee)parts.push(['하한 부담금',b.levies.fee,L.fee,-1]);
  if(!b.indie)parts.push(['적자 보전',b.operatingSupport,z.operatingSupport,0]);
  if(b.relief||z.relief)parts.push([b.indie?'투자사 증자':'부채 정리 지원',b.relief,z.relief,0]);
  parts.push(b.indie?['투자사 배당',b.divEst,q.div,-1]:['모기업 회수',b.backEst+b.sweepEst,q.back+q.sweep,-1]);
  if(P.ticket)parts.push(['남은 입장 수입',b.ticketLeft,b.ticketLeft+P.ticket,1]);
  parts.push(['결산 후 현금',b.endCash,P.end,1]);
  const rows=parts.map(([label,a,v,dir],i)=>{
    const d=Math.round(v)-Math.round(a);
    return `<tr class="${i===parts.length-1?'fin-total':''}"><th scope="row">${label}</th>
      <td>${money(a)}</td><td class="${Math.round(v)<0?'bad':''}">${money(v)}</td>
      <td class="${d*dir>0?'good':d*dir<0?'bad':''}">${d?(d>0?'+':'')+money(d):'–'}</td></tr>`;
  }).join('');
  return `<div class="ui-scroll"><table class="tbl fin-numbers"><thead><tr><th>항목</th><th>현재 전망</th><th>가정 후</th><th>변화</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function finOfferCap(B,P){
  const L=P.levies,ci=B.b.ci,inc=P.pay-B.current.base;
  const pct=v=>clamp(v/ci.cap*100,0,100);
  const post=B.post?`<p class="fin-caption">결재 때는 포스팅 신청자를 제외해 ${money(P.approvalPay)}으로 심사합니다. 최종 산정액과 과세는 이적 결과에 따라 달라집니다.</p>`:'';
  const tax=L.over?`<p>${L.exempt?`포스팅 복귀 면제 ${money(L.exempt)} · `:''}과세 대상 ${money(L.taxable)}${L.taxable?` · 연속 ${L.n}회째 세율 ${Math.round(capRate(L.n)*100)}% · 세금 ${money(L.tax)}`:''}${L.pen?' · 1라운드 지명 순서 9단계 하락':''}</p>`:'';
  const owner=P.impact?`<p class="fin-caption">시즌 끝까지 유지하면 구단주 신뢰 ${P.impact.pen}, 다음 시즌 지원 한도 ${money(P.impact.cut)} 삭감 예상</p>`:'';
  return `<section class="card fin-cap">
    <header class="ui-bar"><h2>샐러리캡 산정</h2><div class="ui-tools">${finLink('lim','한도·캡')}</div></header>
    <div class="fin-pad">
      <div class="fin-bar-label"><b>상위 40명 ${money(P.pay)} (${finCapUsage(P.pay,ci.cap)})</b><span>상한 ${money(ci.cap)}</span></div>
      <div class="fin-meter" aria-hidden="true"><i style="width:${pct(B.current.base)}%"></i><i class="fin-added" style="width:${pct(P.pay)-pct(B.current.base)}%"></i>${ci.floor?`<u style="left:${pct(ci.floor)}%"></u>`:''}</div>
      <div class="fin-bar-label fin-caption"><span>${finFloorText(L,ci.floor)}</span><span class="${L.over?'bad':''}">${L.over?'상한 초과':'상한까지'} ${money(Math.abs(Math.floor(P.capRoom)))}</span></div>
      <p>연봉 ${money(P.annual)} + 계약금 연 ${money(P.share)} = <b>${money(P.amount)}</b>입니다.
        ${inc<P.amount?`기존 40위 몫을 빼면 합계는 <b>${money(inc)}</b> 늘어납니다.`:'전액이 산정액에 더해집니다.'}</p>
      ${post}${tax}${owner}
    </div>
  </section>`;
}
function finOfferYears(P,open){
  if(P.years<2||P.schedule.length<2)return '';
  const rest=P.schedule.slice(1),rows=P.schedule.map(x=>{
    const m=v=>moneyY(v,x.y);
    return `<tr><th scope="row">${x.y}</th><td>${m(x.out)}</td><td>${m(x.pay)}</td><td>${m(x.cap)}</td>
      <td class="${x.pay>x.cap?'bad':''}">${m(Math.floor(x.cap-x.pay))}</td></tr>`;
  }).join('');
  return `<section class="card fin-years"><details${open?' open':''}>
    <summary>연도별 지출과 샐러리캡 <b>${rest.length===1?rest[0].y:rest[0].y+'~'+rest.at(-1).y}년 연봉 합계 ${money(P.annual*rest.length)}</b></summary>
    <div class="fin-pad">
      <div class="ui-scroll"><table class="tbl fin-numbers"><thead><tr><th>시즌</th><th>지출</th><th>산정액</th><th>상한</th><th>상한 여유</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="fin-caption">첫해 지출은 연봉과 계약금, 현금 보상을 포함합니다. 세금과 옵션은 제외합니다. 이후 산정액은 현재 확정된 계약과 예외 자격을 기준으로 합니다. 미정인 상한은 마지막 확정 금액을 씁니다.</p>
    </div>
  </details></section>`;
}
function finOfferResult(d,{P,errors},open){
  if(!P)return `<section class="card"><div class="fin-pad bad" role="alert">${Object.values(errors).map(esc).join('<br>')||'금액과 기간을 확인하세요.'}</div></section>`;
  const B=d.base;
  const stats=finStats([[P.years+'년 보장 총액',money(P.total)],['첫해 이적자금 사용',money(P.first)],['계약 후 이적자금',P.leftS<0?money(-P.leftS)+' 부족':money(P.leftS),P.leftS<0?'bad':'good']]);
  return `<section class="card">
    <header class="ui-bar"><h2>계약 전후 비교</h2><div class="ui-tools fin-caption">${moneyRealOn()?'2026년 가치':'명목 금액'} · 결산 예상</div></header>
    <div class="fin-pad">${finVerdict(B,P)}${finReviewSummary(B.tid,P.end,true)}${stats}${finCompare(B,P)}
      <p class="fin-caption">${B.b.ticketLeft>0?`남은 입장 수입 ${money(B.b.ticketLeft+P.ticket)} · `:''}결산에 반영될 지출 변화는 첫해 이적자금 사용액에 세금·부담금 변화를 합한 금액입니다.</p>
      <p class="fin-caption">선택한 입장 수입 외에는 현재 수입 전망을 씁니다. 계약 뒤 관중·광고·상품 수입이 바뀌면 예상 현금도 달라집니다.</p>
      ${finPlayoffEstimate(B.b)}
    </div>
  </section>${finOfferCap(B,P)}${finOfferYears(P,open)}`;
}

function finReprice(d,sync=false){
  const root=document.querySelector('[data-fin-plan]');
  if(!root||!d||d.tid!==G.user||d.y!==sponSeason()||!d.base)return;
  mvRun(()=>{
    const result=finDraftRead(d), open=!!root.querySelector('.fin-years details[open]');
    for(const input of root.querySelectorAll('[data-fin-field]')){
      const k=input.dataset.finField;
      if(sync)input.value=d[k];
      input.setAttribute('aria-invalid',String(!!result.errors[k]));
    }
    for(const el of root.querySelectorAll('[data-a="finGate"]')){
      const on=+el.dataset.v===d.gate;
      el.classList.toggle('on',on);el.setAttribute('aria-pressed',String(on));
    }
    if(sync)root.querySelector('[data-fin-intro]').innerHTML=finOfferIntro(d);
    root.querySelector('.fin-entry .fin-actions').innerHTML=finOfferActions(d,result.P);
    root.querySelector('.fin-preview').innerHTML=finOfferResult(d,result,open);
  });
}
function finDraftInput(e){
  const field=e.target, k=field.dataset?.finField;
  if(!k||!field.closest('[data-fin-plan]')||!['annual','bonus','years','comp'].includes(k))return;
  const d=finDrafts.get(G);
  if(!d||d[k]===field.value)return;
  d[k]=field.value;
  finReprice(d);
}
document.addEventListener('input',finDraftInput);
document.addEventListener('change',finDraftInput);
Object.assign(A,{
  finOpsMode(v){
    if(!['spent','compare'].includes(v))return;
    const root=document.querySelector('details.b3od[open] .fin-ops-body');
    if(!root)return;
    for(const btn of root.querySelectorAll('[data-a="finOpsMode"]')){
      const on=btn.dataset.v===v;
      btn.classList.toggle('on',on);
      btn.setAttribute('aria-pressed',String(on));
    }
    for(const part of root.querySelectorAll('[data-fin-ops]'))part.hidden=part.dataset.finOps!==v;
    root.querySelector('.b3od-in').scrollTop=0;
  },
  finGate(v){
    const d=finDrafts.get(G);
    if(!d||![-10,0,10].includes(+v)||!(d.base?.b.ticketLeft>0))return;
    d.gate=+v;
    finReprice(d);
  },
  finDraftEdit(v){
    let d=finDrafts.get(G);
    if(!d||d.y!==sponSeason()||d.tid!==G.user)return;
    if(v==='reset'){
      const base=d.source?.pid!=null?finOfferBase():d.base;
      d=finMakeDraft();
      d.base=base;
    }else{
      const {P}=finDraftRead(d);
      if(!P)return;
      if(v==='fit'&&P.maxPay<P.annual&&P.maxPay>=minSalOf(d.y))d.annual=(P.maxPay/100).toFixed(2);
      else if(v==='split'&&P.split&&P.split.annual<=100000){
        d.annual=(P.split.annual/100).toFixed(2);
        d.bonus=(P.split.bonus/100).toFixed(2);
      }else return;
    }
    finReprice(d,true);
  },
  finFromFa(v){
    const p=G.players[+v], x=finFaAmounts(p);
    if(!x?.canCopy)return;
    finMakeDraft(x,{pid:p.id,name:p.name,label:x.label});
    UI.it=UI.it||{}; UI.it.fin='plan';
    A.go('club:fin');
  },
  finClubSort(v){ if(['pay','cash','own'].includes(v)){UI.finClubSort=v;UI.finClubPart=v==='pay'?'cap':v==='own'?'income':'book';render();} },
  finClubPart(v){ if(['cap','book','income'].includes(v)){UI.finClubPart=v;render();} }
});
function finTeamLink(tid){
  const name=esc(tname(tid));
  return `<button type="button" class="lnk" data-a="lteamGo" data-v="${tid}" aria-label="${name}" title="${name}">${badge(tid,18)}<span class="fcl-full">${esc(tshort(tid))}</span><span class="fcl-nick">${esc(tnick(tid)||tshort(tid))}</span></button>`;
}

function finCapRules(){
  return `상한의 ${Math.round(CMT_TH*100)}% 이상을 쓰거나 연속 초과 기록이 있는 구단이 ${CMT_N}곳 이상이면 위원회를 엽니다. 2029년부터 동결·2%·3%·5% 중에서 정합니다. 직전에 3% 이상 올렸거나 2026년 상한의 1.5배에 도달하면 최대 2%입니다.`;
}
function finCapPolicy(y){
  if(y<=2028||G.capY?.[y])return `${y}년 상한은 ${moneyY(capOf(y),y)}으로 확정됐습니다.`;
  const L=cmtLimits(y);
  return cmtLimitText(L)+(L.income==null?` ${y-1}시즌까지 두 해의 결산이 있어야 반복 수입을 반영합니다.`:'')+
    ` 소집 요건에 못 미치면 동결합니다.`;
}
function finInflation(y){
  const base=capOf(2026),pct=v=>(v>=1?'+':'')+((v-1)*100).toFixed(1)+'%';
  const income=finLeagueIncome(y-1), last=y-1;
  const rule=y<2028?'2028년까지는 상한과 물가 기준이 정해져 있습니다.':y===2028?'2028시즌 결산 후 2029년 인상 한도를 계산합니다.':
    finCapPending(y)?finCapPendingNote(y)+' '+finCapPolicy(y):
    capOf(y)===capOf(y-1)?`${y}년 상한은 전년과 같은 ${moneyY(capOf(y),y)}입니다.`:
    `${y}년 상한은 ${moneyY(capOf(y),y)}입니다(전년 대비 ${pct(capOf(y)/capOf(y-1))}).`;
  return `<section class="card fin-inflation">
    <header class="ui-bar"><h2>상한과 물가</h2>
      <span class="ui-tools fin-caption">2026년 대비 상한 ${pct(capOf(y)/base)} · 물가 ${pct(mvIdx(y))}</span>
    </header>
    <div class="fin-pad">
      <p><b>${rule}</b> 상한이 올라도 입장 수입과 선수 몸값이 그만큼 자동으로 오르지는 않습니다.</p>
      <p>반복 수입은 입장·중계권·광고·스폰서·구장·상품 수입입니다. 포스팅, 가을야구 배당, 일시 보너스, 모기업·투자사 지원은 뺍니다.
        ${income==null?'두 시즌의 결산이 쌓이면 수입 기준을 표시합니다.':`${last-1}~${last}년 구단별 연평균의 중앙값은 ${moneyY(income,y)}입니다.`}</p>
      <div class="fin-policy-links">
        <details><summary>표결과 인상 한도</summary>
          <p>${finCapRules()}</p>
          <p>최근 두 시즌의 결산이 충분하면 구단별 연평균 반복 수입 중앙값의 ${Math.round(CMT_INCOME_SHARE*100)}%까지, 누적해서는 2026년 상한의 1.8배까지 올릴 수 있습니다. 이미 정한 상한은 내리지 않습니다.</p>
          <p>물가는 2028년 수준에서 멈춥니다. 이전 저장은 이미 쓰던 물가 기준을 유지합니다. 연봉은 시장 수요와 구단별 예산에 따라 달라집니다.</p>
        </details>
        ${finLink('tv','중계권 배분 보기')}
      </div>
    </div>
  </section>`;
}
function finLeagueView(){
  const y=sponSeason(), h=y>G.startY&&finSeasonBook(y-1), cap=capOf(y),floor=y>=2027?floorOf(y):0;
  const options=[['pay','산정액 높은 순'],...(h?[['cash','현금 적은 순'],['own','수입 높은 순']]:[])];
  const key=options.some(([v])=>v===UI.finClubSort)?UI.finClubSort:'pay';
  const part=h&&['income','book'].includes(UI.finClubPart)?UI.finClubPart:'cap';
  const list=finLeagueRows().sort((a,b)=>{
    const x=a[key],v=b[key];
    if(x==null||v==null)return x==null&&v==null?a.tid-b.tid:x==null?1:-1;
    return (key==='cash'?x-v:v-x)||a.tid-b.tid;
  });
  const n=list.length,known=list.filter(r=>r.cash!=null),neg=known.filter(r=>r.cash<0).length;
  const summary=[[y+'시즌 상한'+(finCapPending(y)?'(잠정)':''),moneyY(cap,y)],['리그 하한',floor?moneyY(floor,y):'적용 전'],
    ['상한 '+cmtPct(CMT_TH)+' 이상',list.filter(r=>r.pay/r.cap>=CMT_TH).length+' / '+n+'구단'],['상한 초과',list.filter(r=>r.over>0).length+'구단']];
  if(h)summary.push([y-1+'년 결산 현금 부족',known.length?neg+' / '+known.length+'구단':'–',neg?'bad':'']);
  const cols=[['cap','상한 사용률'],['cap','산정액'],['cap','상한 여유'],['cap','하한']];
  if(h)cols.push(['income','자체 수입'],['income','반복 수입'],['income','외부 지원'],['book','기말 현금'],['book','대출 잔액'],['book','균형세']);
  const headers=cols.map(([k,l])=>`<th scope="col" class="fcl-${k}">${l}</th>`).join('');
  const rows=list.map(r=>{
    const rate=100*r.pay/r.cap, shade=r.over?'bad':r.pay/r.cap>=CMT_TH?'warn':'';
    const under=r.floor>r.pay;
    const actual=(x,k,c='')=>`<td class="fcl-${k} ${c}">${Number.isFinite(x)?moneyY(x,y-1):'–'}</td>`;
    const book=h?actual(r.own,'income')+actual(r.recurring,'income')+actual(r.parent,'income')+
      actual(r.cash,'book',r.cash<0?'bad':'')+actual(r.debt,'book')+actual(r.tax,'book'):'';
    return `<tr class="${!G.unemp&&r.tid===G.user?'me':''}">
      <th scope="row">${finTeamLink(r.tid)}${finReviewBadge(r.tid)}</th>
      <td class="fcl-cap"><div class="fcl-gauge"><span class="fin-meter" aria-hidden="true"><i style="width:${clamp(rate,0,100)}%"></i></span><b class="${shade}">${finCapUsage(r.pay,r.cap)}</b></div></td>
      <td class="fcl-cap">${moneyY(r.pay,y)}</td><td class="fcl-cap ${r.over?'bad':''}">${moneyY(Math.floor(r.cap-r.pay),y)}</td>
      <td class="fcl-cap ${under?'warn':''}">${under?moneyY(r.floor-r.pay,y)+' 미달':r.floor?'충족':floor?'유예':'–'}</td>
      ${book}</tr>`;
  }).join('');
  const tabs=h?`<div class="fcl-mobile">${finChoices('finClubPart',[['cap','샐러리캡'],['book','현금·부채'],['income','수입·지원']],part,'표시 항목')}</div>`:'';
  return `<div class="fin-league fin-clubs ws-own" data-fin-league="${part}">
    <section class="card">
      <header class="ui-bar"><h2>리그 재정 비교</h2><div class="ui-tools">${h?finChoices('finClubSort',options,key,'구단 정렬'):'산정액 높은 순'}</div></header>
      <div class="fin-pad">
        ${finStats(summary)}${tabs}
        <p class="fin-caption">${y}시즌 상위 40명 산정액 기준입니다. ${h?`${y-1}년 결산에서 자체 수입은 모기업·투자사 지원을 뺀 금액입니다. 기록이 없으면 ‘–’로 표시합니다.`:'첫 결산부터 현금과 부채, 수입을 비교할 수 있습니다.'}</p>
      </div>
      <div class="ui-scroll fin-club-list" tabindex="0" role="region" aria-label="구단별 재정">
        <table class="tbl"><thead><tr><th scope="col">구단</th>${headers}</tr></thead><tbody>${rows}</tbody></table>
      </div>
    </section>
    ${finReviewLeague()}
    ${finInflation(y)}
  </div>`;
}

/* No private club estimates. Each side of the distribution is computed
   once from the closed books used by the yearly settlement. */
function finRightsView(){
  const y=sponSeason(),deal=broadcastDeal(y,mvIdx),official=G.broadcast===deal,B=finRightsBalance(y,deal);
  const signed=n=>(n>0?'+':'')+moneyY(n,y);
  const rows=G.teams.map(t=>{
    const tid=t.id, share=broadcastShare(tid,y,deal,B), row=B?.byTeam[tid];
    return {tid,share,delta:row?.delta||0,local:row?.local};
  }).sort((a,b)=>b.share-a.share||a.tid-b.tid);
  const me=G.unemp?null:rows.find(r=>r.tid===G.user), pct=n=>Math.round(n*100)+'%';
  const provisional=!G.broadcast&&G.day<G.cal?.open;
  const desc=!deal.balance?'기존 계약은 이 기준으로만 배분합니다. 2029년 이후 갱신 때부터 구단 간 수입 격차를 반영합니다.':
    !B?'직전 두 시즌의 결산이 있는 구단이 부족해 올해 수입 격차 조정은 없습니다.':
    `${y-2}~${y-1}년 구단별 연평균 지역 수입과 리그 평균(${moneyY(B.avg,y)})의 차이를 최대 ${pct(FIN_SHARE.rate)}까지 조정합니다. 평균보다 적게 번 구단은 더 받고, 많이 번 구단은 덜 받습니다.`;
  const body=rows.map(r=>`<tr class="${r===me?'me':''}">
    <th scope="row">${finTeamLink(r.tid)}</th>
    ${B?`<td class="fin-local">${r.local==null?'–':moneyY(r.local,y)}</td><td>${moneyY(r.share-r.delta,y)}</td><td class="${r.delta>0?'good':r.delta<0?'warn':''}">${r.local==null?'–':signed(r.delta)}</td>`:''}
    <td><b>${moneyY(r.share,y)}</b></td>
  </tr>`).join('');
  const stats=[['리그 연간 계약액',moneyY(deal.pool,y)]];
  if(me)stats.push([y+'년 우리 구단 배분',moneyY(me.share,y)]);
  if(B&&me)stats.push(['수입 격차 조정',me.local==null?'대상 아님':signed(me.delta),me.delta<0?'warn':me.delta>0?'good':'']);
  return `<div class="fin-league fin-rights ws-own">
    <section class="card">
      <header class="ui-bar"><h2>리그 중계권</h2><span class="ui-tools fin-caption">${deal.from}~${deal.to}년 · ${official?'계약':G.broadcast?'갱신 전망':'계약 전 전망'}</span></header>
      <div class="fin-pad">
        ${finStats(stats)}
        <p>연간 계약액의 90%는 균등하게, 10%는 전년도 팬 규모와 정규시즌 순위에 따라 나눕니다. ${desc}</p>
        ${provisional?`<p class="fin-caption">아직 계약 전이라 올해 예산에는 구단당 ${moneyY(Math.round(9000*mvIdx(y)*asRev()),y)}을 적용합니다. 아래는 개막일에 적용할 배분 전망입니다.</p>`:''}
        ${B?`<p class="fin-caption">지역 수입은 입장·광고·상품·스폰서·구장 수입입니다. 중계권과 일시 보너스는 제외합니다. 기본 몫에서 줄어드는 금액은 최대 ${moneyY(B.maxOut,y)}, 늘어나는 금액은 최대 ${moneyY(B.maxIn,y)}입니다. 양쪽 합계가 다르면 큰 쪽을 비례 조정합니다. 기록이 부족한 구단은 기본 배분을 유지합니다.</p>`:''}
      </div>
    </section>
    <section class="card">
      <header class="ui-bar"><h2>${y}년 구단별 배분</h2><div class="ui-tools">${finLink('clubs','구단별 재정')}</div></header>
      <div class="ui-scroll fin-club-list" tabindex="0" role="region" aria-label="구단별 중계권 배분">
        <table class="tbl"><thead><tr><th scope="col">구단</th>${B?'<th class="fin-local" scope="col">연평균 지역 수입</th><th scope="col">기본 몫</th><th scope="col">조정</th>':''}<th scope="col">배분액</th></tr></thead><tbody>${body}</tbody></table>
      </div>
      ${B?`<div class="fin-pad"><p class="fin-caption">구단 간 재배분액은 총 ${moneyY(B.pool,y)}입니다. 리그 전체 계약액은 그대로입니다.</p></div>`:''}
    </section>
  </div>`;
}
