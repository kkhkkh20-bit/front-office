/* ===== Floating editor window (owner 12-13: FM in-game editor; the screen underneath stays) =====
   - One window at a time: player (72i UI.edrPP, #edr-pp) or club/staff (UI.edrFl, #edr-fl). PC: draggable by its header, position kept
     for the session (UI.edrFlPos). Phone (<=700px): bottom sheet. No dimmed backdrop; the page keeps its scroll and re-renders after 적용.
   - Openers (easy/normal and consented saves only; edrLockWhy keeps hard/ladder/online closed):
     top-bar pencil -> entity of the current screen (edrLockEnt), right-click (PC) / long-press (phone) on a player, staff or club link -> small
     '편집' menu, roster '편집' toggle (G.cfg.edrRos, per save) -> clicking a roster player opens the player window.
   - Edits only through existing paths: player = 72i (edtApply/edrArsenal/edrPlayer), club = edrTeam/edrRetNo/edrClubPreset, staff = patchStaffEditUndo;
     all inside edrWithUndo where the sheet editor uses it. No engine rule here. */
const EDR_FL_PHONE=700;
const edrFlPhone=()=>typeof innerWidth!=='undefined'&&innerWidth<=EDR_FL_PHONE;
const edrAcked=()=>!!(G&&G.cfg&&G.cfg.edrAck);
/* entity refs: 'p:<pid>' player, 'c:<tid>' club, 's:<tid>:<staff id>' staff (id may be '' = first staff of the club) */
function edrStaffRow(tid,sid){ const L=patchStaffRows().filter(r=>r.club===tid); return (sid==null||sid===''?L[0]:L.find(r=>String(r.p.id)===String(sid)))||null; }
function edrStaffRef(ref){ /* person card ref (data-a="person") -> staff ref, or null for people the editor cannot change (owner, reporter, agent...) */
  let x=null; try{ x=personX(ref); }catch(e){} const pid=x&&x.av&&x.av.pid; if(pid==null)return null;
  const row=patchStaffRows().find(r=>String(r.p.id)===String(pid)); return row?`s:${row.club}:${row.p.id}`:null; }
function edrLockEnt(){ if(!G||!UI)return null;
  if(UI.sheet!=null&&G.players[UI.sheet])return 'p:'+UI.sheet;
  if(typeof edrWorldHere==='function'){
    const ref=edrWorldHere(); if(ref||UI.tab==='club'&&UI.clubExt)return ref;
  }
  if(UI.person){ const r=edrStaffRef(UI.person); if(r)return r; }
  // An overseas GM's squad screen shows that club, not the former domestic one.
  const job=typeof ovgmJob==='function'&&ovgmJob();
  if(job&&UI.tab==='roster')return edrWorld.clubRef(job.lg,job.c)||null;
  if(UI.tab==='club'){ const t=UI.clubInspect!=null&&G.teams[UI.clubInspect]?UI.clubInspect:G.user; return 'c:'+t; }
  if(UI.tab==='roster'){ const t=UI.rosterTeam!=null&&G.teams[UI.rosterTeam]?UI.rosterTeam:G.user; return 'c:'+t; }
  if(UI.tab==='staff')return `s:${G.user}:`;
  return null; }
/* the element's entity: player rows/links, person cards of staff, club links */
const EDR_CLUB_ACTS=new Set(['lteamGo','lteam','tpOpen','scnClub','tpartnerGo','teamInspect','clubInspect']);
function edrElEnt(t){ const el=t&&t.closest&&t.closest('[data-a]'); if(!el||el.closest('#edr-pp,#edr-fl,#edr-menu,#edr-cx'))return null; const a=el.dataset.a, v=el.dataset.v;
  if(typeof edrWorldLink==='function'){ const ref=edrWorldLink(a,v); if(ref)return ref; }
  if(a==='player'&&v!=null&&G.players[+v])return 'p:'+(+v);
  if(a==='person'&&v)return edrStaffRef(v);
  if(EDR_CLUB_ACTS.has(a)&&v!=null&&G.teams[+v])return 'c:'+(+v);
  return null; }
function edrEntName(ref){ const [k,a,...parts]=String(ref).split(':'), b=parts.join(':');
  if(k==='p')return G.players[+a]?.name||''; if(k==='c')return G.teams[+a]?tnick(+a):'';
  if(k!=='s'&&typeof edrWorld!=='undefined')return edrWorld.view(ref)?.name||'';
  const r=edrStaffRow(+a,b); return r?r.p.name:''; }
/* ---------- window frame: position + drag ---------- */
function edrFlPlace(el){ const w=el&&el.querySelector('.edr-pp'); if(!w)return;
  if(typeof edrFinder!=='undefined')edrFinder.fit();
  if(edrFlPhone()){ w.style.left=w.style.top=w.style.maxHeight=''; return; }
  const P=UI.edrFlPos; if(!P){ w.style.left=w.style.top=w.style.maxHeight=''; return; }
  const z=uiZ(), W=innerWidth/z, H=innerHeight/z;
  // Re-measure at the natural height on every open. Dragging cannot hide the close button or the footer.
  w.style.maxHeight=(H-16)+'px';
  const x=clamp(P.x,8,Math.max(8,W-w.offsetWidth-8)), y=Math.round(clamp(P.y,8,Math.max(8,H-w.offsetHeight-8)));
  w.style.left=Math.round(x)+'px'; w.style.top=y+'px';
  // Inline errors and hints can grow without a redraw. Keep their extra height inside the window.
  w.style.maxHeight=(H-y-8)+'px';
}
if(typeof document!=='undefined'){
  document.addEventListener('pointerdown',e=>{ if(edrFlPhone()||e.button!==0)return; const h=e.target.closest&&e.target.closest('.edr-fw [data-drag]'); if(!h||e.target.closest('button,input,select,textarea,a,label'))return;
    const w=h.closest('.edr-pp'); if(!w)return; const r=w.getBoundingClientRect(), dx=e.clientX-r.left, dy=e.clientY-r.top; e.preventDefault(); w.classList.add('drag');
    const mv=ev=>{ UI.edrFlPos={x:(ev.clientX-dx)/uiZ(),y:(ev.clientY-dy)/uiZ()}; edrFlPlace(w.parentElement); };
    const up=()=>{ w.classList.remove('drag'); removeEventListener('pointermove',mv); removeEventListener('pointerup',up); removeEventListener('pointercancel',up); };
    addEventListener('pointermove',mv); addEventListener('pointerup',up); addEventListener('pointercancel',up); });
  addEventListener('resize',()=>{ for(const id of ['edr-pp','edr-fl']){ const el=document.getElementById(id); if(el)edrFlPlace(el); } }); }
/* ---------- club / staff window ---------- */
const EDR_FL_TEAMK=()=>['nick','disp','abbr','c1','c2','c3','cash','sign','pay','ops','trust','sup','debt','tpop','sponX','pName','pHealth','oName','oAge','cName','cAge','gRank','gFan',...FACK.map(k=>'fac.'+k)]; /* same keys as 72b edrApply (team) */
const EDR_FL_ACT={edrRnAdd:'flRnAdd',edrRnDel:'flRnDel',edrClubPresetA:'flClubPre',edrUndoA:'flUndo'};
function flClubHtml(F){ let h=edrTeamView({tid:F.tid}); for(const [a,b] of Object.entries(EDR_FL_ACT))h=h.split(`data-a="${a}"`).join(`data-a="${b}"`); return h; }
function flStaffHtml(F){ const t=G.teams[F.tid]||G.teams[G.user], rows=patchStaffRows().filter(r=>r.club===t.id), row=F.sid==null?rows[0]:rows.find(r=>String(r.p.id)===String(F.sid));
  return `<div class="row edr-bar">${edrSel('flClub',t.id,G.teams.map(c=>[c.id,tfull(c)]))}${row?edrSel('flStaff',row.p.id,rows.map(r=>[r.p.id,r.role+' · '+r.p.name])):''}</div>`+
    (!row?'<p class="pp-g">편집할 스태프가 없습니다.</p>':`<div class="edr-grid2">${patchInput('name','이름',row.p.name)}${patchInput('face','얼굴 번호 (0~39)',row.p.patchFace??'','number')}${patchStaffAbilities(row)}</div>${patchScoutRatings(row)}`); }
function flHtml(){ const F=UI.edrFl; if(F?.k==='world')return flWorldHtml(F); if(!F||!G.teams[F.tid])return ''; const club=F.k==='club', last=edrStack()[0];
  const batch=club&&typeof edrFinder!=='undefined'?edrFinder.controls(F):'';
  const name=club?tfull(G.teams[F.tid]):(edrStaffRow(F.tid,F.sid)?.p.name||'스태프');
  return `<div class="edr-ppw edr-fw"><div class="edr-pp edr-flw" role="dialog" aria-modal="false" aria-label="${esc(name)} 편집" data-stop="1">
    <header class="pp-h" data-drag="1" title="${edrFlPhone()?'':'머리줄을 끌어 옮길 수 있습니다'}"><div><div class="eyebrow">에디터 · ${club?'구단 재정·운영'+uidTag('C',F.tid):'스태프 편집'+uidTag('P',edrStaffRow(F.tid,F.sid)?.p)}</div><h2 class="sec">${esc(name)}</h2></div><button class="x" data-a="flClose" aria-label="닫기">×</button></header>
    <nav class="subtabs pp-tabs" aria-label="편집 대상">${A.edrFind?'<button data-a="edrFind">대상 찾기</button>':''}<button data-a="flKind" data-v="club" class="${club?'on':''}">구단</button><button data-a="flKind" data-v="staff" class="${club?'':'on'}">스태프</button>${club&&A.efRoster?'<button data-a="efRoster">선수단</button>':''}</nav>
    <div class="pp-body edr-fl-body">${batch}${F.batch?'':club?flClubHtml(F):flStaffHtml(F)}</div>
    ${F.msg?`<div class="pp-msg${F.bad?' bad':''}" role="status">${esc(F.msg)}</div>`:''}
    ${F.batch?"":`<footer class="pp-f"><button class="btn" data-a="flUndo"${last?'':' disabled'}>${last?'되돌리기: '+esc(last.label):'되돌리기'}</button><span class="pp-sp"></span><button class="btn" data-a="flReview" hidden>변경 보기</button><button class="btn" data-a="flClose">닫기</button><button class="btn primary" data-a="flApply">적용</button></footer>`}</div></div>`; }
function flDraw(){ if(typeof document==='undefined')return; let el=document.getElementById('edr-fl');
  if(!UI.edrFl){ if(el)el.remove(); return; } if(!el){ el=document.createElement('div'); el.id='edr-fl'; document.body.appendChild(el); }
  const sc=el.querySelector('.pp-body'), F=UI.edrFl;
  const key=[F.k,F.tid,F.sid,F.ref,F.batch?.k].join('|'), y=sc?.dataset.view===key?sc.scrollTop:0;
  el.innerHTML=flHtml();
  const staff=el.querySelector('[data-edr="flStaff"]');
  if(staff)UI.edrFl.sid=staff.value;
  if(typeof flPrepareForm==='function'&&!F.batch)flPrepareForm(el);
  const b=el.querySelector('.pp-body'); if(b){ b.dataset.view=[F.k,F.tid,F.sid,F.ref,F.batch?.k].join('|'); b.scrollTop=y; } edrFlPlace(el); }
function flClose(){ UI.edrFl=null; flDraw(); }
/* after an edit: same screen, same scroll (render keeps reading position), open sheet redrawn, window redrawn */
function edrFlAfter(){ try{ save(); }catch(e){} try{ render(); }catch(e){} try{ renderSheet(); }catch(e){} }
function edrDraftDirty(ignoreNumber=false){
    if(UI.edrPP&&(edtCount(UI.edrPP.pend)||UI.edrPP.arsChg))return true;
    return [...document.querySelectorAll('#edr-fl [data-o],#edr-fl [data-patch-field],#edr-fl [data-rn]')]
      .some(e=>!(ignoreNumber&&e.hasAttribute('data-rn'))&&
        (e.type==='checkbox'?e.checked!==e.defaultChecked:e.value!==(e.dataset.o??e.defaultValue)));
  }
function edrMayLeave(){
  return !edrDraftDirty()||confirm('적용하지 않은 변경이 있습니다. 변경을 버리고 계속할까요?');
}
function flSay(r,ok){
  const F=UI.edrFl; if(!F)return;
  F.msg=r?.err||ok; F.bad=!!r?.err;
  if(!F.bad)edrFlAfter();
  // Invalid fields belong to the live form. Redrawing it would erase all other input too.
  const footer=flQ('.pp-f');
  if(F.bad&&footer){
    let msg=flQ('.pp-msg');
    if(!msg){ msg=document.createElement('div'); footer.before(msg); }
    msg.setAttribute('role','alert'); msg.className='pp-msg bad'; msg.textContent=F.msg;
    return;
  }
  flDraw();
}
const flQ=s=>document.querySelector('#edr-fl '+s);
/* ---------- open by entity ---------- */
function edrEntOpen(ref){ if(edrLockWhy()){ toast(edrLockWhy()); return false; }
  if(!edrAcked()){ UI.edrMenu={at:Date.now(),ref}; edrMenuDraw(); return false; } /* first use: the consent box under the pencil (72i) */
  const [k,a,...parts]=String(ref||'').split(':'), b=parts.join(':');
  if(k==='p'&&G.players[+a]){
    if(G.players[+a].ovRecruit&&typeof edrWorld!=='undefined'){
      const full=edrWorld.playerRef(+a); if(full&&full!==ref)return flWorldOpen(full);
    }
    return A.edrPP(+a)!==false;
  }
  if(['op','oc','of','oa','hs','ha','hf'].includes(k))return flWorldOpen(ref);
  if(k==='s'&&b&&!edrStaffRow(+a,b)){ toast('스태프 소속이 바뀌었습니다. 다시 검색해 주세요.'); return false; }
  if((k==='c'||k==='s')&&G.teams[+a]){
    const F=UI.edrFl;
    if(F&&F.tid===+a&&(k==='c'?F.k==='club':F.k==='staff'&&(!b||String(F.sid)===b))){
      UI.edrMenu=null; edrMenuDraw(); return true;
    }
    if(!edrMayLeave())return false;
    if(UI.edrPP)ppClose(); UI.edrMenu=null; edrMenuDraw(); UI.edrFl={k:k==='c'?'club':'staff',tid:+a,sid:b||null,msg:'',bad:false}; flDraw();
    const f=document.querySelector('#edr-fl .pp-tabs .on'); if(f)try{ f.focus({preventScroll:true}); }catch(e){} return true; }
  return false; }
/* ---------- right-click / long-press menu ---------- */
let edrPress=null;
function edrPressOff(){ if(edrPress){ clearTimeout(edrPress.t); edrPress=null; } }
// Player IDs and club IDs recur across saves. Detach the draft and the body-level windows
// together, without restoring focus to the previous game or redrawing its sheet.
function edrWindowSync(changed){
  if(changed)UI.edrFlPos=null;
  if(typeof edrFinder!=='undefined')edrFinder.sync(changed);
  if(!UI.edrPP&&!UI.edrFl&&!UI.edrMenu&&!UI.edrCx&&!edrPress&&!UI._edrLpEat)return;
  if(!changed&&G&&!UI.title&&!edrLockWhy())return;
  edrPressOff();
  UI.edrPP=null; UI.edrFl=null; UI.edrMenu=null; UI.edrCx=null; UI._edrLpEat=0;
  if(typeof document!=='undefined')for(const id of ['edr-pp','edr-fl','edr-menu','edr-cx'])document.getElementById(id)?.remove();
}
function cxClose(){ UI.edrCx=null; const el=typeof document!=='undefined'&&document.getElementById('edr-cx'); if(el)el.remove(); }
function cxOpen(ref,x,y){ if(typeof document==='undefined')return; cxClose(); UI.edrCx={ref}; const el=document.createElement('div'); el.id='edr-cx'; el.className='edr-dd edr-cx'; el.setAttribute('role','menu');
  const n=edrEntName(ref); el.innerHTML=`<button role="menuitem" class="edr-dd-i" data-a="edrCxGo" data-v="${esc(ref)}"><b>편집</b><span>${esc(n)}</span></button>`; document.body.appendChild(el);
  const r=el.getBoundingClientRect(); el.style.left=Math.round(clamp(x,4,innerWidth-r.width-4))+'px'; el.style.top=Math.round(clamp(y,4,innerHeight-r.height-4))+'px';
  const b=el.querySelector('button'); if(b)try{ b.focus({preventScroll:true}); }catch(e){} }
if(typeof document!=='undefined'){
  document.addEventListener('contextmenu',e=>{ if(!G||!G.players||UI.title||edrLockWhy()||e.shiftKey)return; const ref=edrElEnt(e.target); if(!ref)return; e.preventDefault(); cxOpen(ref,e.clientX,e.clientY); });
  /* long-press (touch): 550 ms without moving; the click that follows the lift is swallowed */
  document.addEventListener('touchcancel',edrPressOff,{passive:true});
  document.addEventListener('touchstart',e=>{ edrPressOff(); if(!G||!G.players||UI.title||e.touches.length!==1||edrLockWhy())return; const ref=edrElEnt(e.target); if(!ref)return; const t=e.touches[0];
    edrPress={x:t.clientX,y:t.clientY,t:setTimeout(()=>{ if(!edrPress)return; edrPress.fired=true; UI._edrLpEat=Date.now(); cxOpen(ref,edrPress.x,edrPress.y+12); try{ navigator.vibrate&&navigator.vibrate(10); }catch(x){} },550)}; },{passive:true});
  document.addEventListener('touchmove',e=>{ const t=e.touches[0]; if(edrPress&&t&&Math.hypot(t.clientX-edrPress.x,t.clientY-edrPress.y)>10)edrPressOff(); },{passive:true});
  document.addEventListener('touchend',()=>{ if(edrPress&&!edrPress.fired)edrPressOff(); else edrPress=null; },{passive:true});
  document.addEventListener('click',e=>{ if(UI._edrLpEat&&Date.now()-UI._edrLpEat<900&&!e.target.closest('#edr-cx')){ UI._edrLpEat=0; e.preventDefault(); e.stopPropagation(); } },true);
  document.addEventListener('pointerdown',e=>{ if(UI.edrCx&&!e.target.closest('#edr-cx'))cxClose(); },true);
  document.addEventListener('keydown',e=>{ if(e.key!=='Escape')return; if(UI.edrCx){ e.stopPropagation(); cxClose(); return; } if(UI.edrFl&&!UI.edrMenu){ e.stopPropagation(); e.preventDefault(); A.flClose(); } },true);
  addEventListener('scroll',()=>{ if(UI.edrCx)cxClose(); },{capture:true,passive:true});
  document.addEventListener('change',e=>{ const el=e.target; if(!el||!el.dataset||!UI.edrFl||!el.closest('#edr-fl'))return; const F=UI.edrFl, k=el.dataset.edr;
    if(!['tt','flClub','flStaff'].includes(k))return;
    if(!edrMayLeave()){ el.value=String(k==='flStaff'?F.sid:F.tid); return; }
    if(k==='flStaff')F.sid=el.value; else { F.tid=+el.value; F.sid=null; }
    F.msg=''; flDraw(); }); }
/* roster '편집' toggle (per save) */
const edrRosOn=()=>!!(G&&G.cfg&&G.cfg.edrRos)&&!edrLockWhy();
function edrRosBtn(cls=''){ const on=edrRosOn(); return `<button type="button" class="btn small rcnt-ed r-edit${cls}${on?' on':''}" data-a="edrRosTog" aria-pressed="${on}" title="${on?'편집 켜짐: 선수를 누르면 편집 창이 열립니다. 다시 누르면 끕니다.':'편집을 켜면 선수를 누를 때 편집 창이 열립니다.'}">편집</button>`; }
Object.assign(A,{
  edrEnt(v){ edrEntOpen(v); },
  edrCxGo(v){ cxClose(); edrEntOpen(v); },
  edrRosTog(){ if(edrLockWhy()){ toast(edrLockWhy()); return; } if(!edrAcked()){ UI.edrMenu={at:Date.now(),roster:true}; edrMenuDraw(); return; }
    G.cfg.edrRos=!G.cfg.edrRos; if(!G.cfg.edrRos)delete G.cfg.edrRos; save(); render(); toast(G.cfg.edrRos?'편집 켜짐: 선수를 누르면 편집 창이 열립니다.':'편집을 껐습니다.'); },
  flClose(){ if(UI.edrFl?.batch)A.efCancel(); else if(flQ('.fl-review'))A.flReview(); else if(edrMayLeave())flClose(); },
  flKind(v){ const F=UI.edrFl; if(!F||F.k==='world'||v===F.k||!edrMayLeave())return; F.batch=null; F.k=v==='staff'?'staff':'club'; F.msg=''; flDraw(); },
  flApply(){ const F=UI.edrFl; if(!F||F.batch||edrLockWhy()||!edrAcked())return;
    if(F.k==='world')return flWorldApply(F);
    if(flQ('.fl-review'))A.flReview();
    if([...document.querySelectorAll('#edr-fl [data-rn]')].some(el=>el.value.trim())){
      flSay({err:'영구결번은 ‘영구결번 지정’으로 따로 적용하세요. 다른 값을 먼저 적용하려면 결번 입력란을 비워 주세요.'}); return;
    }
    if(F.k==='club'){ const P={}; for(const k of EDR_FL_TEAMK()){ const el=flQ(`[data-edr="${k}"]`); if(!el)continue; const v=el.type==='checkbox'?(el.checked||undefined):el.value!==(el.dataset.o??el.value)?el.value:undefined; if(v!==undefined)P[k]=v; }
      { const el=flQ('[data-edr="owner"]'); if(el&&el.value!==el.dataset.o)P.owner=el.value; } { const el=flQ('[data-edr="price"]'); if(el&&el.value!==el.dataset.o)P.price=+el.value; }
      if(!Object.keys(P).length){ F.msg='바꾼 칸이 없습니다.'; F.bad=false; flDraw(); return; }
      const issue=typeof flFinanceCheck==='function'?flFinanceCheck(F,P):'';
      if(issue){ flSay({err:issue}); return; }
      const tid=F.tid, r=edrWithUndo(`${tnick(tid)} 구단 편집`,[],[tid], ()=>edrTeam(tid,P),{keys:['ownership','bLocks','bLock','tnOld','patchEdits']}); flSay(r,r.txt?'적용했습니다: '+r.txt:'적용했습니다.'); return; }
    const row=edrStaffRow(F.tid,F.sid); if(!row){ toast('스태프를 다시 선택해 주세요.'); return; } const fields=Object.fromEntries([...document.querySelectorAll('#edr-fl [data-patch-field]')].filter(el=>el.value!==el.defaultValue).map(el=>[el.dataset.patchField,el.value]));
    if(!Object.keys(fields).length){ F.msg='바꾼 칸이 없습니다.'; F.bad=false; flDraw(); return; }
    const data={abilities:{}}; if(Object.hasOwn(fields,'name'))data.name=fields.name; if(Object.hasOwn(fields,'face'))data.face=fields.face===''?null:+fields.face;
    for(const [k,v] of Object.entries(fields))if(k.startsWith('ability-'))data.abilities[k.slice(8)]=v;
    F.sid=row.p.id; const r=patchStaffEditUndo(row,data); flSay(r,r.n?'스태프 정보를 적용했습니다.':'바뀐 값이 없습니다.'); },
  flRnAdd(v){
    if(!UI.edrFl||+v!==UI.edrFl.tid||edrLockWhy()||!edrAcked())return;
    if(edrDraftDirty(true)){ toast('결번 입력란을 비우고 다른 구단 변경을 먼저 적용해 주세요.'); return; }
    const q=k=>flQ(`[data-rn="${k}"]`); const r=edrRetNo(+v,{no:q('no')?q('no').value:'',name:q('name')?q('name').value:''}); flSay(r,r.txt||''); },
  flRnDel(v){ const [tid,no]=String(v).split(':').map(Number);
    if(!UI.edrFl||tid!==UI.edrFl.tid||edrLockWhy()||!edrAcked())return;
    if(edrDraftDirty()){ toast('구단 변경을 먼저 적용해 주세요.'); return; }
    if(!confirm(`${tnick(tid)}의 ${no}번 영구결번을 해제할까요? 해제는 되돌릴 수 없습니다.`))return;
    const r=edrRetNo(tid,{del:no}); flSay(r,r.txt||''); },
  flClubPre(v){ const F=UI.edrFl; if(!F||edrLockWhy()||!edrAcked())return;
    if(edrDraftDirty()){ toast('구단 변경을 먼저 적용해 주세요.'); return; }
    const age=!UI.edrAgeOff, note=(v==='even'?'모든 구단의 선수 능력치를 리그 평균 쪽으로 절반씩 조정합니다.':`${tnick(F.tid)} 선수들의 능력치와 잠재력을 ${age?'평균 ':''}3씩 ${v==='cut'?'내립니다':'올립니다'}.`)+(age?' 나이·성장 여유에 따라 선수마다 폭이 다릅니다.':'');
    if(!confirm(note+' 편집 표시가 남습니다. 적용할까요?'))return;
    const r=edrClubPreset(v,F.tid,{age}); flSay(r,r.txt||''); },
  flUndo(){ if(edrLockWhy()||!edrMayLeave())return; const r=edrUndoLast(); if(UI.edrFl)flSay(r,r.err?'':`되돌렸습니다: ${r.label}`); else { toast(r.err||`되돌렸습니다: ${r.label}`); if(!r.err)edrFlAfter(); } }
});
/* roster toggle on: a click on a roster table player opens the window instead of the player page */
(function(){ const wrap=()=>{ const f=A.player; if(!f||f._edrRos)return; const g=function(v,el){ if(edrRosOn()&&UI.tab==='roster'&&el&&el.closest&&(el.closest('#app .sqt')||el.closest('#app .roster-list'))&&!G.unemp&&(UI.rosterTeam??G.user)===G.user&&G.players[+v]?.team===G.user)return edrEntOpen('p:'+(+v)); return f.apply(this,arguments); }; g._edrRos=true; A.player=g; };
  wrap(); if(typeof setTimeout==='function')setTimeout(wrap,0); })();
