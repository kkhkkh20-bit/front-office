/* ===== Top-bar editor lock (owner 12-12: players could not find the editor) =====
   One button in the top icon row (PC) and in the phone menu. Easy/normal: open lock, opens the existing
   editor sheet (72b_editor.js A.edrOpen) on the section that matches the screen being shown. Hard (edrWhy)
   or a ladder/online screen: closed lock, tooltip only, no action. UI only: no new edit path. */
const EDR_LOCK_MSG='에디터는 쉬움·보통 난이도에서만 쓸 수 있습니다';
/* ladder/online screens: user ladder tab, settings › 래더, 프런트컵, 단장 대전 builder */
function edrLockOnline(){ if(!UI)return false; if(UI.lad)return true; const t=UI.tab; if(t==='uld')return true;
  try{ if(t==='cfg'&&curSub('cfg')==='uld')return true; if(t==='club'&&curSub('club')==='cup')return true; }catch(e){} return false; }
function edrLockWhy(){ if(typeof G==='undefined'||!G||!G.players)return EDR_LOCK_MSG; if(edrWhy())return EDR_LOCK_MSG; if(edrLockOnline())return EDR_LOCK_MSG; return ''; }
const EDR_LOCK_HOME='이 화면에 맞는 편집 칸이 없어 에디터 첫 화면(선수 능력 표)을 열었습니다. 위 탭에서 구단·스태프·리그·구단 이름 편집으로 옮길 수 있습니다.';
/* screen -> editor section. v: an edrOpen value; tid: team shown on the grid; note: shown at the top of the sheet */
function edrLockTarget(){ const t=UI.tab; let sub=''; try{ sub=SUBS[t]?curSub(t):''; }catch(e){}
  if(UI.sheet!=null&&G.players[UI.sheet])return {v:'p:'+UI.sheet,note:''}; /* player sheet / full profile open */
  if(t==='roster'){ const tid=UI.rosterTeam??G.user; return {v:'grid',tid:G.teams[tid]?tid:G.user,note:''}; }
  if(t==='club'){ if(['fin','spon','inv','owner'].includes(sub))return {v:'team',note:''};
    if(['info','share'].includes(sub))return {v:'identity',note:''}; return {v:'team',note:'구단 화면에 맞춰 구단 편집(자금·예산·구단주 신뢰·티켓 가격)을 열었습니다.'}; }
  if(t==='staff'){ if(['train','med'].includes(sub))return {v:'grid',note:''}; return {v:'staff',note:''}; }
  if(t==='trade'||t==='transfer')return {v:'grid',note:'선수 이름을 누르면 그 선수의 능력·계약·소속을 고칠 수 있습니다.'};
  if(t==='league')return {v:'identity',note:''};
  return {v:'grid',note:EDR_LOCK_HOME}; }
const EDR_LOCK_ICO={open:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.6-1.8"/></svg>',
  shut:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>'};
/* PC top bar icon (same look as the other .fm-i icons) */
function edrLockIco(){ const why=edrLockWhy(), on=!!UI.edr;
  const l=why?EDR_LOCK_MSG:'에디터 · 지금 화면에 맞는 편집 열기 (Shift+E)';
  return `<button class="fm-i edr-lock${why?' shut':''}${on?' on':''}" data-a="edrLock" aria-label="${l}" title="${l}"${why?' aria-disabled="true"':''}>${why?EDR_LOCK_ICO.shut:EDR_LOCK_ICO.open}</button>`; }
/* phone menu row */
function edrLockMenuBtn(){ const why=edrLockWhy();
  return `<button class="btn block edr-lock-m${why?' shut':''}" data-a="edrLock" style="margin-top:8px"${why?` title="${EDR_LOCK_MSG}" aria-disabled="true"`:''}>${why?EDR_LOCK_ICO.shut:EDR_LOCK_ICO.open} ${why?EDR_LOCK_MSG:'에디터 · 지금 화면에 맞는 편집 열기'}</button>`; }
Object.assign(A,{
  edrLock(){ if(edrLockWhy())return; /* closed lock: tooltip only */
    const g=edrLockTarget(), ret={sheet:UI.sheet!=null&&G.players[UI.sheet]?UI.sheet:null};
    if(UI.menu)UI.menu=false;
    A.edrOpen(g.v); const E=UI.edr; if(!E)return;
    if(g.tid!=null&&E.v==='grid')E.tid=g.tid;
    E.ret=ret; if(g.note){ E.msg=g.note; E.bad=false; }
    renderSheet(); }
});
