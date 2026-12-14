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
  if(UI.sheet!=null&&G.players[UI.sheet])return {v:'pp:'+UI.sheet,note:''}; /* player sheet / full profile open -> one-modal player editor (owner 12-12 FM-style) */
  if(t==='roster'){ const tid=UI.rosterTeam??G.user; return {v:'grid',tid:G.teams[tid]?tid:G.user,note:''}; }
  if(t==='club'){ if(['fin','spon','inv','owner'].includes(sub))return {v:'team',note:''};
    if(['info','share'].includes(sub))return {v:'identity',note:''}; return {v:'team',note:'구단 화면에 맞춰 구단 편집(자금·예산·구단주 신뢰·티켓 가격)을 열었습니다.'}; }
  if(t==='staff'){ if(['train','med'].includes(sub))return {v:'grid',note:''}; return {v:'staff',note:''}; }
  if(t==='trade'||t==='transfer')return {v:'grid',note:'선수 이름을 누르면 그 선수의 능력·계약·소속을 고칠 수 있습니다.'};
  if(t==='league')return {v:'identity',note:''};
  return {v:'grid',note:EDR_LOCK_HOME}; }
/* owner 12-12: the editor entry is a pencil (FM-style top bar); shut = pencil with a slash */
const EDR_LOCK_ICO={open:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
  shut:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M3 3l18 18"/></svg>'};
/* Keep the same entry in the PC toolbar and the phone's first group of shortcuts. */
function edrLockButton(phone){
  const why=edrLockWhy(), icon=why?EDR_LOCK_ICO.shut:EDR_LOCK_ICO.open;
  const title=edrLockOnline()?'온라인 대회와 래더에서는 편집할 수 없습니다.':why||'에디터 · 이 화면 편집 (Shift+E) · 대상 찾기 (Shift+F2)';
  const cls=phone?'menu-q edr-lock-m':'btn edr-lock';
  return `<button type="button" class="${cls}${why?' shut':''}" data-a="edrLock" aria-label="${title}" title="${title}"${why?' aria-disabled="true"':''}>${icon}<span>에디터</span></button>`;
}
function edrLockIco(){ return edrLockButton(false); }
function edrLockMenuBtn(){ return edrLockButton(true); }
Object.assign(A,{
  edrLock(){
    if(edrLockWhy()){ if(UI.menu&&typeof toast==='function')toast(edrLockOnline()?'온라인 대회와 래더에서는 편집할 수 없습니다.':EDR_LOCK_MSG); return; }
    if(UI.menu){ UI.menu=false; renderSheet(); }
    if(UI.edrMenu){ A.edrMenuClose(); return; }
    const ent=typeof edrLockEnt==='function'?edrLockEnt():null;
    if(ent){ edrEntOpen(ent); return; }
    if(A.edrFind){ A.edrFind(); return; }
    UI.edrMenu={at:Date.now()}; if(typeof edrMenuDraw==='function')edrMenuDraw();
  },
  edrMenuGo(v){ if(edrLockWhy())return; UI.edrMenu=null; if(typeof edrMenuDraw==='function')edrMenuDraw();
    const g=v&&v!=='main'?{v:String(v),note:''}:edrLockTarget(), ret={sheet:UI.sheet!=null&&G.players[UI.sheet]?UI.sheet:null};
    if(g.v.startsWith('pp:')&&typeof A.edrPP==='function'){ A.edrPP(+g.v.slice(3)); return; } /* player: modal over the player sheet (72i) */
    if(UI.edrPP||UI.edrFl){
      if(!edrMayLeave())return;
      if(UI.edrPP)ppClose(); else flClose();
    }
    if(UI.menu)UI.menu=false;
    A.edrOpen(g.v); const E=UI.edr; if(!E)return;
    if(g.tid!=null&&E.v==='grid')E.tid=g.tid;
    E.ret=ret; if(g.note){ E.msg=g.note; E.bad=false; }
    // edrOpen just focused and highlighted the requested row. Rebuilding would drop both.
    if(!g.v.startsWith('tbl:'))renderSheet(); }
});
