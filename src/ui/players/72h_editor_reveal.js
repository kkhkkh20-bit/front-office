/* Editor 숨은 값 보기 (owner 12-12): toggle on the editor home (confirm: marks the save edited), the player-sheet card with every hidden value,
   click a value -> the player popup (72i) on that field, player presets, and undo. Club money fields live in edrTeamView (72b). */
const EDR_HV_KEYS=p=>['pot',...EDT_RK[p.isP?'P':'B'].map(k=>'r.'+k),'mor',...Object.keys(EDR_PERS).map(k=>'pers.'+k),'inj','fat'];
function edrRevealBox(){ const on=edrRevealOn(), ask=UI.edr&&UI.edr.revAsk;
  if(ask&&!on)return `<div class="card edr-rev ask" role="alertdialog" aria-label="숨은 값 보기 켜기"><b>숨은 값 보기를 켤까요?</b><div class="edt-g">켜면 이 저장에 편집 표시가 붙어 래더 등록·프런트컵 신청을 할 수 없습니다. 끄더라도 편집 표시는 남습니다.</div><div class="row"><button class="btn primary" data-a="edrRevOn">켜기</button><button class="btn" data-a="edrRevCancel">취소</button></div></div>`;
  return `<div class="card edr-rev"><div><b>숨은 값 보기 <span class="pill edr-badge">에디터</span> ${on?'<span class="pill good">켜짐</span>':'<span class="pill">꺼짐</span>'}</b><div class="edt-g">선수 정보·선수단·스카우트 평가·드래프트·FA 목록에 실제 능력과 잠재력을 보여 주고, 선수 정보에 성격·부상 체질·특성 카드를 엽니다. 값은 눌러서 바로 고칠 수 있습니다.</div></div><button class="btn${on?'':' primary'}" data-a="${on?'edrRevOff':'edrRevAsk'}">${on?'끄기':'켜기'}</button></div>`; }
function edrHiddenCard(p){ try{ if(!p||!G.players[p.id]||!edrRevealOn())return ''; }catch(e){ return ''; }
  const h=edrHidden(p), last=edrStack()[0];
  const tabOf=k=>k.startsWith('r.')||k==='pot'?'abil':k==='inj'||k==='fat'?'body':'pers';
  const val=k=>{ const v=edtCell(p,k), lab=edtLabel(k); return `<button class="edr-hv" data-a="edrPPAt" data-v="${p.id}|${tabOf(k)}|${esc(k)}" aria-label="${esc(lab)} 고치기"><span>${esc(lab)}</span><b>${esc(v===''?'-':v)}</b></button>`; };
  const sty=h.sty.length?h.sty.map(s=>`<span class="pill${s.fixed?'':' acc'}">${esc(s.l)}${s.fixed?' (고정)':''}</span>`).join(''):'<span class="edt-g">특성 없음</span>';
  return `<section class="card edr-hid"><h3>숨은 값 <span class="pill edr-badge">에디터</span> <span class="edt-g">실제 종합 ${h.ovr} · 잠재력 ${dv(h.pot)}${h.adapt!=null?` · 적응력 ${h.adapt}`:''}</span></h3>
    <div class="edr-hvs">${EDR_HV_KEYS(p).map(val).join('')}</div>
    <div class="row edr-sty">${sty}${p.team!=null||isFree(p)?`<button class="lnk" data-a="edrOpen" data-v="tbl:${p.id}">특성·계약 고치기</button>`:''}</div>
    <div class="row edr-pre">${Object.entries(EDR_PRESETS).map(([k,l])=>`<button class="btn" data-a="edrPresetA" data-v="${p.id}|${k}">${l}</button>`).join('')}${last?`<button class="btn" data-a="edrUndoA" title="${esc(last.label)}">되돌리기: ${esc(last.label)}</button>`:''}</div></section>`; }
function edrHvRedraw(){ try{ renderSheet(); }catch(e){} }
/* cafe 12-15: '나이별 차등' switch shared by the club presets and the table's 더하기·퍼센트 (screen state; on unless turned off) */
function edrAgeBtn(){ const on=!UI.edrAgeOff; return `<button type="button" class="btn small edr-age${on?' on':''}" data-a="edrAgeT" aria-pressed="${on}">나이별 차등 ${on?'켜짐':'꺼짐'}</button>${hiI('일괄로 올리거나 내릴 때 선수마다 폭을 다르게 합니다. 올릴 때는 성장기 선수가 크게, 전성기는 절반쯤, 베테랑은 조금 오릅니다. 내릴 때는 반대입니다. 잠재력까지 여유가 크면 조금 더 오릅니다. 평균 폭은 입력한 값과 같고, 최고·최저값 가까이에서는 폭이 줄어 한 값에 몰리지 않습니다.')}`; }
/* owner 12-18 (cafe): '단장 해임 없음' switch in 게임 안에서 고치기 (engine 22f edrNoFireSet); only where the editor is allowed */
function edrNoFireBtn(){ if(!edrAllowed())return ''; const on=edrNoFireOn(); return `<span class="edr-nf"><button type="button" class="btn small${on?' on':''}" data-a="edrNoFireT" aria-pressed="${on}">단장 해임 없음 ${on?'켜짐':'꺼짐'}</button>${hiI('구단주 평가와 경고는 그대로 받지만 해임되지 않습니다. 이 저장은 에디터 사용으로 표시됩니다.')}</span>`; }
Object.assign(A,{
  edrNoFireT(){ const on=!edrNoFireOn(); if(on&&!editorUsed()&&typeof confirm==='function'&&!confirm('단장 해임 없음을 켜면 이 저장에 편집 표시가 붙어 래더 등록·프런트컵 신청을 할 수 없습니다. 끄더라도 편집 표시는 남습니다. 켤까요?'))return;
    const r=edrNoFireSet(on); toast(r.err||(on?'단장 해임 없음을 켰습니다. 이 저장에 편집 표시가 붙었습니다.':'단장 해임 없음을 껐습니다.')); try{ save(); render(); }catch(e){} edrRedraw(); },
  edrRevAsk(){ if(!UI.edr)return; UI.edr.revAsk=true; edrRedraw(); },
  edrRevCancel(){ if(UI.edr)UI.edr.revAsk=false; edrRedraw(); },
  edrRevOn(){ const r=edrRevealSet(true); if(UI.edr)UI.edr.revAsk=false; toast(r.err||'숨은 값 보기를 켰습니다. 이 저장에 편집 표시가 붙었습니다.'); try{ save(); render(); }catch(e){} edrRedraw(); },
  edrRevOff(){ edrRevealSet(false); toast('숨은 값 보기를 껐습니다.'); try{ save(); render(); }catch(e){} edrRedraw(); },
  /* a hidden value opens the player popup (72i) on its tab with that field focused */
  edrPPAt(v){ const [id,tab,k]=String(v).split('|'); if(A.edrPP(+id)===false)return; const P=UI.edrPP; if(!P)return; P.tab=tab; ppDraw(id+'|'+k); },
  edrPresetA(v){ const [id,k]=String(v).split('|'); if(A.edrPP(+id))A.ppPreset(k); },
  edrClubPresetA(v){ const S=UI.edr, r=edrClubPreset(v,S&&S.tid!=null?S.tid:G.user,{age:!UI.edrAgeOff}); toast(r.err||r.txt); if(!r.err)try{ save(); render(); }catch(e){} edrRedraw(); },
  /* cafe 12-15: '나이별 차등' for 일괄 조정 (club presets and the table's add/percent), on unless turned off; screen state only */
  edrAgeT(){ UI.edrAgeOff=!UI.edrAgeOff; edrRedraw(); try{ if(UI.edrFl&&typeof flDraw==='function')flDraw(); }catch(e){} },
  edrUndoA(){ const r=edrUndoLast(); toast(r.err||`되돌렸습니다: ${r.label}`); if(!r.err)try{ save(); render(); }catch(e){} try{ renderSheet(); }catch(e){} }
});
