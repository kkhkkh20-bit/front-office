/* 스카우트팀장 배치 제안 상자: 시기에 맞는 배치안, 한 번에 적용, 계속 맡기기 */
function scoutChiefBox(){ const c=scoutChief(); if(!c)return ''; const P=scoutPlan(); const mv=P.filter(x=>x.move); const sea=scoutDraftSea()?'드래프트 시즌 · 아마추어 우선':'외국인·FA 시즌 · 해외·프로 우선';
  return `<div class="schief"><div class="row between"><b>스카우트팀장 ${esc(c.name)} ${'★'.repeat(effSkill(c))}</b><label class="small schief-auto"><input type="checkbox" data-a="scoutAuto" ${G.scoutAuto?'checked':''}> 팀장에게 맡기기</label></div>
    <p class="small">${sea}</p>
    ${G.scoutAuto?'<p class="small muted">팀장이 시기에 맞게 배치하고 있습니다. 매달 1일 알아서 조정하므로 따로 승인하지 않아도 됩니다.</p>':mv.length?`<ul class="small">${mv.map(x=>{ const or=x.s.role||'am', ok=x.s.region; const still=G.scouts.some(o=>o!==x.s&&(o.role||'am')===or&&o.region===ok&&!mv.some(m=>m.s===o))||mv.some(m=>m.role===or&&m.key===ok);
      return `<li>${esc(x.s.name)}: ${esc(scoutSlotTxt(or,ok))} → <b>${esc(scoutSlotTxt(x.role,x.key))}</b> <span class="muted">${esc(x.why)}</span><br><span class="muted">비는 곳: ${still?'없음(다른 스카우트가 맡음)':`${esc(scoutSlotTxt(or,ok))} 관찰 공백`} · 적응: ${dmd(G.day+30)}까지 정확도 한 단계 낮게 일함</span></li>`; }).join('')}</ul><button class="btn small primary" data-a="scoutPlanGo">제안대로 배치(${mv.length}명)</button>`:'<p class="small muted">지금 배치가 팀장 생각과 같습니다.</p>'}</div>`; }
Object.assign(A,{ scoutPlanGo(v){ if(v){ for(const x of String(v).split('|')){ const [id,r,k]=x.split(':'); assignScout(id,r,k); } } else scoutPlanApply(false); save(); render(); } /* 메일 승인은 메일에 적힌 사람만 옮긴다(검수 11-09e #21) */, scoutAuto(v,el){ autoSet('scout',!G.scoutAuto); save(); render(); }, /* 권한 화면과 같은 길: 배치와 출장을 함께(사용자 11-17) */
  /* PC 스카우팅 센터·데이터 허브(34b_staff_fm.js): 선택 상자 대신 버튼으로 배치·역할을 바꾼다 */
  scSel(v){ UI.scSel=UI.scSel===v?null:v; render(); }, scMove(v){ const [id,r,k]=String(v).split(':'); assignScout(id,r,k); UI.scSel=null; save(); render(); },
  anaRoleB(v){ const [id,r]=String(v).split(':'); setAnaRole(id,r); UI.anlMenu=null; save(); render(); } });

// Pending UI edits are bound to one save and day. Preview runs only existing deterministic setters.
let scDraft=null,scDraftViewing=false;
function scDraftCurrent(){
  if(scDraftViewing)return scDraft;
  if(scDraft&&(scDraft.game!==G||scDraft.day!==G.day||scDraft.tid!==G.user))scDraft=null;
  return scDraft;
}
function scDraftRun(op){
  const [v,w]=op.args;
  if(op.a==='scMove'){const [id,r,k]=v.split(':');return assignScout(id,r,k);}
  if(op.a==='sbMove'){const [id,k]=v.split('|');return sbAssign(id,'am',k);}
  if(op.a==='sbFinal')return sbAssign(v,w,op.args[2]);
  if(op.a==='sbWhere'){const s=G.scouts.find(x=>x.id===v);return s?sbAssign(v,s.role||'am',w):'스카우트를 찾을 수 없습니다.';}
  if(op.a==='sbRole'){const s=G.scouts.find(x=>x.id===v);if(!s)return '스카우트를 찾을 수 없습니다.';let k=w==='intl'?sbSideKey(s):REG.includes(s.region)?s.region:REG[0];return sbAssign(v,w,k);}
  if(op.a==='scHomeAuto'){scHomeAuto();return '';}
  if(op.a==='scoutPlanGo'){if(v){for(const x of v.split('|')){const [id,r,k]=x.split(':');const e=assignScout(id,r,k);if(e)return e;}}else scoutPlanApply(false);return '';}
  if(op.a==='scoutAuto'){autoSet('scout',v);return '';}
  if(op.a==='scgdSet'){scgdSet(v,w);return '';}
  if(op.a==='setIntl'){const [r,l]=v.split(':');return scNetSet(G.user,r,+l);}
  if(op.a==='intlFocus'){setIntlFocus(v,w);return '';}
}
function scDraftPreview(ops){
  const live=G,copy=JSON.parse(JSON.stringify(G));
  try{
    G=copy;
    return withRng(rngHash('scoutDraft',G.year,G.day,JSON.stringify(ops)),()=>{
    const y=scNetYear(),cost=()=>scNetKeys().reduce((n,r)=>n+(scNetRecord(G.user,y)?.cost[r]??INET[intlNet(r)].c),0),before=cost();
    for(const op of ops){const err=scDraftRun(op);if(err)return {err};}
    return {copy,cost:cost()-before,total:cost(),year:y};
    });
  }finally{G=live;}
}
function scDraftStage(a,args){
  const d=scDraftCurrent()||{game:G,day:G.day,tid:G.user,ops:[]};
  if(a==='sbRole'||a==='sbWhere'){
    const scout=(d.preview?.copy.scouts||G.scouts).find(s=>s.id===args[0]);
    if(!scout)return;
    const role=a==='sbRole'?args[1]:scout.role||'am';
    const key=a==='sbWhere'?args[1]:role==='intl'?sbSideKey(scout):REG.includes(scout.region)?scout.region:REG[0];
    args=[scout.id,role,key];a='sbFinal';
  }
  let key=a+':'+args[0];
  if(a==='scMove')key='scout:'+String(args[0]).split(':')[0];
  if(a==='sbMove')key='scout:'+String(args[0]).split('|')[0];
  if(a==='sbFinal')key='scout:'+args[0];
  if(a==='setIntl')key='net:'+String(args[0]).split(':')[0];
  if(['scHomeAuto','scoutPlanGo','scoutAuto'].includes(a))key=a;
  const reset=a==='setIntl'&&+String(args[0]).split(':')[1]===intlNet(String(args[0]).split(':')[0]);
  const ops=d.ops.filter(o=>o.key!==key).concat(reset?[]:[{a,args,key}]);
  const p=scDraftPreview(ops);
  if(p.err){toast(p.err);render();return;}
  const changed=Object.keys(p.copy).some(k=>JSON.stringify(p.copy[k])!==JSON.stringify(G[k]));
  scDraft=changed?{...d,ops,preview:p}:null;
  UI.scSel=null;render();
}
/* Commit the pending batch. Returns false (and toasts) when it cannot be applied. */
function scDraftCommit(){const d=scDraftCurrent();if(!d)return true;const p=scDraftPreview(d.ops);if(p.err){toast(p.err);return false;}
    // Merge only fields changed by the existing setters. Save once after the whole batch.
    for(const k of new Set([...Object.keys(G),...Object.keys(p.copy)])){if(!(k in p.copy))delete G[k];else if(JSON.stringify(p.copy[k])!==JSON.stringify(G[k]))G[k]=p.copy[k];}
  scDraft=null;save();toast('스카우트 변경을 확정했습니다.');return true;}
/* Cafe 12-14: OK on leave used to DISCARD the batch, so a 3->0 network change silently vanished. Now OK = commit and go, Cancel = stay. */
function scDraftLeaveOk(){const d=scDraftCurrent();if(!d)return true;
  if(!window.confirm(`확정하지 않은 스카우트 변경 ${d.ops.length}건이 있습니다.\n\n확인: 확정하고 이동\n취소: 이 화면에 머물기 (버리려면 '되돌리기')`))return false;
  return scDraftCommit();}
function scDraftBar(){
  const d=scDraftCurrent();if(!d)return '';
  const names={scMove:'배치',sbMove:'지역 배치',sbRole:'역할',sbWhere:'담당',sbFinal:'배치',scHomeAuto:'고향 우선 배치',scoutPlanGo:'팀장 제안',scoutAuto:'팀장 위임',scgdSet:'국내 목표',setIntl:'정보망 단계',intlFocus:'해외 목표'};
  const rows=d.ops.map(o=>{const s=G.scouts?.find(s=>s.id===o.args[0]||s.id===String(o.args[0]).split(/[:|]/)[0]);let detail=o.args.join(' → ');
    if(o.a==='sbFinal')detail=scoutSlotTxt(o.args[1],o.args[2]);
    if(o.a==='scMove'){const [,role,key]=o.args[0].split(':');detail=scoutSlotTxt(role,key);}
    if(o.a==='setIntl'){const [r,lv]=o.args[0].split(':');detail=(r==='dom'?'국내':IREG[r]?.l||r)+' '+lv+'단계';}
    if(o.a==='scoutAuto')detail=o.args[0]?'맡기기':'직접 배치';
    return esc((s?s.name+' · ':'')+names[o.a]+' · '+detail);});
  return `<section class="card sc-draft" aria-live="polite"><div class="row between"><b>변경 ${d.ops.length}건</b><span class="row"><button class="btn primary" data-a="scDraftApply">확정</button><button class="btn" data-a="scDraftUndo">되돌리기</button></span></div><div>${rows.join('<br>')}</div><p>추가 확정 비용 ${money(d.preview.cost)} · ${d.preview.year}년 정보망 총비용 ${money(d.preview.total)}</p></section>`;
}
Object.assign(A,{
  scDraftUndo(){scDraft=null;render();},
  scDraftApply(){if(scDraftCommit())render();}
});
// Capture before the shared action dispatcher so all entry points use one pending batch.
window.addEventListener('click',e=>{
  const el=e.target.closest?.('[data-a]');if(!el||el.disabled)return;
  const a=el.dataset.a;
  if(a==='opt'&&el.dataset.k==='sAssign'){e.preventDefault();e.stopImmediatePropagation();scDraftStage('scMove',[el.dataset.x+':'+el.dataset.v]);return;}
  const staged=['scMove','sbMove','scHomeAuto','scoutPlanGo','scoutAuto','setIntl','scgdOff'];
  if(staged.includes(a)&&!['SELECT'].includes(el.tagName)){
    e.preventDefault();e.stopImmediatePropagation();
    if(a==='scoutAuto')scDraftStage(a,[!(scDraftCurrent()?.preview.copy.scoutAuto??G.scoutAuto)]);
    else if(a==='scgdOff')scDraftStage('scgdSet',['off']);
    else scDraftStage(a,[el.dataset.v||'']);return;
  }
  if(scDraftCurrent()&&!['scSel','sbHi','scDraftApply','scDraftUndo'].includes(a)&&!['SELECT','INPUT'].includes(el.tagName)){
    if(!scDraftLeaveOk()){e.preventDefault();e.stopImmediatePropagation();render();return;}
  }
},true);
window.addEventListener('change',e=>{
  const el=e.target,a=el.dataset?.a;
  if(!['sAssign','sbRole','sbWhere','scgdSet','intlFocus','scoutAuto'].includes(a))return;
  e.stopImmediatePropagation();
  if(a==='sAssign')scDraftStage('scMove',[el.dataset.v+':'+el.value]);
  else if(a==='scoutAuto')scDraftStage(a,[el.checked]);
  else scDraftStage(a,a==='scgdSet'?[el.dataset.k,el.value]:a==='intlFocus'?[el.dataset.r,el.value]:[el.dataset.v,el.value]);
},true);
window.addEventListener('beforeunload',e=>{if(scDraftCurrent()){e.preventDefault();e.returnValue='';}});

/* Cafe 12-14 (다다고): the reassignment lock reads the committed scout, not the preview copy.
   Staging a role change marks the copy as just moved, which used to lock that scout's area select too. */
function scLockWhy(s){ if(scDraftViewing&&scDraft&&s){ const o=(scDraft.game.scouts||[]).find(x=>x.id===s.id); if(o)return scMoveWhy(o); } return scMoveWhy(s); }
function scDraftView(fn){
  const d=scDraftCurrent();if(!d)return fn();const live=G;
  try{G=d.preview.copy;scDraftViewing=true;return withRng(rngHash('scoutDraftView',G.year,G.day),fn);}
  finally{G=live;scDraftViewing=false;}
}
function scDraftLeave(){return scDraftLeaveOk();}
for(const name of ['go','tab','itab','inbox','fmBack','fmForward','adv']){
  const run=A[name];if(run)A[name]=function(...args){if(scDraftLeave())return run.apply(this,args);};
}
window.addEventListener('keydown',e=>{if(scDraftCurrent()&&(e.key==='Escape'||e.altKey&&e.key==='ArrowLeft')){if(!scDraftLeave()){e.preventDefault();e.stopImmediatePropagation();}else render();}},true);
window.addEventListener('popstate',e=>{if(scDraftCurrent()&&!scDraftLeave()){e.stopImmediatePropagation();try{foGuardPush();}catch(_){} }},true);
