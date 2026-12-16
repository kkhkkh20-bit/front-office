/* Local review of the floating player's draft. The engine still owns all edits,
   including the exact internal (unrounded) ratings used by presets. */
function ppPresetRows(p,k){
  const values=edrPresetP(p,k), rows=[];
  const add=(label,from,to,rating=false)=>{
    if(to==null||from===to)return;
    if(rating){
      const a=dv(from), b=dv(to);
      if(a===b)return;
      from=a; to=b;
    }
    rows.push({label,from,to});
  };
  add('나이',p.age,values.age);
  add('잠재력',p.pot,values.pot,true);
  for(const [key,to] of Object.entries(values.r||{}))add(EDR_RL[key],p.r[key],to,true);
  if(values.injClear)add('부상',edrInjState(p)+(p.injOut>0?' 남음':''),'회복');
  add('피로',Math.round(p.fat||0),values.fat);
  if(values.pers)add(edtLabel('pers.pro'),edrPersOf(p).pro,values.pers.pro);
  return rows;
}
function ppReviewRows(P,p,preset){
  if(preset)return Object.hasOwn(EDR_QUICK,preset)?edrQuickRows(p,preset):ppPresetRows(p,preset);
  const rows=edtDiff(P.pend);
  if(P.arsChg){
    const before=edrArsenalOf(p), after=ppArsReal(P,p);
    const err=edrArsenalErr(p,after);
    const summary=(a,stf,normalized)=>{
      const ratios=[a.fbU,...a.list.map(x=>x.u)];
      const use=normalized?edrArsNorm(ratios):ratios;
      return [Math.round(a.velo)+'km/h','직구 '+use[0]+'%',...a.list.map((x,i)=>`${x.k} ${dv(x.q+stf)}점 · ${use[i+1]}%`)].join(' / ');
    };
    rows.push({k:'arsenal',label:'구종',from:summary(before,p.r.stf,false),
      to:err?'입력 확인':summary(after,ppDraftStf(P,p),true),err});
  }
  return rows;
}
function ppReviewKey(p,rows,preset){
  return JSON.stringify([G.year,G.day,p.id,p.team,p.name,rows,p.mil,G.contract?.done,G.contract?.neg?.[p.id],preset==='calm'?edrCalmKey(p):null]);
}
function ppShowReview(P,preset){
  const p=G.players[P.id];
  if(!p||edrLockWhy())return;
  const rows=ppReviewRows(P,p,preset);
  if(!rows.length){ P.msg='바꿀 값이 없습니다.'; P.bad=false; ppDraw(); return; }
  P.review={preset,key:ppReviewKey(p,rows,preset),rows};
  ppDraw();
}
function ppReviewHtml(P,p){
  const {rows,preset}=P.review, title=preset?EDR_QUICK[preset]||EDR_PRESETS[preset]:'변경 확인';
  const notice=G.edited&&(typeof editorUsed!=='function'||editorUsed(G))?'이 저장에는 이미 편집 표시가 있습니다.':
    '능력·계약 등을 적용하면 래더와 프런트컵에 참가할 수 없습니다. 되돌려도 편집 표시는 남습니다.';
  const special=[
    preset==='calm'?'진행 중인 약속과 구단의 트레이드 등록은 유지됩니다. 출전 기회 등에 따라 불만이 다시 생길 수 있습니다.':'',
    (preset==='milDone'||preset==='milExempt')&&milServing(p)?'오늘 복무가 끝납니다. 이미 복무한 기간은 연봉 계산에 반영됩니다.':
      (preset==='milDone'||preset==='milExempt'||rows.some(d=>d.k==='mil'))&&p.mil&&!p.mil.done&&!p.mil.exempt?'현재 병역 일정이 변경됩니다.':'',
    (preset==='milDone'||preset==='milExempt')&&G.contract?.neg?.[p.id]?.mil&&!G.contract.done&&!p.ext&&!p.extNext?'병역으로 보류한 연봉 협상도 다시 열립니다.':'',
    rows.some(d=>d.k==='rsTenure')?'로스터 시작 전 현 구단 경력을 고칩니다. 프랜차이즈 지정과 샐러리캡 반영액이 달라질 수 있습니다.':'',
    rows.some(d=>d.k==='team')?'소속이 바뀌면 등록과 라인업도 재정리됩니다.':'',
    rows.some(d=>d.k==='clrStats')?'선수 기록을 지웁니다. 먼저 파일을 백업해 두세요.':''
  ].filter(Boolean).join(' ');
  return `<div class="edr-ppw edr-fw"><div class="edr-pp pp-review" role="dialog" aria-modal="false" aria-label="${esc(p.name)} 변경 확인" data-stop="1">
    <header class="pp-h" data-drag="1"><div><div class="eyebrow">적용 전 미리보기</div><h2 class="sec">${esc(p.name)} · ${esc(title)}</h2></div><button type="button" class="x" data-a="ppReviewCancel" aria-label="돌아가기">×</button></header>
    <div class="pp-body">${rows.map(d=>`<div class="pp-row${d.err?' pp-invalid':''}"><span><b>${esc(d.label)}</b>
      <span class="pp-g">${esc(d.from===''||d.from==null?'없음':d.from)}</span> → <strong>${esc(d.to===''||d.to==null?'빈칸':d.to)}</strong>
      ${d.err?`<span class="bad">${esc(d.err)}</span>`:''}</span>
      ${preset?'':`<button class="btn" data-a="ppReviewDrop" data-v="${esc(d.k)}" aria-label="${esc(d.label)} 변경 제외">제외</button>`}</div>`).join('')}</div>
    <div class="pp-msg">${special} ${notice}</div>
    <footer class="pp-f"><button class="btn" data-a="ppReviewCancel">${preset?'취소':'돌아가기'}</button>
    <span class="pp-sp"></span><button class="btn primary" data-a="ppConfirm"${rows.some(d=>d.err)?' disabled':''}>${rows.length}개 변경 적용</button></footer>
    </div></div>`;
}
function ppDraftStf(P,p){
  const value=P.pend[p.id]?.['r.stf'];
  return value==null?p.r.stf:edtUnDv(value);
}
function ppCommit(P,p,ars){
  const fields=P.pend[p.id]||{}, keys=['patchEdits'], teams=[];
  if(fields.team!=null){
    if(p.team!=null)teams.push(p.team);
    if(fields.team!==EDT_FA)teams.push(+fields.team);
    keys.push('lineup','trnI','contract','offers','optLed','moves','chron','clubHist');
  }
  const names=fields.name?[[p.id,p.name,fields.name]]:null;
  const r=edrWithUndo(`${p.name} 편집`,[p.id],teams,()=>{
    const applied=edtCount(P.pend)?edtApply(p.team??EDT_FA,P.pend):{};
    if(applied.err||!ars)return applied;
    return edrArsenal(p.id,ars);
  },{keys,names});
  if(!r.err&&(fields.sal||fields.team||fields.rsTenure!=null))r.warn=edrCapWarn(p);
  return r;
}
Object.assign(A,{
  ppReview(){ const P=UI.edrPP; if(P)ppShowReview(P); },
  ppReviewCancel(){ const P=UI.edrPP; if(P){ P.review=null; ppDraw(); } },
  ppReviewDrop(k){
    const P=UI.edrPP;
    if(!P?.review||P.review.preset)return;
    if(k==='arsenal'){ P.arsChg=false; P.ars=null; }
    else { edtUndo(P.pend,P.id,k); delete P.cell[P.id+'|'+k]; }
    P.review=null;
    if(edtCount(P.pend)||P.arsChg)ppShowReview(P); else ppDraw();
  },
  ppConfirm(){
    const P=UI.edrPP, p=P&&G.players[P.id];
    if(!p||!P.review||edrLockWhy()||!edrAcked())return;
    const {preset,key}=P.review;
    if(ppReviewKey(p,ppReviewRows(P,p,preset),preset)!==key){
      P.review=null; P.bad=true; P.msg='선수 상태가 바뀌었습니다. 다시 확인해 주세요.'; ppDraw(); return;
    }
    if(!preset){ A.ppApply(); return; }
    const r=Object.hasOwn(EDR_QUICK,preset)?edrQuickApply(P.id,preset):edrPreset(P.id,preset);
    P.review=null; P.msg=r.err||`${EDR_QUICK[preset]||EDR_PRESETS[preset]} 적용 완료`; P.bad=!!r.err;
    if(!r.err){ P.ars=null; edrFlAfter(); }
    ppDraw();
  }
});

/* Club and staff fields live in their form until Apply. Keep that DOM in place while
   reviewing, including the text of invalid inputs and the user's scroll position. */
function flFormChanges(){
  return [...document.querySelectorAll('#edr-fl .edr-fl-body :is([data-o],[data-patch-field])')]
    .filter(el=>el.value!==(el.dataset.o??el.defaultValue));
}
function flFormControls(){
  const review=flQ('[data-a="flReview"]'), apply=flQ('[data-a="flApply"]');
  if(!review||!apply)return;
  const fields=flFormChanges(), n=fields.length;
  const reviewing=!!flQ('.fl-review');
  review.hidden=!n;
  review.textContent=reviewing?'돌아가기':'변경 보기';
  apply.textContent=n?`적용(${n}칸)`:'적용';
  apply.disabled=!n;
  const undo=flQ('.pp-f :is([data-a="flUndo"],[data-a="flReset"])');
  if(undo){
    const last=edrStack()[0];
    undo.disabled=!n&&!last;
    undo.dataset.a=n?'flReset':'flUndo';
    undo.textContent=n?'입력 취소':last?'되돌리기: '+last.label:'되돌리기';
    undo.title=undo.textContent;
  }
}
function flPrepareForm(el){
  const bar=el.querySelector('.edr-bar');
  if(!bar)return;
  if(UI.edrFl?.k==='club')flFinancePrepare(el,bar);
  for(const sel of bar.querySelectorAll('select'))sel.setAttribute('aria-label',sel.dataset.edr==='flStaff'?'편집할 스태프':'편집할 구단');
  const headings=[...el.querySelectorAll('.edr-fl-body h3.edr-h')];
  if(headings.length){
    const jump=document.createElement('select');
    jump.setAttribute('aria-label','구단 항목으로 이동');
    jump.add(new Option('항목 바로가기',''));
    for(const [i,h] of headings.entries()){
      const text=h.firstChild.textContent.trim();
      jump.add(new Option(text==='돈'?'자금·예산':text,String(i)));
    }
    jump.onchange=()=>{
      if(jump.value==='')return;
      const heading=headings[+jump.value], body=bar.closest('.pp-body');
      const diff=heading.getBoundingClientRect().top-bar.getBoundingClientRect().bottom;
      body.scrollTop+=diff/uiZ()-8;
      jump.value='';
    };
    bar.classList.add('fl-jump'); bar.appendChild(jump);
  }
  const body=el.querySelector('.edr-fl-body');
  const mark=e=>{
    if(!e.target.matches('[data-o],[data-patch-field]'))return;
    flFinanceText(e.target);
    flQ('.pp-msg')?.remove();
    if(UI.edrFl)UI.edrFl.msg='';
    e.target.classList.toggle('chg',e.target.value!==(e.target.dataset.o??e.target.defaultValue));
    flFormControls();
  };
  body.oninput=body.onchange=mark;
  flFormControls();
}
function flInputReview(){
  const body=flQ('.edr-fl-body'), fields=flFormChanges();
  if(!body||!fields.length)return;
  const review=document.createElement('div');
  review.className='pp-body pp-review fl-review';
  const rows=fields.map((el,i)=>{
    const k=el.dataset.edr, unit=['cash','pay','sign','ops','debt','acct','bud'].includes(k)?'백만 원':'';
    const title=el.closest('label')?.firstChild.textContent.trim()||k;
    const show=v=>{
      const text=el.options?[...el.options].find(o=>o.value===v)?.textContent:v;
      if(!text)return '빈칸';
      if(!unit)return text;
      const n=flMoneyValue(el,v);
      if(!Number.isFinite(n))return '입력 확인 · '+text;
      const base=n.toLocaleString('ko-KR')+unit;
      if(k==='bud'||k==='acct')return flMan(n)+' ('+base+')';
      return el.dataset.eok?flEok(n)+' ('+base+')':base+' ('+flEok(n)+')';
    };
    return `<div class="pp-row"><span><b>${esc(title)}</b><span class="pp-g">${esc(show(el.dataset.o??el.defaultValue))}</span> → <strong>${esc(show(el.value))}</strong></span>
      <button class="btn" data-a="flDrop" data-v="${i}" aria-label="${esc(title)} 변경 제외">제외</button></div>`;
  });
  review.innerHTML=`<h3 class="edr-h">적용 전 입력값 확인</h3>${rows.join('')}<p class="pp-g">능력·계약·재정 등을 변경하면 편집 표시가 남습니다. 허용 범위를 벗어난 값은 적용 시 조정되거나 거절됩니다.</p>`;
  body.after(review); body.hidden=true;
  flFormControls(); edrFlPlace(body.closest('.edr-fw'));
}
Object.assign(A,{
  flReview(){
    if(!UI.edrFl||UI.edrFl.batch||edrLockWhy())return;
    const review=flQ('.fl-review');
    if(!review){ flInputReview(); return; }
    review.remove();
    const body=flQ('.edr-fl-body');
    body.hidden=false; flFormControls(); edrFlPlace(body.closest('.edr-fw'));
  },
  flDrop(v){
    if(!flQ('.fl-review'))return;
    const el=flFormChanges()[+v]; if(!el)return;
    el.value=el.dataset.o??el.defaultValue; el.classList.remove('chg'); flFinanceText(el);
    A.flReview(); if(flFormChanges().length)flInputReview();
  },
  flReset(){
    if(!UI.edrFl||UI.edrFl.batch||edrLockWhy())return;
    for(const el of flFormChanges()){
      el.value=el.dataset.o??el.defaultValue; el.classList.remove('chg'); flFinanceText(el);
    }
    if(flQ('.fl-review'))A.flReview();
    flQ('.pp-msg')?.remove(); flFormControls();
  }
});
