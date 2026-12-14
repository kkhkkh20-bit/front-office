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
  if(values.injClear)add('부상',p.injOut+'일 남음','회복');
  add('피로',Math.round(p.fat||0),values.fat);
  if(values.pers)add(edtLabel('pers.pro'),edrPersOf(p).pro,values.pers.pro);
  return rows;
}
function ppReviewRows(P,p,preset){
  if(preset)return ppPresetRows(p,preset);
  const rows=edtDiff(P.pend);
  if(P.arsChg){
    const before=edrArsenalOf(p), after=ppArsReal(P,p);
    const summary=a=>[a.velo+'km/h','직구 '+a.fbU+'%',...a.list.map(x=>`${x.k} ${dv(x.q+(a===before?p.r.stf:ppDraftStf(P,p)))}점 · ${x.u}%`)].join(' / ');
    rows.push({k:'arsenal',label:'구종',from:summary(before),to:summary(after),err:edrArsenalErr(p,after)});
  }
  return rows;
}
function ppReviewKey(p,rows){
  return JSON.stringify([G.year,G.day,p.team,p.name,rows]);
}
function ppShowReview(P,preset){
  const p=G.players[P.id];
  if(!p||edrLockWhy())return;
  const rows=ppReviewRows(P,p,preset);
  if(!rows.length){ P.msg='바꿀 값이 없습니다.'; P.bad=false; ppDraw(); return; }
  P.review={preset,key:ppReviewKey(p,rows),rows};
  ppDraw();
}
function ppReviewHtml(P,p){
  const {rows,preset}=P.review, title=preset?EDR_PRESETS[preset]:'변경 확인';
  const notice=G.edited?'이 저장에는 이미 편집 표시가 있습니다.':
    '능력·계약 등을 적용하면 래더와 프런트컵에 참가할 수 없습니다. 되돌려도 편집 표시는 남습니다.';
  const special=rows.some(d=>d.k==='team')?'소속을 바꾸면 등록과 라인업도 재정리됩니다.':'';
  return `<div class="edr-ppw edr-fw"><div class="edr-pp pp-review" role="dialog" aria-modal="false" aria-label="${esc(p.name)} 변경 확인" data-stop="1">
    <header class="pp-h" data-drag="1"><div><div class="eyebrow">적용 전 미리보기</div><h2 class="sec">${esc(p.name)} · ${esc(title)}</h2></div><button type="button" class="x" data-a="ppReviewCancel" aria-label="돌아가기">×</button></header>
    <div class="pp-body">${rows.map(d=>`<div class="pp-row"><span><b>${esc(d.label)}</b>
      <span class="pp-g">${esc(d.from||'없음')}</span> → <strong>${esc(d.to||'빈칸')}</strong>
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
  if(!r.err&&(fields.sal||fields.team))r.warn=edrCapWarn(p);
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
    if(ppReviewKey(p,ppReviewRows(P,p,preset))!==key){
      P.review=null; P.bad=true; P.msg='선수 상태가 바뀌었습니다. 다시 확인해 주세요.'; ppDraw(); return;
    }
    if(!preset){ A.ppApply(); return; }
    const r=edrPreset(P.id,preset);
    P.review=null; P.msg=r.err||`${EDR_PRESETS[preset]} 설정을 적용했습니다.`; P.bad=!!r.err;
    if(!r.err){ P.ars=null; edrFlAfter(); }
    ppDraw();
  }
});
