/* ===== Editor views '선수 정보 표' (UI.edr.v 'prof') and '구단 표' ('clubs') (owner 12-13 roster-edit; engine 22g_editor_profile) =====
 - Both open on every difficulty (edrOpen lets them through on 어려움) and skip the editor's first-use confirm: profile and club
   identity edits never mark the save. Editor columns (투타·포지션·소속) are read-only until the confirm and on 어려움 (prfLocked).
 - Cells carry data-pc ('id|key', players) or data-ck ('tid|key', clubs); the 72g handlers only watch data-tc, so the two tables do
   not mix. Typing updates the cell classes, the change list (#pft-diff) and the apply button in place: no re-render while typing
   (IME safe). Enter = next row, Tab = next cell, a multi-cell clipboard block fills down/right from the focused cell.
 - 사진 column opens the existing per-player photo dialog (71b phMenu); photos are not stored here. */
const PRF_DL={area:AREA_K,hand:PRF_HANDS,pos:EDR_POS.map(x=>POSK[x])};
const PRF_NUM=new Set(['no','ht','wt']);
const PRF_TIP={name:`${COSM_NAME_MAX}자까지. 기록·명단은 새 이름으로 보입니다.`,no:'0~99. 같은 구단 선수와 겹치거나 영구결번이면 적용되지 않습니다.',bd:'월·일만 바꿉니다(3-15, 3월 15일, 2001-03-15 모두 됨). 태어난 해는 나이를 따릅니다.',
  ht:'150~215cm',wt:'50~150kg',area:AREA_K.join(', '),school:'14자까지',hand:PRF_HANDS.join(', '),pos:'타자만. '+EDR_POS.map(x=>POSK[x]).join(', '),team:'다른 구단이나 자유계약으로 옮깁니다.'};
const PRF_HELP='Enter는 아래 칸, Tab은 옆 칸으로 갑니다. 엑셀·구글 시트에서 한 열(또는 여러 칸)을 복사한 뒤 표의 첫 칸을 누르고 붙여 넣으면 그 칸부터 아래로 채웁니다. 고친 칸은 아래 변경 목록에 쌓이고 적용을 눌러야 게임에 들어갑니다. 이름·등번호·생일·키·몸무게·고향·출신 학교는 모든 난이도에서 바꿀 수 있고 래더 등록에 영향이 없습니다. 투타·포지션·소속은 쉬움·보통 난이도 에디터에서만 바꿀 수 있고, 적용하면 그 저장은 래더에서 빠집니다.';
const CLB_HELP='구단 이름·별칭·약칭과 주색·보조색, 모자 글자를 한 표에서 고칩니다. 색은 #12ab34처럼 넣습니다. 모자 글자는 영문·숫자 1~2자(예: DC)이고 비우면 자동 글자를 씁니다. 구단 이름을 비우면 연고지+별칭, 약칭을 비우면 별칭을 씁니다. 겹치는 이름이 있으면 아무것도 적용하지 않습니다. 모든 난이도에서 쓸 수 있고 래더 등록에 영향이 없습니다.';
function prfSt(S){ const T=S.pf??={tid:S.tid??G.user,pend:{},cell:{}}; if(T.tid!==EDT_FA&&!G.teams[T.tid])T.tid=G.user??0; return T; }
function clbSt(S){ return S.cf??={pend:{},cell:{}}; }
const prfQ=s=>document.querySelector('#sheet '+s);
function prfInput(T,p,k){ const lock=prfLocked(p,k), key=p.id+'|'+k, has=!!(T.pend[p.id]&&Object.hasOwn(T.pend[p.id],k)), v=has?T.pend[p.id][k]:prfCell(p,k), lab=prfLabel(k);
  if(lock)return `<span class="pft-ro" title="${esc(lock)}">${esc(prfShow(k,prfCell(p,k))||'-')}</span>`;
  const err=T.cell[key]||(has?prfErr(p,k,v,T.pend)||(k==='no'?prfNoDup(T.pend)[p.id]||'':''):''), cls=`pft-c pft-${k}${has?' chg':''}${err?' bad':''}`, bad=err?` aria-invalid="true" title="${esc(err)}"`:'';
  if(k==='team')return `<select class="${cls}" data-pc="${key}" aria-label="${esc(p.name)} 소속"${bad}>${G.teams.map(t=>`<option value="${t.id}"${String(t.id)===v?' selected':''}>${esc(tnick(t))}</option>`).join('')}<option value="${EDT_FA}"${v===EDT_FA?' selected':''}>자유계약</option></select>`;
  return `<input class="${cls}" data-pc="${key}" value="${esc(v)}"${PRF_DL[k]?` list="pft-l-${k}"`:''}${PRF_NUM.has(k)?' inputmode="numeric"':''} aria-label="${esc(p.name+' '+lab)}"${bad} autocomplete="off" spellcheck="false">`; }
function prfDiffHtml(T,D,undo){ const n=D.length;
  const rows=D.map(d=>{ const e=T.cell[d.id+'|'+d.k]||d.err; return `<li class="${e?'bad':''}"><span><b>${esc(d.name)}</b> ${esc(d.label)} ${esc(d.from||'빈칸')} → ${esc(d.to||'빈칸')}${e?` <em>${esc(e)}</em>`:''}</span><button class="btn" data-a="${undo}" data-v="${d.id}|${esc(d.k)}" aria-label="${esc(d.name+' '+d.label)} 되돌리기">되돌리기</button></li>`; }).join('');
  return `<div class="edt-dh"><b>변경 ${n}건</b>${n?`<button class="btn" data-a="${undo}" data-v="">모두 지우기</button>`:''}</div>${n?`<ul class="edt-dl">${rows}</ul>`:''}`; }
function prfView(S){ const T=prfSt(S), tid=T.tid, L=prfRows(tid), cols=PRF_COLS; T.ids=L.map(p=>p.id); T.cols=cols.map(c=>c[0]);
  const club=`<label class="edt-club">구단 <select data-pf="tid" aria-label="구단">${G.teams.map(t=>`<option value="${t.id}"${String(t.id)===String(tid)?' selected':''}>${esc(tfull(t))}${t.id===G.user?' (우리 구단)':''}</option>`).join('')}<option value="${EDT_FA}"${tid===EDT_FA?' selected':''}>무적·자유계약 선수</option></select></label>`;
  const lists=Object.entries(PRF_DL).map(([k,a])=>`<datalist id="pft-l-${k}">${a.map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`).join('');
  const head=`<tr><th class="pft-ph">사진</th>${cols.map(([k,l])=>`<th class="${k==='name'?'edt-pin':''}" title="${esc(l+': '+(PRF_TIP[k]||''))}">${esc(l)}</th>`).join('')}</tr>`;
  const row=p=>`<tr data-row="${p.id}"><td class="pft-ph"><button type="button" class="pft-av" data-a="phMenu" data-v="p:${p.id}" title="사진 바꾸기" aria-label="${esc(p.name)} 사진 바꾸기">${avImg(p)}</button></td>${cols.map(([k])=>`<td class="${k==='name'?'edt-pin':''}">${prfInput(T,p,k)}</td>`).join('')}</tr>`;
  return `<div class="pft"><div class="row pft-bar">${club}<span class="edt-g">${L.length}명</span>${hiI(PRF_HELP)}</div>${lists}
    ${L.length?`<div class="tw edt-tw pft-tw" data-tw-scroll><table class="tbl edt-t pft-t"><thead>${head}</thead><tbody>${L.map(row).join('')}</tbody></table></div>`:'<div class="edt-g">이 구단에 선수가 없습니다.</div>'}
    <section class="edt-diff pft-diff" id="pft-diff" aria-live="polite">${prfDiffHtml(T,prfDiff(T.pend),'prfUndo')}</section></div>`; }
const prfFootH=(n,a,u,label)=>`<div class="row edr-foot pft-foot"><button class="btn primary" data-a="${a}"${n?'':' disabled'}>적용 (변경 ${n}건)</button><button class="btn" data-a="${u}"${label?'':' disabled'} title="${esc(label?'마지막 적용 되돌리기: '+label:'되돌릴 적용이 없습니다.')}">되돌리기</button></div>`;
const prfFoot=S=>prfFootH(edtCount(prfSt(S).pend),'prfApply','prfUndoLast',prfUndoLabel(PRF_UNDO));
function clbInput(C,t,k){ const key=t.id+'|'+k, has=!!(C.pend[t.id]&&Object.hasOwn(C.pend[t.id],k)), v=has?C.pend[t.id][k]:clbCell(t,k), err=C.cell[key]||(has?clbErr(t,k,v):''), col=k==='c1'||k==='c2';
  return `${col?`<span class="pft-sw" style="background:${/^#[0-9a-f]{6}$/i.test(v)?v:'transparent'}" aria-hidden="true"></span>`:''}<input class="pft-c pft-${k}${has?' chg':''}${err?' bad':''}" data-ck="${key}" value="${esc(v)}" aria-label="${esc(tfull(t)+' '+clbLabel(k))}"${k==='capText'?` maxlength="3" placeholder="${esc(kitCapAutoText(t))}"`:''}${err?` aria-invalid="true" title="${esc(err)}"`:''} autocomplete="off" spellcheck="false">`; }
function clbView(S){ const C=clbSt(S); C.ids=G.teams.map(t=>t.id); C.cols=CLB_COLS.map(c=>c[0]);
  const D=clbDiff(C.pend);
  return `<div class="pft"><div class="row pft-bar"><b>${G.teams.length}개 구단</b>${hiI(CLB_HELP)}</div>
    <div class="tw edt-tw pft-tw" data-tw-scroll><table class="tbl edt-t pft-t"><thead><tr><th class="pft-ph">로고</th>${CLB_COLS.map(([k,l])=>`<th>${esc(l)}</th>`).join('')}</tr></thead>
    <tbody>${G.teams.map(t=>`<tr data-row="${t.id}"><td class="pft-ph">${badge(t.id,20)}</td>${CLB_COLS.map(([k])=>`<td>${clbInput(C,t,k)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    ${C.err?`<p class="small bad pft-error" role="status">${esc(C.err)}</p>`:''}<section class="edt-diff pft-diff" id="pft-diff" aria-live="polite">${prfDiffHtml(C,D,'clbUndo')}</section></div>`; }
const clbFoot=S=>prfFootH(edtCount(clbSt(S).pend),'clbApply','clbUndoLast',prfUndoLabel(CLB_UNDO));
// A number or team change can fix a different row. The inputs and change list recalculate
// number errors from the complete pending table. Keep preflight errors on unrelated cells.
function prfEdited(S,T){
  for(const key in T.cell)if(key.endsWith('|no'))delete T.cell[key];
  if(S.bad){ S.msg=''; S.bad=false; prfQ('.edr-msg.bad')?.remove(); }
  if(T.err){ T.err=''; prfQ('.pft-error')?.remove(); }
}
/* in-place refresh after typing */
function prfRefresh(S){ const club=S.v==='clubs', T=club?clbSt(S):prfSt(S), d=document.getElementById('pft-diff'); if(d)d.innerHTML=prfDiffHtml(T,club?clbDiff(T.pend):prfDiff(T.pend),club?'clbUndo':'prfUndo');
  const b=prfQ(`[data-a="${club?'clbApply':'prfApply'}"]`); if(b){ const n=edtCount(T.pend); b.disabled=!n; b.textContent=`적용 (변경 ${n}건)`; } }
function prfTyped(el){ const S=UI.edr; if(!S)return; const club=!!el.dataset.ck, raw=el.dataset.ck||el.dataset.pc, i=raw.indexOf('|'), id=+raw.slice(0,i), k=raw.slice(i+1);
  if(club){ const C=clbSt(S), t=G.teams[id]; if(!t)return; clbSet(C.pend,id,k,el.value); delete C.cell[raw]; prfEdited(S,C); const has=!!(C.pend[id]&&Object.hasOwn(C.pend[id],k)), e=has?clbErr(t,k,C.pend[id][k]):'';
    el.classList.toggle('chg',has); el.classList.toggle('bad',!!e); if(e){ el.title=e; el.setAttribute('aria-invalid','true'); } else { el.removeAttribute('title'); el.removeAttribute('aria-invalid'); }
    const sw=el.previousElementSibling; if(sw&&sw.classList.contains('pft-sw')){ const v=clbNorm(k,el.value); sw.style.background=/^#[0-9a-f]{6}$/i.test(v)?v:'transparent'; } prfRefresh(S); return; }
  const T=prfSt(S), p=G.players[id]; if(!p)return; prfSet(T.pend,id,k,el.value); delete T.cell[raw]; prfEdited(S,T);
  const dup=prfNoDup(T.pend);
  /* number duplicates can appear or clear on other rows: recheck every visible number cell */
  document.querySelectorAll('#sheet [data-pc$="|no"]').forEach(c=>{ const cid=+c.dataset.pc.split('|')[0], q=G.players[cid]; if(!q)return; const h=!!(T.pend[cid]&&Object.hasOwn(T.pend[cid],'no')), e=h?(prfErr(q,'no',T.pend[cid].no,T.pend)||dup[cid]||''):'';
    if(c===el||h||c.classList.contains('bad')){ c.classList.toggle('chg',h); c.classList.toggle('bad',!!e); if(e){ c.title=e; c.setAttribute('aria-invalid','true'); } else { c.removeAttribute('title'); c.removeAttribute('aria-invalid'); } } });
  if(k!=='no'){ const has=!!(T.pend[id]&&Object.hasOwn(T.pend[id],k)), e=has?prfErr(p,k,T.pend[id][k],T.pend):''; el.classList.toggle('chg',has); el.classList.toggle('bad',!!e); if(e){ el.title=e; el.setAttribute('aria-invalid','true'); } else { el.removeAttribute('title'); el.removeAttribute('aria-invalid'); } }
  prfRefresh(S); }
function prfFocus(attr,key){ const el=prfQ(`[${attr}="${CSS.escape(key)}"]`); if(!el)return false; el.focus({preventScroll:true}); try{ el.scrollIntoView({block:'nearest',inline:'nearest'}); }catch(e){} try{ if(el.select)el.select(); }catch(e){} return true; }
/* Enter: same column, next row (Shift: up), read-only cells skipped. Tab: next editable cell (Shift: back). */
function prfMove(el,dir,down){ const S=UI.edr, attr=el.dataset.ck?'data-ck':'data-pc', raw=el.dataset.ck||el.dataset.pc, i=raw.indexOf('|'), id=+raw.slice(0,i), k=raw.slice(i+1), V=attr==='data-ck'?clbSt(S):prfSt(S);
  if(down){ let r=V.ids.indexOf(id); for(;;){ r+=dir; if(r<0||r>=V.ids.length)return false; if(prfFocus(attr,V.ids[r]+'|'+k))return true; } }
  const all=[...document.querySelectorAll(`#sheet [${attr}]`)], n=all[all.indexOf(el)+dir]; if(!n)return false; n.focus({preventScroll:true}); try{ n.scrollIntoView({block:'nearest',inline:'nearest'}); if(n.select)n.select(); }catch(e){} return true; }
const prfCellEl=el=>!!(el&&el.dataset&&(el.dataset.pc||el.dataset.ck)&&UI.edr&&(UI.edr.v==='prof'||UI.edr.v==='clubs'));
Object.assign(A,{
  prfUndo(v){ const S=UI.edr; if(!S)return; const T=prfSt(S); prfEdited(S,T); if(!v){ T.pend={}; T.cell={}; } else { const i=String(v).indexOf('|'), id=+String(v).slice(0,i), k=String(v).slice(i+1); edtUndo(T.pend,id,k); delete T.cell[v]; } edrRedraw(); },
  clbUndo(v){ const S=UI.edr; if(!S)return; const C=clbSt(S); prfEdited(S,C); if(!v){ C.pend={}; C.cell={}; } else { const i=String(v).indexOf('|'), id=+String(v).slice(0,i), k=String(v).slice(i+1); edtUndo(C.pend,id,k); delete C.cell[v]; } edrRedraw(); },
  prfApply(){ const S=UI.edr; if(!S)return; const T=prfSt(S), r=prfApply(T.pend,T.tid); T.cell=r.cell||{};
    if(r.err&&!r.n){ S.msg=r.err; S.bad=true; edrRedraw(); return; } if(r.err){ S.msg=r.err; S.bad=true; } else { S.msg=`선수 ${r.n}명의 정보를 바꿨습니다.${r.cosm?'':' 투타·포지션·소속을 바꿔 이 저장은 래더에서 빠집니다.'}`; S.bad=false; }
    T.pend={}; save(); render(); edrRedraw(); },
  prfUndoLast(){ const S=UI.edr; if(!S)return; const r=prfUndoLast(PRF_UNDO); S.msg=r.err||`되돌렸습니다: ${r.label}`; S.bad=!!r.err; if(!r.err){ save(); render(); } edrRedraw(); },
  clbApply(){ const S=UI.edr; if(!S)return; const C=clbSt(S), r=clbApply(C.pend); C.cell=r.cell||{};
    if(r.err){ C.err=r.err; S.msg=''; edrRedraw(); return; } C.pend={}; C.err=''; S.msg=`구단 ${r.n}개의 이름·색을 바꿨습니다.`; S.bad=false; if(G.user!=null&&typeof setTeamVars==='function')setTeamVars(team(G.user)); save(); render(); edrRedraw(); },
  clbUndoLast(){ const S=UI.edr; if(!S)return; const r=prfUndoLast(CLB_UNDO); S.msg=r.err||`되돌렸습니다: ${r.label}`; S.bad=!!r.err; if(!r.err){ if(G.user!=null&&typeof setTeamVars==='function')setTeamVars(team(G.user)); save(); render(); } edrRedraw(); }
});
if(typeof document!=='undefined'){
  document.addEventListener('input',e=>{ const el=e.target; if(!prfCellEl(el)||e.isComposing)return; if(el.tagName!=='SELECT')prfTyped(el); });
  document.addEventListener('compositionend',e=>{ if(prfCellEl(e.target))prfTyped(e.target); });
  document.addEventListener('keydown',e=>{ const el=e.target; if(!prfCellEl(el)||e.isComposing||e.keyCode===229)return;
    if(e.key==='Enter'){ e.preventDefault(); if(el.tagName!=='SELECT')prfTyped(el); prfMove(el,e.shiftKey?-1:1,true); }
    else if(e.key==='Tab'){ if(prfMove(el,e.shiftKey?-1:1,false))e.preventDefault(); } });
  document.addEventListener('paste',e=>{ const el=e.target; if(!prfCellEl(el))return; const t=e.clipboardData&&e.clipboardData.getData('text/plain'); if(!t||!/[\t\n]/.test(t.replace(/\r?\n$/,'')))return;
    e.preventDefault(); const S=UI.edr, club=!!el.dataset.ck, raw=el.dataset.ck||el.dataset.pc, i=raw.indexOf('|'), id=+raw.slice(0,i), k=raw.slice(i+1), V=club?clbSt(S):prfSt(S);
    const r=club?clbPaste(V.pend,{ids:V.ids,cols:V.cols},id,k,t):prfPaste(V.pend,{ids:V.ids,cols:V.cols},id,k,t); for(const c of r.set)delete V.cell[c.id+'|'+c.k];
    if(r.set.length)prfEdited(S,V);
    S.msg=`${r.set.length}칸을 붙여 넣었습니다.${r.skip?` 표 밖이거나 고칠 수 없는 ${r.skip}칸은 건너뛰었습니다.`:''}`; S.bad=false; edrRedraw(); prfFocus(club?'data-ck':'data-pc',raw); });
  document.addEventListener('change',e=>{ const el=e.target; if(!el||!el.dataset||!UI.edr)return; const S=UI.edr;
    if(el.dataset.pf==='tid'){ const T=prfSt(S); if(edtCount(T.pend)){ el.value=String(T.tid); S.msg='바꾼 칸을 적용하거나 지운 뒤 구단을 바꿔 주세요.'; S.bad=true; edrRedraw(); return; } T.tid=el.value===EDT_FA?EDT_FA:+el.value; T.cell={}; S.msg=''; edrRedraw(); }
    else if(el.dataset.pc&&el.tagName==='SELECT'){ const T=prfSt(S); prfSet(T.pend,+el.dataset.pc.split('|')[0],el.dataset.pc.split('|')[1],el.value); delete T.cell[el.dataset.pc]; prfEdited(S,T); edrRedraw(); } });
}
