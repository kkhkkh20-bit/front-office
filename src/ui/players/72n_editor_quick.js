/* The overview uses the same values and field editors as the detailed tabs. It never
   turns on the save-wide reveal flag. */
function ppFinanceLink(p){
  const t=G.teams[p.team];
  return t?`<button class="btn small" data-a="edrEnt" data-v="c:${t.id}">${esc(tnick(t.id))} 재정</button>`:'';
}
function ppOverview(P,p){
  const draft=P.pend[p.id]||{}, hidden=edrHidden(p), scale=dv20()?'':'/100';
  const stat=(key,tab,label,scale='')=>{
    const value=draft[key]??edtCell(p,key);
    return `<button type="button" class="eq-stat${Object.hasOwn(draft,key)?' chg':''}" data-a="edrPPAt" data-v="${p.id}|${tab}|${key}" title="${esc(edtHint(key)||label)}">
      <span>${esc(label)}</span><b>${esc(value===''?'—':value)}<small>${scale}</small></b></button>`;
  };
  const preset=(key,disabled=false)=>`<button class="btn" data-a="ppPreset" data-v="${key}"${disabled?' disabled':''}>${EDR_QUICK[key]||EDR_PRESETS[key]}</button>`;
  const issues=edrCalmRows(p), mil=edrQuickMil(p), foreign=!!p.foreign;
  const reason=issues.length?issues.slice(0,2).map(d=>d.label==='사기'?'낮은 사기 ('+d.from+')':d.label).join(' · ')+(issues.length>2?` 외 ${issues.length-2}건`:''):'현재 불만 없음';
  const roles=edrWorld.senior(p)?`<button class="btn" data-a="edrEnt" data-v="hs:${esc(p.school)}">${esc(p.school)} 편집</button>`:'';
  return `<section class="eq-overview" aria-label="히든 능력과 빠른 편집">
    <div class="eq-title"><b>히든 능력</b><span>숫자를 누르면 해당 칸을 편집합니다</span></div>
    <div class="eq-grid">${Object.entries(EDR_PERS).map(([k,[label]])=>stat('pers.'+k,'pers',label,'/20')).join('')}
      ${['cmp','cns','big','adp'].map(k=>stat('rx.'+k,'det',rt2Label(k),scale)).join('')}
      ${stat('mor','pers','사기','/100')}${stat('fat','body','피로','/100')}${stat('inj','body','부상 체질','%')}${stat('pot','abil','잠재력',scale)}</div>
    ${p.team!=null&&!p.prospect?`<div class="eq-line"><b>불만</b><span class="${issues.length?'eq-alert':''}">${esc(reason)}</span>${preset('calm',!issues.length)}</div>`:''}
    ${!foreign&&!p.prospect?`<div class="eq-line"><b>병역</b><button class="lnk" data-a="edrPPAt" data-v="${p.id}|ct|mil" title="복무 상태와 전역 연도 편집">${esc(mil||'미등록')} ›</button>
      ${preset('milDone',mil==='군필')}${preset('milExempt',mil==='면제')}</div>`:''}
    <div class="eq-line"><b>상태</b>${preset('mor',hidden.mor===100)}${preset('fat',!hidden.fat)}${preset('heal',!edtHurt(p)&&!hidden.fat)}</div>
    <div class="eq-title"><b>실제 능력</b><span>${dv20()?'20~80':'100점'} 기준 · 숫자를 눌러 편집</span></div>
    <div class="eq-grid">${EDT_RK[p.isP?'P':'B'].filter(k=>p.r[k]!=null).map(k=>stat('r.'+k,'abil',EDR_RL[k])).join('')}</div>
    <button class="eq-styles" data-a="ppTab" data-v="sty"><b>특성</b> ${esc(hidden.sty.map(s=>s.l).join(' · ')||'없음')} ›</button>
    <div class="eq-line"><b>설정</b>${['prime','young','vet'].map(k=>preset(k)).join('')}</div>
    <div class="eq-title"><b>기본 정보</b>${roles}</div>
  </section>`;
}
const FL_FINANCE={cash:'구단 자금',sign:'영입 예산',pay:'연봉 예산',ops:'운영비',debt:'빚'};
const flMan=n=>Math.round(n*100).toLocaleString('ko-KR')+'만 원';
const flEok=n=>(n/100).toLocaleString('ko-KR',{maximumFractionDigits:2})+'억 원';
function flMoneyValue(el,input=el.value){
  const text=String(input).trim();
  if(!/^[+-]?(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d*)?|\.\d+)$/.test(text))return NaN;
  const n=edrNum(text.replaceAll(',',''));
  return el.dataset.eok?Number((n*100).toFixed(6)):n;
}
function flFinanceText(el){
  const out=el.closest('label')?.querySelector('.eq-amount');
  if(!out)return;
  const v=flMoneyValue(el), delta=v-flMoneyValue(el,el.dataset.o);
  const school=['acct','bud'].includes(el.dataset.edr);
  const label=school?flMan(v):el.dataset.eok?v.toLocaleString('ko-KR')+'백만 원':flEok(v);
  out.classList.toggle('eq-alert',v<0);
  out.textContent=!Number.isFinite(v)?'숫자를 입력하세요':label+(delta?' ('+(delta>0?'+':'')+(school?flMan(delta):flEok(delta))+')':'');
}
function flFinanceUnit(eok){
  const inputs=[...document.querySelectorAll('#edr-fl .eq-finance [data-o]')];
  if(!inputs.length)return;
  const amounts=inputs.map(el=>flMoneyValue(el));
  if(amounts.some(v=>!Number.isInteger(v)||Math.abs(v)>EDR_CASH_MAX)){
    flSay({err:'금액을 백만 원 단위까지 정확히 입력한 뒤 단위를 바꿔 주세요.'}); return;
  }
  UI.edrFl.eok=eok;
  inputs.forEach((el,i)=>{
    el.dataset.o=String(flMoneyValue(el,el.dataset.o)/(eok?100:1));
    el.value=String(amounts[i]/(eok?100:1));
    if(eok)el.dataset.eok='1'; else delete el.dataset.eok;
    el.inputMode=eok?'decimal':'numeric';
    el.setAttribute('aria-label',FL_FINANCE[el.dataset.edr]+(eok?' (억 원)':' (백만 원)'));
    flFinanceText(el);
    el.classList.toggle('chg',el.value!==el.dataset.o);
  });
  for(const btn of document.querySelectorAll('#edr-fl [data-a="flUnit"]')){
    btn.setAttribute('aria-pressed',String(eok===(btn.dataset.v==='eok')));
  }
  flQ('.eq-fund-title small').textContent=eok?'1 = 1억 원':'100 = 1억 원';
  flFormControls();
}
function flFinancePrepare(root,bar){
  const field=k=>root.querySelector(`[data-edr="${k}"]`);
  const grid=field('cash')?.closest('.edr-grid2');
  if(!grid)return;
  const heading=grid.previousElementSibling;
  grid.classList.add('eq-finance'); heading.classList.add('eq-fund-title');
  heading.innerHTML=`자금·예산 <small>100 = 1억 원</small><span role="group" aria-label="입력 단위">
    <button class="btn" data-a="flUnit" data-v="eok" aria-pressed="false">억 원</button>
    <button class="btn" data-a="flUnit" data-v="base" aria-pressed="true">백만 원</button></span>`;
  const tools=document.createElement('div');
  tools.className='eq-funds';
  const opts=Object.entries(FL_FINANCE).filter(([k])=>k!=='debt'&&field(k));
  tools.innerHTML=`<select aria-label="늘릴 항목">${opts.map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}</select>
    ${[10,50,100].map(x=>`<button class="btn" data-a="flFunds" data-v="${x}">+${x}억</button>`).join('')}`;
  bar.after(heading,tools,grid);
  const debt=field('debt');
  if(debt){
    const group=debt.closest('label').parentElement;
    const old=group.closest('.edr-grid2').previousElementSibling;
    old.textContent=old.textContent.replace('빚·','');
    group.querySelector('.edt-g')?.remove();
    debt.closest('label').firstChild.textContent='빚';
    grid.append(group);
    const clear=document.createElement('button');
    clear.className='btn'; clear.dataset.a='flFunds'; clear.dataset.v='debt';
    clear.textContent='빚 없애기'; clear.disabled=!(+debt.dataset.o);
    const tip=document.createElement('div');
    tip.className='eq-clear';
    tip.innerHTML='<span>자금 차감 없이 빚을 줄입니다.</span>'; tip.prepend(clear);
    grid.append(tip);
  }
  for(const k of Object.keys(FL_FINANCE)){
    const el=field(k);
    if(!el)continue;
    const out=document.createElement('span');
    out.className='eq-amount'; out.setAttribute('aria-live','polite');
    el.after(out); flFinanceText(el);
  }
  flFinanceUnit(UI.edrFl.eok!==false);
}
function flFinanceCheck(F,P){
  for(const k of Object.keys(FL_FINANCE)){
    if(P[k]==null)continue;
    const el=flQ(`[data-edr="${k}"]`);
    P[k]=flMoneyValue(el);
    if(!Number.isInteger(P[k])||Math.abs(P[k])>EDR_CASH_MAX)return FL_FINANCE[k]+'에 1조 원 이내의 숫자를 넣어 주세요. 최소 단위는 백만 원입니다.';
    const current=k==='cash'?G.teams[F.tid].cash||0:k==='debt'?edrDebt(F.tid):b3Left(F.tid,k[0]);
    if(Math.round(current)!==flMoneyValue(el,el.dataset.o))return '게임 진행 중 금액이 바뀌었습니다. 입력을 취소하고 구단을 다시 열어 주세요.';
  }
  return '';
}
Object.assign(A,{
  flUnit(v){
    if(UI.edrFl?.k==='club'&&!UI.edrFl.batch&&!edrLockWhy()&&edrAcked()&&!flQ('.fl-review'))flFinanceUnit(v==='eok');
  },
  flFunds(v){
    if(UI.edrFl?.k!=='club'||UI.edrFl.batch||edrLockWhy()||!edrAcked()||flQ('.fl-review'))return;
    const debt=v==='debt', k=debt?'debt':flQ('.eq-funds select')?.value;
    if(!Object.hasOwn(FL_FINANCE,k)||!debt&&![10,50,100].includes(+v))return;
    const el=flQ(`[data-edr="${k}"]`);
    if(!el)return;
    const n=debt?0:flMoneyValue(el)+100*(+v);
    if(!Number.isInteger(n)||Math.abs(n)>EDR_CASH_MAX){ flSay({err:'금액을 확인해 주세요. 1조 원까지 입력할 수 있습니다.'}); return; }
    el.value=String(n/(el.dataset.eok?100:1)); el.dispatchEvent(new Event('input',{bubbles:true}));
    el.scrollIntoView({block:'nearest'});
  }
});
